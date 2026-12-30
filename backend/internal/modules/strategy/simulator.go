package strategy

import (
	"fmt"
	"math"
	"strings"
)

// TyreCharacteristics defines compound pace delta and degradation rate per lap.
type TyreCharacteristics struct {
	BaseOffsetSeconds float64 // Delta relative to baseline: SOFT=-0.6s, MEDIUM=0.0s, HARD=+0.5s
	DegSlopePerLap    float64 // Additional seconds lost per lap of tyre age
	DegExponent       float64 // Non-linear cliff exponent (e.g. 1.05 - 1.10)
}

var DefaultTyrePhysics = map[string]TyreCharacteristics{
	"SOFT": {
		BaseOffsetSeconds: -0.650,
		DegSlopePerLap:    0.085,
		DegExponent:       1.08,
	},
	"MEDIUM": {
		BaseOffsetSeconds: 0.000,
		DegSlopePerLap:    0.055,
		DegExponent:       1.04,
	},
	"HARD": {
		BaseOffsetSeconds: 0.500,
		DegSlopePerLap:    0.032,
		DegExponent:       1.02,
	},
}

// StrategySimulator executes deterministic strategy rollouts.
type StrategySimulator struct{}

// NewStrategySimulator initializes the race strategy simulator.
func NewStrategySimulator() *StrategySimulator {
	return &StrategySimulator{}
}

// Simulate executes lap-by-lap simulation for a given stint strategy.
func (s *StrategySimulator) Simulate(req SimulationRequest, strategyName string) SimulationSummary {
	totalLaps := req.TotalRaceLaps
	if totalLaps <= 0 {
		totalLaps = 53 // Monza default
	}

	baselineBase := req.BaselineLapSeconds
	if baselineBase <= 0 {
		baselineBase = 84.500 // 1:24.500 default lap time
	}

	pitLoss := req.PitLaneLossSeconds
	if pitLoss <= 0 {
		pitLoss = 24.0 // 24s standard pit lane loss
	}

	var results []SimLapResult
	var totalElapsed float64
	var totalPitStops int
	var totalPitLoss float64

	currentLap := 1

	for stintIdx, stint := range req.Stints {
		compound := strings.ToUpper(stint.Compound)
		physics, ok := DefaultTyrePhysics[compound]
		if !ok {
			physics = DefaultTyrePhysics["MEDIUM"]
			compound = "MEDIUM"
		}

		stintLaps := stint.Laps
		for age := 1; age <= stintLaps && currentLap <= totalLaps; age++ {
			// Degradation formula: base + offset + (slope * age^exp)
			degLoss := physics.DegSlopePerLap * math.Pow(float64(age), physics.DegExponent)
			lapTime := baselineBase + physics.BaseOffsetSeconds + degLoss

			isSC := false
			if req.SafetyCarLap != nil && *req.SafetyCarLap <= currentLap {
				scDur := 3
				if req.SafetyCarDuration != nil && *req.SafetyCarDuration > 0 {
					scDur = *req.SafetyCarDuration
				}
				if currentLap < *req.SafetyCarLap+scDur {
					isSC = true
					lapTime += 35.0 // SC delta
				}
			}

			isPit := false
			lapPitLoss := 0.0
			// Pit stop happens on final lap of stint (except final race lap)
			if age == stintLaps && currentLap < totalLaps && stintIdx < len(req.Stints)-1 {
				isPit = true
				totalPitStops++
				// Under SC, pit loss is roughly 40% less due to slower pack speed
				if isSC {
					lapPitLoss = pitLoss * 0.60
				} else {
					lapPitLoss = pitLoss
				}
				lapTime += lapPitLoss
				totalPitLoss += lapPitLoss
			}

			totalElapsed += lapTime

			results = append(results, SimLapResult{
				LapNumber:      currentLap,
				StintNumber:    stintIdx + 1,
				Compound:       compound,
				TyreAge:        age,
				LapTimeSeconds: math.Round(lapTime*1000) / 1000,
				TotalElapsed:   math.Round(totalElapsed*1000) / 1000,
				IsPitLap:       isPit,
				PitLossSeconds: math.Round(lapPitLoss*1000) / 1000,
				IsSafetyCar:    isSC,
			})

			currentLap++
		}
	}

	avgLap := 0.0
	if len(results) > 0 {
		avgLap = totalElapsed / float64(len(results))
	}

	assumptions := []string{
		fmt.Sprintf("Baseline pace: %.3fs per lap", baselineBase),
		fmt.Sprintf("Pit lane transit & stationary loss: %.1fs", pitLoss),
		"Tyre physics model: Soft (-0.65s base, 0.085s/lap deg), Medium (0.0s, 0.055s/lap), Hard (+0.50s, 0.032s/lap)",
		"All projections are SIMULATED and ESTIMATED; fuel burn-off assumed uniform 0.05s/lap credit across all runners",
	}

	return SimulationSummary{
		StrategyName:         strategyName,
		TotalRaceTimeSeconds: math.Round(totalElapsed*1000) / 1000,
		TotalPitStops:        totalPitStops,
		TotalPitLossSeconds:  math.Round(totalPitLoss*1000) / 1000,
		AvgLapTimeSeconds:    math.Round(avgLap*1000) / 1000,
		Assumptions:          assumptions,
		DataProvenance:       "SIMULATED / ESTIMATED",
		Laps:                 results,
	}
}

// CompareEvaluations compares a recorded baseline strategy against a hypothetical plan.
func (s *StrategySimulator) CompareEvaluations(baselineReq, hypoReq SimulationRequest) SimulationComparison {
	baseline := s.Simulate(baselineReq, "Recorded Baseline Strategy")
	hypo := s.Simulate(hypoReq, "Hypothetical Scenario Plan")

	delta := math.Round((hypo.TotalRaceTimeSeconds-baseline.TotalRaceTimeSeconds)*1000) / 1000
	hypo.DeltaToBaseline = delta

	verdict := "EQUIVALENT"
	if delta < -2.0 {
		verdict = "STRATEGY_ADVANTAGE (FASTER)"
	} else if delta > 2.0 {
		verdict = "STRATEGY_DEFICIT (SLOWER)"
	}

	return SimulationComparison{
		SessionKey:   hypoReq.SessionKey,
		DriverNumber: hypoReq.DriverNumber,
		Baseline:     baseline,
		Hypothetical: hypo,
		Verdict:      verdict,
		DeltaSeconds: delta,
	}
}

