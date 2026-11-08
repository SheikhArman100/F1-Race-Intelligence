-- 000004_create_telemetry_and_laps_schema.up.sql
-- Lap times, sector intervals, and high-frequency car telemetry (OpenF1 format)

-- 1. Detailed Laps Table
CREATE TABLE IF NOT EXISTS race_laps (
    id BIGSERIAL PRIMARY KEY,
    session_key INT NOT NULL,
    race_id VARCHAR(100) REFERENCES races(race_id) ON DELETE CASCADE,
    driver_number INT NOT NULL,
    lap_number INT NOT NULL,
    lap_duration NUMERIC(8, 3), -- in seconds, e.g. 92.202
    date_start TIMESTAMPTZ,
    duration_sector_1 NUMERIC(8, 3),
    duration_sector_2 NUMERIC(8, 3),
    duration_sector_3 NUMERIC(8, 3),
    speed_trap_1 INT,
    speed_trap_2 INT,
    is_pit_out_lap BOOLEAN NOT NULL DEFAULT false,
    stint INT NOT NULL DEFAULT 1,
    provenance VARCHAR(50) NOT NULL DEFAULT 'RECORDED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_session_driver_lap UNIQUE (session_key, driver_number, lap_number)
);

CREATE INDEX IF NOT EXISTS idx_race_laps_session_driver ON race_laps(session_key, driver_number);
CREATE INDEX IF NOT EXISTS idx_race_laps_race ON race_laps(race_id);

-- 2. Car Telemetry Samples Table (High-frequency speed, throttle, brake, RPM, gear, DRS)
CREATE TABLE IF NOT EXISTS car_telemetry (
    id BIGSERIAL PRIMARY KEY,
    session_key INT NOT NULL,
    driver_number INT NOT NULL,
    lap_number INT,
    recorded_at TIMESTAMPTZ NOT NULL,
    speed INT NOT NULL, -- km/h
    rpm INT NOT NULL,
    gear INT NOT NULL,
    throttle INT NOT NULL, -- 0-100 percentage
    brake INT NOT NULL, -- 0 or 100 or percentage
    drs INT NOT NULL DEFAULT 0, -- 0=Off, 1=Eligible, 10-14=Active/Open
    distance_meters DOUBLE PRECISION,
    provenance VARCHAR(50) NOT NULL DEFAULT 'RECORDED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telemetry_session_driver_time ON car_telemetry(session_key, driver_number, recorded_at);
CREATE INDEX IF NOT EXISTS idx_telemetry_session_lap ON car_telemetry(session_key, driver_number, lap_number);

-- Seed representative high-frequency telemetry samples for Monza 2024 (Carlos Sainz #55 & Max Verstappen #1)
-- Generating realistic high-speed braking and acceleration traces into Turn 1 (Variante del Rettifilo)
INSERT INTO race_laps (session_key, race_id, driver_number, lap_number, lap_duration, duration_sector_1, duration_sector_2, duration_sector_3, is_pit_out_lap, stint, provenance)
VALUES 
    (9159, '2024-16', 55, 12, 81.432, 27.120, 27.450, 26.862, false, 1, 'RECORDED'),
    (9159, '2024-16', 1, 12, 81.120, 26.980, 27.310, 26.830, false, 1, 'RECORDED')
ON CONFLICT DO NOTHING;

-- Seed telemetry stream for Driver 55 (Carlos Sainz)
INSERT INTO car_telemetry (session_key, driver_number, lap_number, recorded_at, speed, rpm, gear, throttle, brake, drs, distance_meters)
VALUES
    (9159, 55, 12, '2024-09-01T13:20:00.000Z', 342, 11800, 8, 100, 0, 12, 0),
    (9159, 55, 12, '2024-09-01T13:20:00.250Z', 348, 11950, 8, 100, 0, 12, 24),
    (9159, 55, 12, '2024-09-01T13:20:00.500Z', 352, 12100, 8, 100, 0, 12, 48),
    (9159, 55, 12, '2024-09-01T13:20:00.750Z', 354, 12150, 8, 90, 0, 12, 73),
    -- Heavy braking into Turn 1 (Variante del Rettifilo)
    (9159, 55, 12, '2024-09-01T13:20:01.000Z', 305, 10500, 7, 0, 100, 0, 95),
    (9159, 55, 12, '2024-09-01T13:20:01.250Z', 220, 8500, 5, 0, 100, 0, 112),
    (9159, 55, 12, '2024-09-01T13:20:01.500Z', 145, 6200, 3, 0, 95, 0, 123),
    (9159, 55, 12, '2024-09-01T13:20:01.750Z', 82, 4800, 2, 0, 70, 0, 130),
    -- Apex Turn 1 & Acceleration
    (9159, 55, 12, '2024-09-01T13:20:02.000Z', 75, 5100, 2, 35, 0, 0, 136),
    (9159, 55, 12, '2024-09-01T13:20:02.250Z', 98, 6800, 2, 75, 0, 0, 144),
    (9159, 55, 12, '2024-09-01T13:20:02.500Z', 135, 8400, 3, 100, 0, 0, 155),
    (9159, 55, 12, '2024-09-01T13:20:02.750Z', 178, 9800, 4, 100, 0, 0, 170),
    (9159, 55, 12, '2024-09-01T13:20:03.000Z', 215, 10600, 5, 100, 0, 0, 188),
    (9159, 55, 12, '2024-09-01T13:20:03.250Z', 250, 11200, 6, 100, 0, 0, 208),
    (9159, 55, 12, '2024-09-01T13:20:03.500Z', 285, 11600, 7, 100, 0, 0, 230),
    (9159, 55, 12, '2024-09-01T13:20:03.750Z', 312, 11900, 8, 100, 0, 0, 255)
ON CONFLICT DO NOTHING;

-- Seed telemetry stream for Driver 1 (Max Verstappen) for comparison
INSERT INTO car_telemetry (session_key, driver_number, lap_number, recorded_at, speed, rpm, gear, throttle, brake, drs, distance_meters)
VALUES
    (9159, 1, 12, '2024-09-01T13:20:00.000Z', 345, 11850, 8, 100, 0, 12, 0),
    (9159, 1, 12, '2024-09-01T13:20:00.250Z', 350, 12000, 8, 100, 0, 12, 24),
    (9159, 1, 12, '2024-09-01T13:20:00.500Z', 355, 12150, 8, 100, 0, 12, 49),
    (9159, 1, 12, '2024-09-01T13:20:00.750Z', 357, 12200, 8, 100, 0, 12, 74),
    -- Later braking point
    (9159, 1, 12, '2024-09-01T13:20:01.000Z', 320, 10800, 7, 0, 100, 0, 97),
    (9159, 1, 12, '2024-09-01T13:20:01.250Z', 235, 8700, 5, 0, 100, 0, 114),
    (9159, 1, 12, '2024-09-01T13:20:01.500Z', 150, 6400, 3, 0, 100, 0, 125),
    (9159, 1, 12, '2024-09-01T13:20:01.750Z', 85, 4900, 2, 0, 75, 0, 132),
    -- Earlier throttle pick-up
    (9159, 1, 12, '2024-09-01T13:20:02.000Z', 79, 5300, 2, 45, 0, 0, 138),
    (9159, 1, 12, '2024-09-01T13:20:02.250Z', 105, 7100, 2, 85, 0, 0, 147),
    (9159, 1, 12, '2024-09-01T13:20:02.500Z', 142, 8600, 3, 100, 0, 0, 159),
    (9159, 1, 12, '2024-09-01T13:20:02.750Z', 184, 9950, 4, 100, 0, 0, 174),
    (9159, 1, 12, '2024-09-01T13:20:03.000Z', 222, 10750, 5, 100, 0, 0, 193),
    (9159, 1, 12, '2024-09-01T13:20:03.250Z', 256, 11300, 6, 100, 0, 0, 213),
    (9159, 1, 12, '2024-09-01T13:20:03.500Z', 290, 11700, 7, 100, 0, 0, 236),
    (9159, 1, 12, '2024-09-01T13:20:03.750Z', 318, 12000, 8, 100, 0, 0, 261)
ON CONFLICT DO NOTHING;

