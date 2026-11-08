package strategy

import (
	"context"
	"fmt"

	"github.com/f1-race-intelligence/backend/internal/platform/database"
)

// Repository handles database queries for pit stops and driver stints.
type Repository struct {
	pool *database.Pool
}

// NewRepository initializes a new strategy repository.
func NewRepository(pool *database.Pool) *Repository {
	return &Repository{pool: pool}
}

// GetPitStopsBySession retrieves all pit stops for a session.
func (r *Repository) GetPitStopsBySession(ctx context.Context, sessionKey int) ([]PitStop, error) {
	query := `
		SELECT id, session_key, race_id, driver_number, lap_number, stop_number,
		       pit_lane_duration_seconds, stop_duration_seconds, recorded_at, provenance
		FROM pit_stops
		WHERE session_key = $1
		ORDER BY lap_number ASC, stop_number ASC`

	rows, err := r.pool.Query(ctx, query, sessionKey)
	if err != nil {
		return nil, fmt.Errorf("failed querying pit stops: %w", err)
	}
	defer rows.Close()

	var stops []PitStop
	for rows.Next() {
		var s PitStop
		err := rows.Scan(
			&s.ID, &s.SessionKey, &s.RaceID, &s.DriverNumber, &s.LapNumber, &s.StopNumber,
			&s.PitLaneDurationSeconds, &s.StopDurationSeconds, &s.RecordedAt, &s.Provenance,
		)
		if err != nil {
			return nil, fmt.Errorf("failed scanning pit stop: %w", err)
		}
		stops = append(stops, s)
	}

	return stops, nil
}

// GetStintsBySession retrieves all tyre stints for a session.
func (r *Repository) GetStintsBySession(ctx context.Context, sessionKey int) ([]DriverStint, error) {
	query := `
		SELECT id, session_key, race_id, driver_number, stint_number, compound,
		       is_new_set, start_lap, end_lap, total_laps, avg_lap_time_seconds,
		       degradation_slope, provenance
		FROM driver_stints
		WHERE session_key = $1
		ORDER BY driver_number ASC, stint_number ASC`

	rows, err := r.pool.Query(ctx, query, sessionKey)
	if err != nil {
		return nil, fmt.Errorf("failed querying driver stints: %w", err)
	}
	defer rows.Close()

	var stints []DriverStint
	for rows.Next() {
		var s DriverStint
		err := rows.Scan(
			&s.ID, &s.SessionKey, &s.RaceID, &s.DriverNumber, &s.StintNumber, &s.Compound,
			&s.IsNewSet, &s.StartLap, &s.EndLap, &s.TotalLaps, &s.AvgLapTimeSeconds,
			&s.DegradationSlope, &s.Provenance,
		)
		if err != nil {
			return nil, fmt.Errorf("failed scanning stint: %w", err)
		}
		stints = append(stints, s)
	}

	return stints, nil
}

