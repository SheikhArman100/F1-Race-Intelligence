package telemetry

import (
	"context"
	"fmt"

	"github.com/f1-race-intelligence/backend/internal/platform/database"
)

// Repository handles database operations for telemetry and lap data.
type Repository struct {
	pool *database.Pool
}

// NewRepository creates a new telemetry repository.
func NewRepository(pool *database.Pool) *Repository {
	return &Repository{pool: pool}
}

// GetLaps retrieves lap timing for a session and driver.
func (r *Repository) GetLaps(ctx context.Context, sessionKey, driverNumber int) ([]Lap, error) {
	sql := `
	SELECT id, session_key, race_id, driver_number, lap_number, lap_duration, date_start,
	       duration_sector_1, duration_sector_2, duration_sector_3, is_pit_out_lap, stint, provenance
	FROM race_laps
	WHERE session_key = $1 AND driver_number = $2
	ORDER BY lap_number ASC`

	rows, err := r.pool.Query(ctx, sql, sessionKey, driverNumber)
	if err != nil {
		return nil, fmt.Errorf("failed querying laps: %w", err)
	}
	defer rows.Close()

	var laps []Lap
	for rows.Next() {
		var l Lap
		err := rows.Scan(
			&l.ID, &l.SessionKey, &l.RaceID, &l.DriverNumber, &l.LapNumber, &l.LapDuration, &l.DateStart,
			&l.DurationSector1, &l.DurationSector2, &l.DurationSector3, &l.IsPitOutLap, &l.Stint, &l.Provenance,
		)
		if err != nil {
			return nil, fmt.Errorf("failed scanning lap: %w", err)
		}
		laps = append(laps, l)
	}

	return laps, nil
}

// GetTelemetryPoints retrieves bounded car telemetry stream for a specific driver and lap.
func (r *Repository) GetTelemetryPoints(ctx context.Context, sessionKey, driverNumber, lapNumber int) ([]TelemetryPoint, error) {
	sql := `
	SELECT id, session_key, driver_number, lap_number, recorded_at, speed, rpm, gear,
	       throttle, brake, drs, distance_meters, provenance
	FROM car_telemetry
	WHERE session_key = $1 AND driver_number = $2 AND lap_number = $3
	ORDER BY recorded_at ASC
	LIMIT 2000` // Bounded query safety limit

	rows, err := r.pool.Query(ctx, sql, sessionKey, driverNumber, lapNumber)
	if err != nil {
		return nil, fmt.Errorf("failed querying telemetry: %w", err)
	}
	defer rows.Close()

	var points []TelemetryPoint
	for rows.Next() {
		var p TelemetryPoint
		err := rows.Scan(
			&p.ID, &p.SessionKey, &p.DriverNumber, &p.LapNumber, &p.RecordedAt,
			&p.Speed, &p.RPM, &p.Gear, &p.Throttle, &p.Brake, &p.DRS, &p.DistanceMeters, &p.Provenance,
		)
		if err != nil {
			return nil, fmt.Errorf("failed scanning telemetry point: %w", err)
		}
		points = append(points, p)
	}

	return points, nil
}

