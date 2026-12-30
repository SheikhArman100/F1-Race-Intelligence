package analytics

// DriverStandingItem represents a driver standing row with progression.
type DriverStandingItem struct {
	Position       int     `json:"position"`
	DriverID       string  `json:"driver_id"`
	DriverCode     string  `json:"driver_code"`
	GivenName      string  `json:"given_name"`
	FamilyName     string  `json:"family_name"`
	ConstructorID  string  `json:"constructor_id"`
	ConstructorName string `json:"constructor_name"`
	Points         float64 `json:"points"`
	Wins           int     `json:"wins"`
	Podiums        int     `json:"podiums"`
	DataProvenance string  `json:"data_provenance"`
}

// ConstructorStandingItem represents a constructor standing row.
type ConstructorStandingItem struct {
	Position       int     `json:"position"`
	ConstructorID  string  `json:"constructor_id"`
	Name           string  `json:"name"`
	Nationality    string  `json:"nationality"`
	Points         float64 `json:"points"`
	Wins           int     `json:"wins"`
	DataProvenance string  `json:"data_provenance"`
}

// TitleClinchScenario evaluates title clinching permutations for remaining rounds.
type TitleClinchScenario struct {
	LeaderDriverCode    string  `json:"leader_driver_code"`
	LeaderPoints        float64 `json:"leader_points"`
	ChallengerCode      string  `json:"challenger_code"`
	ChallengerPoints    float64 `json:"challenger_points"`
	CurrentGap          float64 `json:"current_gap"`
	RemainingRaces      int     `json:"remaining_races"`
	RemainingSprints    int     `json:"remaining_sprints"`
	MaxPointsAvailable  float64 `json:"max_points_available"`
	IsClenched          bool    `json:"is_clenched"`
	EarliestClinchRound *int    `json:"earliest_clinch_round,omitempty"`
	ClinchCondition     string  `json:"clinch_condition"`
	Assumptions         []string `json:"assumptions"`
	DataProvenance      string  `json:"data_provenance"` // ESTIMATED / PROJECTED
}

// SeasonChampionshipResponse aggregates full standings and title clinch status.
type SeasonChampionshipResponse struct {
	SeasonYear            int                       `json:"season_year"`
	ApplicablePointsRule  string                    `json:"applicable_points_rule"`
	CompletedRaces        int                       `json:"completed_races"`
	TotalCalendarRaces    int                       `json:"total_calendar_races"`
	DriverStandings       []DriverStandingItem      `json:"driver_standings"`
	ConstructorStandings  []ConstructorStandingItem `json:"constructor_standings"`
	TitleClinchScenario   *TitleClinchScenario      `json:"title_clinch_scenario,omitempty"`
}

