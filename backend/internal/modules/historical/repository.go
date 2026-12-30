package historical

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5"

	"github.com/f1-race-intelligence/backend/internal/platform/database"
)

// Repository handles database operations for the Historical module.
type Repository struct {
	pool *database.Pool
}

// NewRepository creates a new historical repository.
func NewRepository(pool *database.Pool) *Repository {
	return &Repository{pool: pool}
}

// GetSeasons retrieves seasons paginated in descending order.
func (r *Repository) GetSeasons(ctx context.Context, limit, offset int) ([]Season, int, error) {
	var total int
	err := r.pool.QueryRow(ctx, "SELECT COUNT(*) FROM seasons").Scan(&total)
	if err != nil {
		return nil, 0, fmt.Errorf("failed counting seasons: %w", err)
	}

	rows, err := r.pool.Query(ctx, "SELECT year, url, created_at FROM seasons ORDER BY year DESC LIMIT $1 OFFSET $2", limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("failed querying seasons: %w", err)
	}
	defer rows.Close()

	var seasons []Season
	for rows.Next() {
		var s Season
		if err := rows.Scan(&s.Year, &s.URL, &s.CreatedAt); err != nil {
			return nil, 0, fmt.Errorf("failed scanning season: %w", err)
		}
		seasons = append(seasons, s)
	}

	return seasons, total, nil
}

// GetCircuits retrieves circuits paginated.
func (r *Repository) GetCircuits(ctx context.Context, limit, offset int) ([]Circuit, int, error) {
	var total int
	err := r.pool.QueryRow(ctx, "SELECT COUNT(*) FROM circuits").Scan(&total)
	if err != nil {
		return nil, 0, fmt.Errorf("failed counting circuits: %w", err)
	}

	rows, err := r.pool.Query(ctx, "SELECT circuit_id, name, locality, country, lat, lng, url FROM circuits ORDER BY name ASC LIMIT $1 OFFSET $2", limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("failed querying circuits: %w", err)
	}
	defer rows.Close()

	var circuits []Circuit
	for rows.Next() {
		var c Circuit
		if err := rows.Scan(&c.CircuitID, &c.Name, &c.Locality, &c.Country, &c.Lat, &c.Lng, &c.URL); err != nil {
			return nil, 0, fmt.Errorf("failed scanning circuit: %w", err)
		}
		circuits = append(circuits, c)
	}

	return circuits, total, nil
}

// GetCircuitLayouts retrieves all available versioned layouts for a circuit.
func (r *Repository) GetCircuitLayouts(ctx context.Context, circuitID string) ([]CircuitLayout, error) {
	sql := `
	SELECT layout_id, circuit_id, version_name, first_year, last_year, track_length_meters,
	       corners_count, drs_zones_count, svg_viewbox, track_path_svg, pit_lane_path_svg,
	       provenance, source_attribution
	FROM circuit_layouts
	WHERE circuit_id = $1
	ORDER BY first_year DESC NULLS LAST`

	rows, err := r.pool.Query(ctx, sql, circuitID)
	if err != nil {
		return nil, fmt.Errorf("failed querying circuit layouts for %s: %w", circuitID, err)
	}
	defer rows.Close()

	var layouts []CircuitLayout
	for rows.Next() {
		var l CircuitLayout
		var pit *string
		var prov string
		err := rows.Scan(
			&l.LayoutID, &l.CircuitID, &l.VersionName, &l.FirstYear, &l.LastYear, &l.TrackLengthMeters,
			&l.CornersCount, &l.DRSZonesCount, &l.SVGViewbox, &l.TrackPathSVG, &pit,
			&prov, &l.SourceAttribution,
		)
		if err != nil {
			return nil, fmt.Errorf("failed scanning layout: %w", err)
		}
		l.PitLanePathSVG = pit
		l.Provenance = DataClassification(prov)
		layouts = append(layouts, l)
	}

	return layouts, nil
}

// GetCircuitLayoutByID retrieves a specific layout with all of its track markers.
func (r *Repository) GetCircuitLayoutByID(ctx context.Context, layoutID string) (*CircuitLayout, error) {
	sql := `
	SELECT layout_id, circuit_id, version_name, first_year, last_year, track_length_meters,
	       corners_count, drs_zones_count, svg_viewbox, track_path_svg, pit_lane_path_svg,
	       provenance, source_attribution
	FROM circuit_layouts
	WHERE layout_id = $1`

	var l CircuitLayout
	var pit *string
	var prov string
	err := r.pool.QueryRow(ctx, sql, layoutID).Scan(
		&l.LayoutID, &l.CircuitID, &l.VersionName, &l.FirstYear, &l.LastYear, &l.TrackLengthMeters,
		&l.CornersCount, &l.DRSZonesCount, &l.SVGViewbox, &l.TrackPathSVG, &pit,
		&prov, &l.SourceAttribution,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("failed querying layout %s: %w", layoutID, err)
	}
	l.PitLanePathSVG = pit
	l.Provenance = DataClassification(prov)

	// Fetch Points
	pSQL := `
	SELECT id, layout_id, point_type, number, name, sector, x, y
	FROM circuit_points
	WHERE layout_id = $1
	ORDER BY number ASC NULLS LAST, id ASC`

	pRows, err := r.pool.Query(ctx, pSQL, layoutID)
	if err == nil {
		defer pRows.Close()
		for pRows.Next() {
			var p CircuitPoint
			var num, sec *int
			if scanErr := pRows.Scan(&p.ID, &p.LayoutID, &p.PointType, &num, &p.Name, &sec, &p.X, &p.Y); scanErr == nil {
				p.Number = num
				p.Sector = sec
				l.Points = append(l.Points, p)
			}
		}
	}

	return &l, nil
}

func (r *Repository) GetCircuitByID(ctx context.Context, circuitID string) (*Circuit, error) {
	var c Circuit
	sql := "SELECT circuit_id, name, locality, country, lat, lng, url FROM circuits WHERE circuit_id = $1"
	err := r.pool.QueryRow(ctx, sql, circuitID).Scan(&c.CircuitID, &c.Name, &c.Locality, &c.Country, &c.Lat, &c.Lng, &c.URL)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("failed querying circuit %s: %w", circuitID, err)
	}
	return &c, nil
}

// GetDrivers retrieves drivers paginated.
func (r *Repository) GetDrivers(ctx context.Context, limit, offset int) ([]Driver, int, error) {
	var total int
	err := r.pool.QueryRow(ctx, "SELECT COUNT(*) FROM drivers").Scan(&total)
	if err != nil {
		return nil, 0, fmt.Errorf("failed counting drivers: %w", err)
	}

	rows, err := r.pool.Query(ctx, "SELECT driver_id, permanent_number, code, given_name, family_name, date_of_birth, nationality, url FROM drivers ORDER BY family_name ASC LIMIT $1 OFFSET $2", limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("failed querying drivers: %w", err)
	}
	defer rows.Close()

	var drivers []Driver
	for rows.Next() {
		var d Driver
		var dob *string
		if err := rows.Scan(&d.DriverID, &d.PermanentNumber, &d.Code, &d.GivenName, &d.FamilyName, &dob, &d.Nationality, &d.URL); err != nil {
			return nil, 0, fmt.Errorf("failed scanning driver: %w", err)
		}
		d.DateOfBirth = dob
		drivers = append(drivers, d)
	}

	return drivers, total, nil
}

// GetDriverByID retrieves a driver by ID.
func (r *Repository) GetDriverByID(ctx context.Context, driverID string) (*Driver, error) {
	var d Driver
	var dob *string
	sql := "SELECT driver_id, permanent_number, code, given_name, family_name, date_of_birth, nationality, url FROM drivers WHERE driver_id = $1"
	err := r.pool.QueryRow(ctx, sql, driverID).Scan(&d.DriverID, &d.PermanentNumber, &d.Code, &d.GivenName, &d.FamilyName, &dob, &d.Nationality, &d.URL)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("failed querying driver %s: %w", driverID, err)
	}
	d.DateOfBirth = dob
	return &d, nil
}

// GetConstructors retrieves constructors paginated.
func (r *Repository) GetConstructors(ctx context.Context, limit, offset int) ([]Constructor, int, error) {
	var total int
	err := r.pool.QueryRow(ctx, "SELECT COUNT(*) FROM constructors").Scan(&total)
	if err != nil {
		return nil, 0, fmt.Errorf("failed counting constructors: %w", err)
	}

	rows, err := r.pool.Query(ctx, "SELECT constructor_id, name, nationality, url FROM constructors ORDER BY name ASC LIMIT $1 OFFSET $2", limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("failed querying constructors: %w", err)
	}
	defer rows.Close()

	var constructors []Constructor
	for rows.Next() {
		var c Constructor
		if err := rows.Scan(&c.ConstructorID, &c.Name, &c.Nationality, &c.URL); err != nil {
			return nil, 0, fmt.Errorf("failed scanning constructor: %w", err)
		}
		constructors = append(constructors, c)
	}

	return constructors, total, nil
}

// GetRacesBySeason retrieves the race calendar for a season.
func (r *Repository) GetRacesBySeason(ctx context.Context, seasonYear int) ([]Race, error) {
	sql := `
	SELECT r.race_id, r.season_year, r.round, r.name, r.circuit_id, 
	       to_char(r.race_date, 'YYYY-MM-DD') as race_date, 
	       COALESCE(r.race_time::text, '') as race_time, 
	       r.url,
	       c.name, c.locality, c.country
	FROM races r
	LEFT JOIN circuits c ON r.circuit_id = c.circuit_id
	WHERE r.season_year = $1
	ORDER BY r.round ASC`

	rows, err := r.pool.Query(ctx, sql, seasonYear)
	if err != nil {
		return nil, fmt.Errorf("failed querying races for season %d: %w", seasonYear, err)
	}
	defer rows.Close()

	var races []Race
	for rows.Next() {
		var rc Race
		var circ Circuit
		var raceTimeStr string
		if err := rows.Scan(&rc.RaceID, &rc.SeasonYear, &rc.Round, &rc.Name, &rc.CircuitID, &rc.RaceDate, &raceTimeStr, &rc.URL, &circ.Name, &circ.Locality, &circ.Country); err != nil {
			return nil, fmt.Errorf("failed scanning race: %w", err)
		}
		if raceTimeStr != "" {
			rc.RaceTime = &raceTimeStr
		}
		circ.CircuitID = rc.CircuitID
		rc.Circuit = &circ
		races = append(races, rc)
	}

	return races, nil
}

// GetRaceResults retrieves results for a specific season round.
func (r *Repository) GetRaceResults(ctx context.Context, seasonYear, round int) ([]RaceResult, error) {
	sql := `
	SELECT rr.id, rr.race_id, rr.driver_id, rr.constructor_id, rr.number, rr.grid, rr.position,
	       rr.position_text, rr.points, rr.laps, rr.status, rr.time_millis, rr.time_text,
	       rr.fastest_lap, rr.fastest_lap_rank, rr.fastest_lap_time, rr.fastest_lap_avg_speed, rr.classification,
	       d.code, d.given_name, d.family_name, d.nationality,
	       c.name, c.nationality
	FROM race_results rr
	INNER JOIN races r ON rr.race_id = r.race_id
	LEFT JOIN drivers d ON rr.driver_id = d.driver_id
	LEFT JOIN constructors c ON rr.constructor_id = c.constructor_id
	WHERE r.season_year = $1 AND r.round = $2
	ORDER BY rr.position ASC NULLS LAST, rr.grid ASC`

	rows, err := r.pool.Query(ctx, sql, seasonYear, round)
	if err != nil {
		return nil, fmt.Errorf("failed querying results for season %d round %d: %w", seasonYear, round, err)
	}
	defer rows.Close()

	var results []RaceResult
	for rows.Next() {
		var res RaceResult
		var d Driver
		var c Constructor
		var classStr string

		err := rows.Scan(
			&res.ID, &res.RaceID, &res.DriverID, &res.ConstructorID, &res.Number, &res.Grid, &res.Position,
			&res.PositionText, &res.Points, &res.Laps, &res.Status, &res.TimeMillis, &res.TimeText,
			&res.FastestLap, &res.FastestLapRank, &res.FastestLapTime, &res.FastestLapAvgSpeed, &classStr,
			&d.Code, &d.GivenName, &d.FamilyName, &d.Nationality,
			&c.Name, &c.Nationality,
		)
		if err != nil {
			return nil, fmt.Errorf("failed scanning race result: %w", err)
		}

		res.Classification = DataClassification(classStr)
		d.DriverID = res.DriverID
		c.ConstructorID = res.ConstructorID
		res.Driver = &d
		res.Constructor = &c

		results = append(results, res)
	}

	return results, nil
}

