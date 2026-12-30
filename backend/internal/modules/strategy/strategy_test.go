package strategy_test

import (
	"testing"

	"github.com/f1-race-intelligence/backend/internal/modules/strategy"
)

func TestStrategyModels(t *testing.T) {
	stint := strategy.DriverStint{
		SessionKey:   9159,
		RaceID:       "2024-16",
		DriverNumber: 16,
		StintNumber:  1,
		Compound:     "MEDIUM",
		StartLap:     1,
		Provenance:   "RECORDED",
	}

	if stint.Compound != "MEDIUM" || stint.DriverNumber != 16 {
		t.Errorf("unexpected stint data")
	}

	stop := strategy.PitStop{
		SessionKey:   9159,
		RaceID:       "2024-16",
		DriverNumber: 16,
		LapNumber:    15,
		StopNumber:   1,
		Provenance:   "RECORDED",
	}

	if stop.LapNumber != 15 || stop.StopNumber != 1 {
		t.Errorf("unexpected pit stop data")
	}
}

