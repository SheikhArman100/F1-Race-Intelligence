package postgres

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5"

	"github.com/f1-race-intelligence/backend/internal/domain"
	"github.com/f1-race-intelligence/backend/internal/platform/database"
)

// Repository handles idempotent persistence of F1 historical data in PostgreSQL.
type Repository struct {
	pool *database.Pool
}

// NewRepository creates a new historical data repository.
func NewRepository(pool *database.Pool) *Repository {
	return &Repository{pool: pool}
}

// SaveSeasons stores seasons idempotently.
func (r *Repository) SaveSeasons(ctx context.Context, seasons []domain.Season) error {
	if len(seasons) == 0 {
		return nil
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("failed to begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	sql := `
	INSERT INTO seasons (year, url, created_at)
	VALUES ($1, $2, NOW())
	ON CONFLICT (year) DO UPDATE SET url = EXCLUDED.url;`

	for _, s := range seasons {
		if _, err := tx.Exec(ctx, sql, s.Year, s.URL); err != nil {
			return fmt.Errorf("failed to upsert season %d: %w", s.Year, err)
		}
	}

	return tx.Commit(ctx)
}

// SaveCircuits stores circuits idempotently.
func (r *Repository) SaveCircuits(ctx context.Context, circuits []domain.Circuit) error {
	if len(circuits) == 0 {
		return nil
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("failed to begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	sql := `
	INSERT INTO circuits (circuit_id, name, locality, country, lat, lng, url, created_at)
	VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
	ON CONFLICT (circuit_id) DO UPDATE SET
		name = EXCLUDED.name,
		locality = EXCLUDED.locality,
		country = EXCLUDED.country,
		lat = EXCLUDED.lat,
		lng = EXCLUDED.lng,
		url = EXCLUDED.url;`

	for _, c := range circuits {
		if _, err := tx.Exec(ctx, sql, c.CircuitID, c.Name, c.Locality, c.Country, c.Lat, c.Lng, c.URL); err != nil {
			return fmt.Errorf("failed to upsert circuit %s: %w", c.CircuitID, err)
		}
	}

	return tx.Commit(ctx)
}

// SaveDrivers stores drivers idempotently.
func (r *Repository) SaveDrivers(ctx context.Context, drivers []domain.Driver) error {
	if len(drivers) == 0 {
		return nil
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("failed to begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	sql := `
	INSERT INTO drivers (driver_id, permanent_number, code, given_name, family_name, date_of_birth, nationality, url, created_at)
	VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
	ON CONFLICT (driver_id) DO UPDATE SET
		permanent_number = EXCLUDED.permanent_number,
		code = EXCLUDED.code,
		given_name = EXCLUDED.given_name,
		family_name = EXCLUDED.family_name,
		date_of_birth = EXCLUDED.date_of_birth,
		nationality = EXCLUDED.nationality,
		url = EXCLUDED.url;`

	for _, d := range drivers {
		if _, err := tx.Exec(ctx, sql, d.DriverID, d.PermanentNumber, d.Code, d.GivenName, d.FamilyName, d.DateOfBirth, d.Nationality, d.URL); err != nil {
			return fmt.Errorf("failed to upsert driver %s: %w", d.DriverID, err)
		}
	}

	return tx.Commit(ctx)
}

// SaveConstructors stores constructors idempotently.
func (r *Repository) SaveConstructors(ctx context.Context, constructors []domain.Constructor) error {
	if len(constructors) == 0 {
		return nil
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("failed to begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	sql := `
	INSERT INTO constructors (constructor_id, name, nationality, url, created_at)
	VALUES ($1, $2, $3, $4, NOW())
	ON CONFLICT (constructor_id) DO UPDATE SET
		name = EXCLUDED.name,
		nationality = EXCLUDED.nationality,
		url = EXCLUDED.url;`

	for _, c := range constructors {
		if _, err := tx.Exec(ctx, sql, c.ConstructorID, c.Name, c.Nationality, c.URL); err != nil {
			return fmt.Errorf("failed to upsert constructor %s: %w", c.ConstructorID, err)
		}
	}

	return tx.Commit(ctx)
}

// SaveRaces stores race schedule idempotently.
func (r *Repository) SaveRaces(ctx context.Context, races []domain.Race) error {
	if len(races) == 0 {
		return nil
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("failed to begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	sql := `
	INSERT INTO races (race_id, season_year, round, name, circuit_id, race_date, race_time, url, created_at)
	VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
	ON CONFLICT (season_year, round) DO UPDATE SET
		name = EXCLUDED.name,
		circuit_id = EXCLUDED.circuit_id,
		race_date = EXCLUDED.race_date,
		race_time = EXCLUDED.race_time,
		url = EXCLUDED.url;`

	for _, rc := range races {
		if _, err := tx.Exec(ctx, sql, rc.RaceID, rc.SeasonYear, rc.Round, rc.Name, rc.CircuitID, rc.RaceDate, rc.RaceTime, rc.URL); err != nil {
			return fmt.Errorf("failed to upsert race %s: %w", rc.RaceID, err)
		}
	}

	return tx.Commit(ctx)
}

// SaveRaceResults stores race results idempotently.
func (r *Repository) SaveRaceResults(ctx context.Context, results []domain.RaceResult) error {
	if len(results) == 0 {
		return nil
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("failed to begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	sql := `
	INSERT INTO race_results (
		race_id, driver_id, constructor_id, number, grid, position, position_text,
		points, laps, status, time_millis, time_text, fastest_lap, fastest_lap_rank,
		fastest_lap_time, fastest_lap_avg_speed, classification, created_at
	) VALUES (
		$1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, NOW()
	)
	ON CONFLICT (race_id, driver_id) DO UPDATE SET
		constructor_id = EXCLUDED.constructor_id,
		number = EXCLUDED.number,
		grid = EXCLUDED.grid,
		position = EXCLUDED.position,
		position_text = EXCLUDED.position_text,
		points = EXCLUDED.points,
		laps = EXCLUDED.laps,
		status = EXCLUDED.status,
		time_millis = EXCLUDED.time_millis,
		time_text = EXCLUDED.time_text,
		fastest_lap = EXCLUDED.fastest_lap,
		fastest_lap_rank = EXCLUDED.fastest_lap_rank,
		fastest_lap_time = EXCLUDED.fastest_lap_time,
		fastest_lap_avg_speed = EXCLUDED.fastest_lap_avg_speed,
		classification = EXCLUDED.classification;`

	for _, res := range results {
		_, err := tx.Exec(ctx, sql,
			res.RaceID, res.DriverID, res.ConstructorID, res.Number, res.Grid, res.Position,
			res.PositionText, res.Points, res.Laps, res.Status, res.TimeMillis, res.TimeText,
			res.FastestLap, res.FastestLapRank, res.FastestLapTime, res.FastestLapAvgSpeed,
			string(res.Classification),
		)
		if err != nil {
			return fmt.Errorf("failed to upsert result for driver %s in race %s: %w", res.DriverID, res.RaceID, err)
		}
	}

	return tx.Commit(ctx)
}

// RecordIngestionRun logs the start or finish of an ingestion job.
func (r *Repository) RecordIngestionRun(ctx context.Context, source, entityType string, seasonYear, round int, count int, status, errMsg string) (int64, error) {
	var id int64
	sql := `
	INSERT INTO ingestion_runs (source, entity_type, season_year, round, records_processed, status, error_message, started_at, completed_at)
	VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), CASE WHEN $6 IN ('SUCCESS', 'FAILED') THEN NOW() ELSE NULL END)
	RETURNING id;`

	err := r.pool.QueryRow(ctx, sql, source, entityType, seasonYear, round, count, status, errMsg).Scan(&id)
	return id, err
}

// GetCoverageSummary computes total counts of ingested records in database.
func (r *Repository) GetCoverageSummary(ctx context.Context) (map[string]int, error) {
	summary := make(map[string]int)

	queries := map[string]string{
		"seasons":      "SELECT COUNT(*) FROM seasons",
		"circuits":     "SELECT COUNT(*) FROM circuits",
		"drivers":      "SELECT COUNT(*) FROM drivers",
		"constructors": "SELECT COUNT(*) FROM constructors",
		"races":        "SELECT COUNT(*) FROM races",
		"race_results": "SELECT COUNT(*) FROM race_results",
	}

	for key, q := range queries {
		var cnt int
		if err := r.pool.QueryRow(ctx, q).Scan(&cnt); err != nil && err != pgx.ErrNoRows {
			return nil, fmt.Errorf("failed to get count for %s: %w", key, err)
		}
		summary[key] = cnt
	}

	return summary, nil
}
