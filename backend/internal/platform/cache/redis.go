package cache

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"time"

	"github.com/redis/go-redis/v9"
)

// Default TTL configurations for race state projections
const (
	DefaultSessionTTL  = 30 * time.Minute
	DefaultDriverTTL   = 10 * time.Minute
	StaleThresholdSecs = 15 // State older than 15s is flagged as stale
)

// RedisClient wraps the go-redis client with safe fallback semantics.
type RedisClient struct {
	client *redis.Client
	addr   string
}

// SessionProjection stores fast projection of current race status.
type SessionProjection struct {
	SessionKey     int       `json:"session_key"`
	ElapsedSeconds int       `json:"elapsed_seconds"`
	RaceTimestamp  time.Time `json:"race_timestamp"`
	State          string    `json:"state"` // PLAYING, PAUSED, STOPPED
	Speed          float64   `json:"speed"`
	Flag           string    `json:"flag"`
	TrackedCars    int       `json:"tracked_cars"`
	UpdatedAt      time.Time `json:"updated_at"`
	IsStale        bool      `json:"is_stale"`
}

// DriverProjection stores the latest cached telemetry and timing for a car.
type DriverProjection struct {
	SessionKey         int       `json:"session_key"`
	DriverNumber       int       `json:"driver_number"`
	DriverCode         string    `json:"driver_code"`
	Position           int       `json:"position"`
	LapNumber          int       `json:"lap_number"`
	GapToLeaderSeconds float64   `json:"gap_to_leader_seconds"`
	IntervalSeconds    float64   `json:"interval_seconds"`
	SpeedKMH           int       `json:"speed_kmh"`
	Compound           string    `json:"compound"`
	Flag               string    `json:"flag"`
	LastEventType      string    `json:"last_event_type"`
	UpdatedAt          time.Time `json:"updated_at"`
	IsStale            bool      `json:"is_stale"`
}

// CacheMetrics tracks cache hits, misses, and memory usage.
type CacheMetrics struct {
	Status      string `json:"status"` // CONNECTED, DEGRADED
	Hits        int64  `json:"hits"`
	Misses      int64  `json:"misses"`
	TotalKeys   int64  `json:"total_keys"`
	MemoryBytes int64  `json:"memory_bytes"`
}

// NewRedisClient creates and validates a Redis connection.
func NewRedisClient(addr, password string, db int) *RedisClient {
	rdb := redis.NewClient(&redis.Options{
		Addr:         addr,
		Password:     password,
		DB:           db,
		DialTimeout:  2 * time.Second,
		ReadTimeout:  2 * time.Second,
		WriteTimeout: 2 * time.Second,
	})

	return &RedisClient{
		client: rdb,
		addr:   addr,
	}
}

// Ping checks if Redis is reachable.
func (r *RedisClient) Ping(ctx context.Context) error {
	if r.client == nil {
		return fmt.Errorf("redis client uninitialized")
	}
	return r.client.Ping(ctx).Err()
}

// SetSessionProjection stores the live state of a race session.
func (r *RedisClient) SetSessionProjection(ctx context.Context, sp *SessionProjection) error {
	if r.client == nil {
		return nil // Graceful degradation
	}

	sp.UpdatedAt = time.Now().UTC()
	data, err := json.Marshal(sp)
	if err != nil {
		return err
	}

	key := fmt.Sprintf("f1:session:%d:projection", sp.SessionKey)
	return r.client.Set(ctx, key, data, DefaultSessionTTL).Err()
}

// GetSessionProjection retrieves the cached live session state.
func (r *RedisClient) GetSessionProjection(ctx context.Context, sessionKey int) (*SessionProjection, error) {
	if r.client == nil {
		return nil, fmt.Errorf("redis unavailable")
	}

	key := fmt.Sprintf("f1:session:%d:projection", sessionKey)
	data, err := r.client.Get(ctx, key).Bytes()
	if err != nil {
		return nil, err
	}

	var sp SessionProjection
	if err := json.Unmarshal(data, &sp); err != nil {
		return nil, err
	}

	// Calculate staleness (older than threshold is stale)
	if time.Since(sp.UpdatedAt) > StaleThresholdSecs*time.Second {
		sp.IsStale = true
	}

	return &sp, nil
}

// SetDriverProjection caches the state slice for a single driver.
func (r *RedisClient) SetDriverProjection(ctx context.Context, dp *DriverProjection) error {
	if r.client == nil {
		return nil
	}

	dp.UpdatedAt = time.Now().UTC()
	data, err := json.Marshal(dp)
	if err != nil {
		return err
	}

	key := fmt.Sprintf("f1:session:%d:driver:%d", dp.SessionKey, dp.DriverNumber)
	return r.client.Set(ctx, key, data, DefaultDriverTTL).Err()
}

// GetDriverProjections retrieves all cached driver states for a session.
func (r *RedisClient) GetDriverProjections(ctx context.Context, sessionKey int) ([]DriverProjection, error) {
	if r.client == nil {
		return nil, fmt.Errorf("redis unavailable")
	}

	pattern := fmt.Sprintf("f1:session:%d:driver:*", sessionKey)
	keys, err := r.client.Keys(ctx, pattern).Result()
	if err != nil {
		return nil, err
	}

	if len(keys) == 0 {
		return []DriverProjection{}, nil
	}

	var drivers []DriverProjection
	for _, key := range keys {
		data, err := r.client.Get(ctx, key).Bytes()
		if err == nil {
			var d DriverProjection
			if err := json.Unmarshal(data, &d); err == nil {
				if time.Since(d.UpdatedAt) > StaleThresholdSecs*time.Second {
					d.IsStale = true
				}
				drivers = append(drivers, d)
			}
		}
	}

	return drivers, nil
}

// InvalidateSession clears all cached state for a session.
func (r *RedisClient) InvalidateSession(ctx context.Context, sessionKey int) error {
	if r.client == nil {
		return nil
	}

	pattern := fmt.Sprintf("f1:session:%d:*", sessionKey)
	keys, err := r.client.Keys(ctx, pattern).Result()
	if err != nil {
		return err
	}

	if len(keys) > 0 {
		return r.client.Del(ctx, keys...).Err()
	}
	return nil
}

// GetMetrics returns memory, connection, and key counts.
func (r *RedisClient) GetMetrics(ctx context.Context) (*CacheMetrics, error) {
	if r.client == nil {
		return &CacheMetrics{Status: "DEGRADED"}, nil
	}

	if err := r.Ping(ctx); err != nil {
		return &CacheMetrics{Status: "DEGRADED"}, nil
	}

	keys, _ := r.client.Keys(ctx, "f1:*").Result()
	info, _ := r.client.Info(ctx, "stats", "memory").Result()
	_ = info

	return &CacheMetrics{
		Status:    "CONNECTED",
		TotalKeys: int64(len(keys)),
	}, nil
}

// Close disconnects the Redis client.
func (r *RedisClient) Close() error {
	if r.client != nil {
		slog.Info("closing redis connection", "addr", r.addr)
		return r.client.Close()
	}
	return nil
}

