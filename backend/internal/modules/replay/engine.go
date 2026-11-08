package replay

import (
	"context"
	"fmt"
	"log/slog"
	"math"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/f1-race-intelligence/backend/internal/platform/cache"
	"github.com/f1-race-intelligence/backend/internal/platform/kafka"
	"github.com/f1-race-intelligence/backend/internal/platform/ws"
)

// PlaybackState indicates current clock status.
type PlaybackState string

const (
	StateStopped PlaybackState = "STOPPED"
	StatePlaying PlaybackState = "PLAYING"
	StatePaused  PlaybackState = "PAUSED"
)

// ReplaySession describes a playable recorded session.
type ReplaySession struct {
	ID              string    `json:"id"`
	SessionKey      int       `json:"session_key"`
	RaceID          string    `json:"race_id"`
	Name            string    `json:"name"`
	CircuitID       string    `json:"circuit_id"`
	TotalLaps       int       `json:"total_laps"`
	StartTime       time.Time `json:"start_time"`
	EndTime         time.Time `json:"end_time"`
	DurationSeconds int       `json:"duration_seconds"`
	Provenance      string    `json:"provenance"`
}

// TimelineEvent is a discrete state event or position slice at an elapsed point.
type TimelineEvent struct {
	ID                 int64     `json:"id"`
	SessionKey         int       `json:"session_key"`
	ElapsedSeconds     int       `json:"elapsed_seconds"`
	EventTimestamp     time.Time `json:"event_timestamp"`
	EventType          string    `json:"event_type"` // TICK, OVERTAKE, PIT_STOP, SAFETY_CAR
	DriverNumber       int       `json:"driver_number"`
	DriverCode         string    `json:"driver_code"`
	Position           int       `json:"position"`
	LapNumber          int       `json:"lap_number"`
	GapToLeaderSeconds float64   `json:"gap_to_leader_seconds"`
	IntervalSeconds    float64   `json:"interval_seconds"`
	SpeedKMH           int       `json:"speed_kmh"`
	Compound           string    `json:"compound"`
	Flag               string    `json:"flag"`
	Provenance         string    `json:"provenance"`
}

// ReplaySnapshot captures the entire deterministic race state at a given elapsed time.
type ReplaySnapshot struct {
	SessionKey     int             `json:"session_key"`
	ElapsedSeconds int             `json:"elapsed_seconds"`
	Timestamp      time.Time       `json:"timestamp"`
	State          PlaybackState   `json:"state"`
	Speed          float64         `json:"speed"`
	Flag           string          `json:"flag"`
	Drivers        []TimelineEvent `json:"drivers"`
	Provenance     string          `json:"provenance"`
}

// ReplayEngine manages playback clocks, seek operations, and publishing ticks to Kafka.
type ReplayEngine struct {
	mu             sync.RWMutex
	db             *pgxpool.Pool
	kafkaProducer  *kafka.Producer
	redisCache     *cache.RedisClient
	wsHub          *ws.Hub
	sessionKey     int
	elapsedSeconds int
	maxSeconds     int
	playbackSpeed  float64 // 0.5, 1.0, 2.0, 5.0, 10.0
	state          PlaybackState
	stopCh         chan struct{}
}

// NewReplayEngine initializes the engine with optional Kafka producer, Redis cache, and WebSocket Hub.
func NewReplayEngine(db *pgxpool.Pool, kp *kafka.Producer, rc *cache.RedisClient, hub *ws.Hub) *ReplayEngine {
	engine := &ReplayEngine{
		db:             db,
		kafkaProducer:  kp,
		redisCache:     rc,
		wsHub:          hub,
		sessionKey:     9159, // Monza 2024
		elapsedSeconds: 0,
		maxSeconds:     5100, // Duration of Monza race
		playbackSpeed:  1.0,
		state:          StateStopped,
	}

	if hub != nil {
		hub.SetControlHandler(func(sessionKey int, action string, seconds int, speed float64) error {
			ctx := context.Background()
			switch action {
			case "PLAY":
				return engine.Play(speed)
			case "PAUSE":
				engine.Pause()
				return nil
			case "SEEK":
				_, err := engine.Seek(ctx, seconds)
				return err
			case "RESET":
				_, err := engine.Reset(ctx)
				return err
			}
			return nil
		})
	}

	return engine
}

// GetSessions lists all available replay sessions from the database.
func (e *ReplayEngine) GetSessions(ctx context.Context) ([]ReplaySession, error) {
	query := `
		SELECT id, session_key, race_id, name, circuit_id, total_laps, 
		       start_time, end_time, duration_seconds, provenance
		FROM replay_sessions
		ORDER BY start_time DESC
	`
	rows, err := e.db.Query(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("failed to query replay sessions: %w", err)
	}
	defer rows.Close()

	var sessions []ReplaySession
	for rows.Next() {
		var s ReplaySession
		if err := rows.Scan(
			&s.ID, &s.SessionKey, &s.RaceID, &s.Name, &s.CircuitID,
			&s.TotalLaps, &s.StartTime, &s.EndTime, &s.DurationSeconds, &s.Provenance,
		); err != nil {
			return nil, err
		}
		sessions = append(sessions, s)
	}

	return sessions, nil
}

// GetSnapshot retrieves deterministic state reconstructed for a given elapsed second.
func (e *ReplayEngine) GetSnapshot(ctx context.Context, sessionKey int, elapsed int) (*ReplaySnapshot, error) {
	e.mu.RLock()
	state := e.state
	speed := e.playbackSpeed
	e.mu.RUnlock()

	baseTime := time.Date(2024, 9, 1, 13, 3, 0, 0, time.UTC).Add(time.Duration(elapsed) * time.Second)

	if e.db == nil {
		return &ReplaySnapshot{
			SessionKey:     sessionKey,
			ElapsedSeconds: elapsed,
			Timestamp:      baseTime,
			State:          state,
			Speed:          speed,
			Flag:           "GREEN",
			Drivers:        []TimelineEvent{},
			Provenance:     "RECORDED",
		}, nil
	}

	// Find the closest preceding or exact timeline slice
	sliceQuery := `
		SELECT DISTINCT ON (driver_number)
			id, session_key, elapsed_seconds, event_timestamp, event_type,
			driver_number, driver_code, position, lap_number,
			COALESCE(gap_to_leader_seconds, 0), COALESCE(interval_seconds, 0),
			speed_kmh, compound, flag, provenance
		FROM replay_timeline_events
		WHERE session_key = $1 AND elapsed_seconds <= $2
		ORDER BY driver_number, elapsed_seconds DESC
	`
	rows, err := e.db.Query(ctx, sliceQuery, sessionKey, elapsed)
	if err != nil {
		return nil, fmt.Errorf("failed to reconstruct snapshot: %w", err)
	}
	defer rows.Close()

	var drivers []TimelineEvent
	currentFlag := "GREEN"

	for rows.Next() {
		var d TimelineEvent
		if err := rows.Scan(
			&d.ID, &d.SessionKey, &d.ElapsedSeconds, &d.EventTimestamp, &d.EventType,
			&d.DriverNumber, &d.DriverCode, &d.Position, &d.LapNumber,
			&d.GapToLeaderSeconds, &d.IntervalSeconds, &d.SpeedKMH,
			&d.Compound, &d.Flag, &d.Provenance,
		); err != nil {
			return nil, err
		}
		if d.Flag != "" {
			currentFlag = d.Flag
		}
		drivers = append(drivers, d)
	}

	return &ReplaySnapshot{
		SessionKey:     sessionKey,
		ElapsedSeconds: elapsed,
		Timestamp:      baseTime,
		State:          state,
		Speed:          speed,
		Flag:           currentFlag,
		Drivers:        drivers,
		Provenance:     "RECORDED",
	}, nil
}

// Play starts or resumes the deterministic clock.
func (e *ReplayEngine) Play(speed float64) error {
	e.mu.Lock()
	defer e.mu.Unlock()

	if speed <= 0 {
		speed = 1.0
	}
	// Permitted speeds: 0.5x, 1x, 2x, 5x, 10x
	e.playbackSpeed = speed

	if e.state == StatePlaying {
		return nil
	}

	e.state = StatePlaying
	e.stopCh = make(chan struct{})

	go e.runClock(e.stopCh)
	return nil
}

// Pause halts ticking while retaining the current elapsed cursor.
func (e *ReplayEngine) Pause() {
	e.mu.Lock()
	defer e.mu.Unlock()

	if e.state != StatePlaying {
		return
	}

	e.state = StatePaused
	if e.stopCh != nil {
		close(e.stopCh)
		e.stopCh = nil
	}
}

// Seek moves the deterministic cursor to any valid elapsed second.
func (e *ReplayEngine) Seek(ctx context.Context, targetSeconds int) (*ReplaySnapshot, error) {
	e.mu.Lock()
	if targetSeconds < 0 {
		targetSeconds = 0
	}
	if targetSeconds > e.maxSeconds {
		targetSeconds = e.maxSeconds
	}
	e.elapsedSeconds = targetSeconds
	e.mu.Unlock()

	snap, err := e.GetSnapshot(ctx, e.sessionKey, targetSeconds)
	if err != nil {
		return nil, err
	}

	// Publish seek tick to Kafka f1.replay.events & update Redis fast cache
	if snap != nil {
		if e.kafkaProducer != nil {
			env, envErr := kafka.NewEnvelope("replay.seek", e.sessionKey, "CLOCK", "RECORDED", snap)
			if envErr == nil {
				_ = e.kafkaProducer.Publish(ctx, kafka.TopicReplayEvents, env)
			}
		}

		if e.redisCache != nil {
			_ = e.redisCache.SetSessionProjection(ctx, &cache.SessionProjection{
				SessionKey:     snap.SessionKey,
				ElapsedSeconds: snap.ElapsedSeconds,
				RaceTimestamp:  snap.Timestamp,
				State:          string(snap.State),
				Speed:          snap.Speed,
				Flag:           snap.Flag,
				TrackedCars:    len(snap.Drivers),
			})
			for _, d := range snap.Drivers {
				_ = e.redisCache.SetDriverProjection(ctx, &cache.DriverProjection{
					SessionKey:         d.SessionKey,
					DriverNumber:       d.DriverNumber,
					DriverCode:         d.DriverCode,
					Position:           d.Position,
					LapNumber:          d.LapNumber,
					GapToLeaderSeconds: d.GapToLeaderSeconds,
					IntervalSeconds:    d.IntervalSeconds,
					SpeedKMH:           d.SpeedKMH,
					Compound:           d.Compound,
					Flag:               d.Flag,
					LastEventType:      d.EventType,
				})
			}
		}
		if e.wsHub != nil {
			e.wsHub.BroadcastTick(e.sessionKey, snap)
		}
	}

	return snap, nil
}

// Reset rewinds the replay to 0 and pauses.
func (e *ReplayEngine) Reset(ctx context.Context) (*ReplaySnapshot, error) {
	e.Pause()
	return e.Seek(ctx, 0)
}

// SetSpeed adjusts playback rate without mutating source timestamps.
func (e *ReplayEngine) SetSpeed(speed float64) {
	e.mu.Lock()
	defer e.mu.Unlock()
	// Allowed speeds: 0.5, 1, 2, 5, 10
	e.playbackSpeed = math.Max(0.5, math.Min(10.0, speed))
}

// Status returns current player state.
func (e *ReplayEngine) Status(ctx context.Context) (*ReplaySnapshot, error) {
	e.mu.RLock()
	elapsed := e.elapsedSeconds
	e.mu.RUnlock()

	return e.GetSnapshot(ctx, e.sessionKey, elapsed)
}

// runClock advances the replay cursor and publishes real-time envelopes into Kafka.
func (e *ReplayEngine) runClock(stopCh <-chan struct{}) {
	slog.Info("replay clock started", "session_key", e.sessionKey)
	ticker := time.NewTicker(250 * time.Millisecond)
	defer ticker.Stop()

	for {
		select {
		case <-stopCh:
			slog.Info("replay clock stopped", "session_key", e.sessionKey)
			return
		case <-ticker.C:
			e.mu.Lock()
			if e.state != StatePlaying {
				e.mu.Unlock()
				return
			}

			// Advance by speed * 0.25 seconds
			step := int(math.Round(e.playbackSpeed * 0.25))
			if step < 1 {
				step = 1
			}
			e.elapsedSeconds += step

			if e.elapsedSeconds >= e.maxSeconds {
				e.elapsedSeconds = e.maxSeconds
				e.state = StateStopped
				e.mu.Unlock()
				return
			}
			curElapsed := e.elapsedSeconds
			e.mu.Unlock()

			// Broadcast tick to Kafka & update Redis fast cache projection
			ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
			snap, err := e.GetSnapshot(ctx, e.sessionKey, curElapsed)
			if err == nil {
				if e.kafkaProducer != nil {
					env, envErr := kafka.NewEnvelope("replay.tick", e.sessionKey, "CLOCK", "RECORDED", snap)
					if envErr == nil {
						_ = e.kafkaProducer.Publish(ctx, kafka.TopicReplayEvents, env)
					}
				}

				if e.redisCache != nil {
					_ = e.redisCache.SetSessionProjection(ctx, &cache.SessionProjection{
						SessionKey:     snap.SessionKey,
						ElapsedSeconds: snap.ElapsedSeconds,
						RaceTimestamp:  snap.Timestamp,
						State:          string(snap.State),
						Speed:          snap.Speed,
						Flag:           snap.Flag,
						TrackedCars:    len(snap.Drivers),
					})
					for _, d := range snap.Drivers {
						_ = e.redisCache.SetDriverProjection(ctx, &cache.DriverProjection{
							SessionKey:         d.SessionKey,
							DriverNumber:       d.DriverNumber,
							DriverCode:         d.DriverCode,
							Position:           d.Position,
							LapNumber:          d.LapNumber,
							GapToLeaderSeconds: d.GapToLeaderSeconds,
							IntervalSeconds:    d.IntervalSeconds,
							SpeedKMH:           d.SpeedKMH,
							Compound:           d.Compound,
							Flag:               d.Flag,
							LastEventType:      d.EventType,
						})
					}
				}
				if e.wsHub != nil {
					e.wsHub.BroadcastTick(e.sessionKey, snap)
				}
			}
			cancel()
		}
	}
}
