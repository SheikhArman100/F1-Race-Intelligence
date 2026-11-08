package telemetry

import "time"

// Lap represents lap timing and sector durations for a driver.
type Lap struct {
	ID              int64     `json:"id,omitempty"`
	SessionKey      int       `json:"session_key"`
	RaceID          string    `json:"race_id"`
	DriverNumber    int       `json:"driver_number"`
	LapNumber       int       `json:"lap_number"`
	LapDuration     *float64  `json:"lap_duration,omitempty"`
	DateStart       *time.Time `json:"date_start,omitempty"`
	DurationSector1 *float64  `json:"duration_sector_1,omitempty"`
	DurationSector2 *float64  `json:"duration_sector_2,omitempty"`
	DurationSector3 *float64  `json:"duration_sector_3,omitempty"`
	SpeedTrap1      *int      `json:"speed_trap_1,omitempty"`
	SpeedTrap2      *int      `json:"speed_trap_2,omitempty"`
	IsPitOutLap     bool      `json:"is_pit_out_lap"`
	Stint           int       `json:"stint"`
	Provenance      string    `json:"provenance"`
}

// TelemetryPoint represents a single high-frequency sample point of car data.
type TelemetryPoint struct {
	ID             int64     `json:"id,omitempty"`
	SessionKey     int       `json:"session_key"`
	DriverNumber   int       `json:"driver_number"`
	LapNumber      *int      `json:"lap_number,omitempty"`
	RecordedAt     time.Time `json:"recorded_at"`
	Speed          int       `json:"speed"`          // km/h
	RPM            int       `json:"rpm"`            // Revolutions per minute
	Gear           int       `json:"gear"`           // 1-8
	Throttle       int       `json:"throttle"`       // 0-100%
	Brake          int       `json:"brake"`          // 0 or 100%
	DRS            int       `json:"drs"`            // 0=off, 10-14=active
	DistanceMeters *float64  `json:"distance_meters,omitempty"`
	Provenance     string    `json:"provenance"`
}

// TelemetryComparison represents aligned telemetry between two drivers on a lap.
type TelemetryComparison struct {
	SessionKey      int              `json:"session_key"`
	LapNumber       int              `json:"lap_number"`
	Driver1Number   int              `json:"driver1_number"`
	Driver2Number   int              `json:"driver2_number"`
	Driver1Telemetry []TelemetryPoint `json:"driver1_telemetry"`
	Driver2Telemetry []TelemetryPoint `json:"driver2_telemetry"`
	MaxSpeedDriver1 int              `json:"max_speed_driver1"`
	MaxSpeedDriver2 int              `json:"max_speed_driver2"`
	DeltaSpeedAvg   float64          `json:"delta_speed_avg"`
}

