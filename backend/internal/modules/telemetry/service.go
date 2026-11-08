package telemetry

import (
	"context"
	"math"
)

// Service coordinates lap analytics and driver telemetry comparisons.
type Service struct {
	repo *Repository
}

// NewService creates a new telemetry Service.
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// GetLaps retrieves all recorded laps for a driver.
func (s *Service) GetLaps(ctx context.Context, sessionKey, driverNumber int) ([]Lap, error) {
	return s.repo.GetLaps(ctx, sessionKey, driverNumber)
}

// GetTelemetry retrieves telemetry for a single driver on a given lap.
func (s *Service) GetTelemetry(ctx context.Context, sessionKey, driverNumber, lapNumber int) ([]TelemetryPoint, error) {
	return s.repo.GetTelemetryPoints(ctx, sessionKey, driverNumber, lapNumber)
}

// CompareTelemetry fetches and calculates comparative metrics between two drivers on the same lap.
func (s *Service) CompareTelemetry(ctx context.Context, sessionKey, lapNumber, driver1, driver2 int) (*TelemetryComparison, error) {
	t1, err := s.repo.GetTelemetryPoints(ctx, sessionKey, driver1, lapNumber)
	if err != nil {
		return nil, err
	}

	t2, err := s.repo.GetTelemetryPoints(ctx, sessionKey, driver2, lapNumber)
	if err != nil {
		return nil, err
	}

	maxSpd1, maxSpd2 := 0, 0
	for _, p := range t1 {
		if p.Speed > maxSpd1 {
			maxSpd1 = p.Speed
		}
	}
	for _, p := range t2 {
		if p.Speed > maxSpd2 {
			maxSpd2 = p.Speed
		}
	}

	// Calculate average delta speed where samples align
	var totalDelta float64
	matchCount := 0
	minLen := int(math.Min(float64(len(t1)), float64(len(t2))))
	for i := 0; i < minLen; i++ {
		totalDelta += float64(t1[i].Speed - t2[i].Speed)
		matchCount++
	}

	avgDelta := 0.0
	if matchCount > 0 {
		avgDelta = math.Round((totalDelta/float64(matchCount))*10) / 10
	}

	return &TelemetryComparison{
		SessionKey:       sessionKey,
		LapNumber:        lapNumber,
		Driver1Number:    driver1,
		Driver2Number:    driver2,
		Driver1Telemetry: t1,
		Driver2Telemetry: t2,
		MaxSpeedDriver1:  maxSpd1,
		MaxSpeedDriver2:  maxSpd2,
		DeltaSpeedAvg:    avgDelta,
	}, nil
}

