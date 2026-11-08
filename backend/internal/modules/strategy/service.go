package strategy

import (
	"context"
)

// Service provides domain logic for tyre strategy and pit stop analysis.
type Service struct {
	repo *Repository
}

// NewService creates a new strategy service.
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// GetSessionStrategy returns all stints and pit stops for a given session.
func (s *Service) GetSessionStrategy(ctx context.Context, sessionKey int) (*StrategyOverview, error) {
	stints, err := s.repo.GetStintsBySession(ctx, sessionKey)
	if err != nil {
		return nil, err
	}
	if stints == nil {
		stints = []DriverStint{}
	}

	stops, err := s.repo.GetPitStopsBySession(ctx, sessionKey)
	if err != nil {
		return nil, err
	}
	if stops == nil {
		stops = []PitStop{}
	}

	raceID := ""
	if len(stints) > 0 {
		raceID = stints[0].RaceID
	} else if len(stops) > 0 {
		raceID = stops[0].RaceID
	}

	return &StrategyOverview{
		SessionKey: sessionKey,
		RaceID:     raceID,
		Stints:     stints,
		PitStops:   stops,
	}, nil
}

