package historical

import (
	"context"
)

// Service provides business logic for querying historical F1 data.
type Service struct {
	repo *Repository
}

// NewService creates a new historical Service.
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// GetSeasons returns paginated seasons with bounds checks.
func (s *Service) GetSeasons(ctx context.Context, limit, offset int) ([]Season, int, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}
	if offset < 0 {
		offset = 0
	}
	return s.repo.GetSeasons(ctx, limit, offset)
}

// GetCircuits returns paginated circuits.
func (s *Service) GetCircuits(ctx context.Context, limit, offset int) ([]Circuit, int, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}
	if offset < 0 {
		offset = 0
	}
	return s.repo.GetCircuits(ctx, limit, offset)
}

// GetCircuitLayouts returns all versioned layouts for a circuit.
func (s *Service) GetCircuitLayouts(ctx context.Context, circuitID string) ([]CircuitLayout, error) {
	return s.repo.GetCircuitLayouts(ctx, circuitID)
}

// GetCircuitLayoutByID returns detailed layout geometry including corners, DRS, and sectors.
func (s *Service) GetCircuitLayoutByID(ctx context.Context, layoutID string) (*CircuitLayout, error) {
	return s.repo.GetCircuitLayoutByID(ctx, layoutID)
}

// GetCircuitByID returns a single circuit by its slug.
func (s *Service) GetCircuitByID(ctx context.Context, circuitID string) (*Circuit, error) {
	return s.repo.GetCircuitByID(ctx, circuitID)
}

// GetDrivers returns paginated drivers.
func (s *Service) GetDrivers(ctx context.Context, limit, offset int) ([]Driver, int, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}
	if offset < 0 {
		offset = 0
	}
	return s.repo.GetDrivers(ctx, limit, offset)
}

// GetDriverByID returns a single driver by ID.
func (s *Service) GetDriverByID(ctx context.Context, driverID string) (*Driver, error) {
	return s.repo.GetDriverByID(ctx, driverID)
}

// GetConstructors returns paginated constructors.
func (s *Service) GetConstructors(ctx context.Context, limit, offset int) ([]Constructor, int, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}
	if offset < 0 {
		offset = 0
	}
	return s.repo.GetConstructors(ctx, limit, offset)
}

// GetRacesBySeason returns the race schedule for a season.
func (s *Service) GetRacesBySeason(ctx context.Context, seasonYear int) ([]Race, error) {
	return s.repo.GetRacesBySeason(ctx, seasonYear)
}

// GetRaceResults returns race results for a season round.
func (s *Service) GetRaceResults(ctx context.Context, seasonYear, round int) ([]RaceResult, error) {
	return s.repo.GetRaceResults(ctx, seasonYear, round)
}

