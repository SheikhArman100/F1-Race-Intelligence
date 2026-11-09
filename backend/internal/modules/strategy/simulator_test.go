package strategy

import (
	"testing"
)

func TestStrategySimulator_OneStopVsTwoStop(t *testing.T) {
	sim := NewStrategySimulator()

	// 1-stop: Medium (20 laps) -> Hard (33 laps) = 53 laps
	oneStopReq := SimulationRequest{
		SessionKey:         9158,
		DriverNumber:       16, // Leclerc Monza 2024 (1-stop winner)
		TotalRaceLaps:      53,
		BaselineLapSeconds: 84.0,
		PitLaneLossSeconds: 24.0,
		Stints: []StintPlan{
			{Compound: "MEDIUM", Laps: 20},
			{Compound: "HARD", Laps: 33},
		},
	}

	// 2-stop: Medium (15 laps) -> Hard (18 laps) -> Hard (20 laps) = 53 laps
	twoStopReq := SimulationRequest{
		SessionKey:         9158,
		DriverNumber:       81, // Piastri Monza 2024 (2-stop P2)
		TotalRaceLaps:      53,
		BaselineLapSeconds: 84.0,
		PitLaneLossSeconds: 24.0,
		Stints: []StintPlan{
			{Compound: "MEDIUM", Laps: 15},
			{Compound: "HARD", Laps: 18},
			{Compound: "HARD", Laps: 20},
		},
	}

	comparison := sim.CompareEvaluations(twoStopReq, oneStopReq)

	if comparison.Baseline.TotalPitStops != 2 {
		t.Errorf("expected 2 pit stops for baseline, got %d", comparison.Baseline.TotalPitStops)
	}
	if comparison.Hypothetical.TotalPitStops != 1 {
		t.Errorf("expected 1 pit stop for hypothetical, got %d", comparison.Hypothetical.TotalPitStops)
	}

	// 1-stop saves ~24s pit lane loss minus tyre deg
	if comparison.DeltaSeconds >= 0 {
		t.Errorf("expected 1-stop to be faster in this simulation, delta was: %.3f", comparison.DeltaSeconds)
	}
	if comparison.Hypothetical.DataProvenance != "SIMULATED / ESTIMATED" {
		t.Errorf("expected SIMULATED / ESTIMATED provenance, got: %s", comparison.Hypothetical.DataProvenance)
	}
}

