package strategy

// StintPlan defines one planned stint in a strategy simulation.
type StintPlan struct {
	Compound string `json:"compound"` // SOFT, MEDIUM, HARD
	Laps     int    `json:"laps"`
}

// SimulationRequest specifies parameters for hypothetical strategy exploration.
type SimulationRequest struct {
	SessionKey          int         `json:"session_key"`
	DriverNumber        int         `json:"driver_number"`
	TotalRaceLaps       int         `json:"total_race_laps"`
	BaselineLapSeconds  float64     `json:"baseline_lap_seconds"`  // e.g. 82.500s
	PitLaneLossSeconds  float64     `json:"pit_lane_loss_seconds"` // e.g. 24.0s at Monza
	SafetyCarLap        *int        `json:"safety_car_lap,omitempty"`
	SafetyCarDuration   *int        `json:"safety_car_duration_omitempty"`
	Stints              []StintPlan `json:"stints"`
}

// SimLapResult represents lap-by-lap simulated performance.
type SimLapResult struct {
	LapNumber      int     `json:"lap_number"`
	StintNumber    int     `json:"stint_number"`
	Compound       string  `json:"compound"`
	TyreAge        int     `json:"tyre_age"`
	LapTimeSeconds float64 `json:"lap_time_seconds"`
	TotalElapsed   float64 `json:"total_elapsed_seconds"`
	IsPitLap       bool    `json:"is_pit_lap"`
	PitLossSeconds float64 `json:"pit_loss_seconds,omitempty"`
	IsSafetyCar    bool    `json:"is_safety_car"`
}

// SimulationSummary compares hypothetical strategy against a recorded baseline.
type SimulationSummary struct {
	StrategyName         string         `json:"strategy_name"`
	TotalRaceTimeSeconds float64        `json:"total_race_time_seconds"`
	TotalPitStops        int            `json:"total_pit_stops"`
	TotalPitLossSeconds  float64        `json:"total_pit_loss_seconds"`
	AvgLapTimeSeconds    float64        `json:"avg_lap_time_seconds"`
	DeltaToBaseline      float64        `json:"delta_to_baseline_seconds"` // negative means faster
	Assumptions          []string       `json:"assumptions"`
	DataProvenance       string         `json:"data_provenance"` // SIMULATED / ESTIMATED
	Laps                 []SimLapResult `json:"laps"`
}

// SimulationComparison holds baseline vs hypothetical scenario outcomes.
type SimulationComparison struct {
	SessionKey   int                 `json:"session_key"`
	DriverNumber int                 `json:"driver_number"`
	Baseline     SimulationSummary   `json:"baseline"`
	Hypothetical SimulationSummary   `json:"hypothetical"`
	Verdict      string              `json:"verdict"` // UNDERCUT_ADVANTAGE, OVERCUT_ADVANTAGE, EQUIVALENT, SLOWER
	DeltaSeconds float64             `json:"delta_seconds"`
}

