package strategy

import "time"

// PitStop represents a single pit stop entry with transit and stationary duration.
type PitStop struct {
	ID                     int64      `json:"id,omitempty"`
	SessionKey             int        `json:"session_key"`
	RaceID                 string     `json:"race_id"`
	DriverNumber           int        `json:"driver_number"`
	LapNumber              int        `json:"lap_number"`
	StopNumber             int        `json:"stop_number"`
	PitLaneDurationSeconds *float64   `json:"pit_lane_duration_seconds,omitempty"`
	StopDurationSeconds    *float64   `json:"stop_duration_seconds,omitempty"`
	RecordedAt             *time.Time `json:"recorded_at,omitempty"`
	Provenance             string     `json:"provenance"`
}

// DriverStint represents a continuous sequence of laps on a single tyre set.
type DriverStint struct {
	ID                 int64    `json:"id,omitempty"`
	SessionKey         int      `json:"session_key"`
	RaceID             string   `json:"race_id"`
	DriverNumber       int      `json:"driver_number"`
	StintNumber        int      `json:"stint_number"`
	Compound           string   `json:"compound"` // SOFT, MEDIUM, HARD, INTERMEDIATE, WET
	IsNewSet           bool     `json:"is_new_set"`
	StartLap           int      `json:"start_lap"`
	EndLap             *int     `json:"end_lap,omitempty"`
	TotalLaps          *int     `json:"total_laps,omitempty"`
	AvgLapTimeSeconds  *float64 `json:"avg_lap_time_seconds,omitempty"`
	DegradationSlope   *float64 `json:"degradation_slope,omitempty"`
	Provenance         string   `json:"provenance"`
}

// StrategyOverview provides stint timelines and pit stop data for a session.
type StrategyOverview struct {
	SessionKey int           `json:"session_key"`
	RaceID     string        `json:"race_id"`
	Stints     []DriverStint `json:"stints"`
	PitStops   []PitStop     `json:"pit_stops"`
}

