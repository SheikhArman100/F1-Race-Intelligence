package domain

import (
	"time"
)

// DataClassification denotes the truth boundary of any datum.
type DataClassification string

const (
	ClassificationRecorded    DataClassification = "RECORDED"
	ClassificationDerived     DataClassification = "DERIVED"
	ClassificationEstimated   DataClassification = "ESTIMATED"
	ClassificationPredicted   DataClassification = "PREDICTED"
	ClassificationSimulated   DataClassification = "SIMULATED"
	ClassificationUnavailable DataClassification = "UNAVAILABLE"
)

// Season represents an F1 championship season.
type Season struct {
	Year      int       `json:"year"`
	URL       string    `json:"url"`
	CreatedAt time.Time `json:"created_at"`
}

// Circuit represents a racing venue layout.
type Circuit struct {
	CircuitID string   `json:"circuit_id"`
	Name      string   `json:"name"`
	Locality  string   `json:"locality"`
	Country   string   `json:"country"`
	Lat       *float64 `json:"lat,omitempty"`
	Lng       *float64 `json:"lng,omitempty"`
	URL       string   `json:"url"`
}

// Driver represents a Formula 1 racing driver.
type Driver struct {
	DriverID        string  `json:"driver_id"`
	PermanentNumber string  `json:"permanent_number,omitempty"`
	Code            string  `json:"code,omitempty"`
	GivenName       string  `json:"given_name"`
	FamilyName      string  `json:"family_name"`
	DateOfBirth     *string `json:"date_of_birth,omitempty"`
	Nationality     string  `json:"nationality"`
	URL             string  `json:"url"`
}

// Constructor represents an F1 team/constructor.
type Constructor struct {
	ConstructorID string `json:"constructor_id"`
	Name          string `json:"name"`
	Nationality   string `json:"nationality"`
	URL           string `json:"url"`
}

// Race represents a Grand Prix round within a season calendar.
type Race struct {
	RaceID     string    `json:"race_id"`
	SeasonYear int       `json:"season_year"`
	Round      int       `json:"round"`
	Name       string    `json:"name"`
	CircuitID  string    `json:"circuit_id"`
	RaceDate   string    `json:"race_date"`
	RaceTime   *string   `json:"race_time,omitempty"`
	URL        string    `json:"url"`
	Circuit    *Circuit  `json:"circuit,omitempty"`
}

// RaceResult represents an individual driver result in a completed race.
type RaceResult struct {
	ID                 int64              `json:"id,omitempty"`
	RaceID             string             `json:"race_id"`
	DriverID           string             `json:"driver_id"`
	ConstructorID      string             `json:"constructor_id"`
	Number             *int               `json:"number,omitempty"`
	Grid               int                `json:"grid"`
	Position           *int               `json:"position,omitempty"`
	PositionText       string             `json:"position_text"`
	Points             float64            `json:"points"`
	Laps               int                `json:"laps"`
	Status             string             `json:"status"`
	TimeMillis         *int64             `json:"time_millis,omitempty"`
	TimeText           string             `json:"time_text,omitempty"`
	FastestLap         *int               `json:"fastest_lap,omitempty"`
	FastestLapRank     *int               `json:"fastest_lap_rank,omitempty"`
	FastestLapTime     string             `json:"fastest_lap_time,omitempty"`
	FastestLapAvgSpeed *float64           `json:"fastest_lap_avg_speed,omitempty"`
	Classification     DataClassification `json:"classification"`
	Driver             *Driver            `json:"driver,omitempty"`
	Constructor        *Constructor       `json:"constructor,omitempty"`
}

// DriverStanding represents driver championship standings at a given round.
type DriverStanding struct {
	SeasonYear   int          `json:"season_year"`
	Round        int          `json:"round"`
	DriverID     string       `json:"driver_id"`
	Points       float64      `json:"points"`
	Position     int          `json:"position"`
	PositionText string       `json:"position_text"`
	Wins         int          `json:"wins"`
	Driver       *Driver      `json:"driver,omitempty"`
}

// ConstructorStanding represents constructor championship standings at a given round.
type ConstructorStanding struct {
	SeasonYear    int          `json:"season_year"`
	Round         int          `json:"round"`
	ConstructorID string       `json:"constructor_id"`
	Points        float64      `json:"points"`
	Position      int          `json:"position"`
	PositionText  string       `json:"position_text"`
	Wins          int          `json:"wins"`
	Constructor   *Constructor `json:"constructor,omitempty"`
}

