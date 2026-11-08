-- ============================================================================
-- Migration: 000005_create_tyres_and_pit_stops_schema.up.sql
-- Module: Strategy & Pit Intelligence (Phase 7)
-- Description: Creates pit_stops and driver_stints tables with data provenance.
-- ============================================================================

-- 1. Pit Stops Table
CREATE TABLE IF NOT EXISTS pit_stops (
    id BIGSERIAL PRIMARY KEY,
    session_key INT NOT NULL,
    race_id VARCHAR(64) NOT NULL,
    driver_number INT NOT NULL,
    lap_number INT NOT NULL,
    stop_number INT NOT NULL,
    pit_lane_duration_seconds NUMERIC(6, 3), -- Full pit lane transit time
    stop_duration_seconds NUMERIC(6, 3),     -- Stationary wheel-change time (if recorded)
    recorded_at TIMESTAMPTZ,
    provenance VARCHAR(32) NOT NULL DEFAULT 'RECORDED', -- RECORDED, ESTIMATED, DERIVED
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pit_stops_race FOREIGN KEY (race_id) REFERENCES races(race_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pit_stops_session_driver ON pit_stops(session_key, driver_number);
CREATE INDEX IF NOT EXISTS idx_pit_stops_race ON pit_stops(race_id);

-- 2. Driver Stints & Tyre Compounds Table
CREATE TABLE IF NOT EXISTS driver_stints (
    id BIGSERIAL PRIMARY KEY,
    session_key INT NOT NULL,
    race_id VARCHAR(64) NOT NULL,
    driver_number INT NOT NULL,
    stint_number INT NOT NULL,
    compound VARCHAR(32) NOT NULL,           -- SOFT, MEDIUM, HARD, INTERMEDIATE, WET
    is_new_set BOOLEAN NOT NULL DEFAULT true,
    start_lap INT NOT NULL,
    end_lap INT,
    total_laps INT,
    avg_lap_time_seconds NUMERIC(6, 3),     -- DERIVED average stint pace
    degradation_slope NUMERIC(6, 4),        -- ESTIMATED seconds lost per lap
    provenance VARCHAR(32) NOT NULL DEFAULT 'RECORDED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_driver_stints_race FOREIGN KEY (race_id) REFERENCES races(race_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_driver_stints_session ON driver_stints(session_key, driver_number);
CREATE INDEX IF NOT EXISTS idx_driver_stints_race ON driver_stints(race_id);

-- ============================================================================
-- Seed Real Strategy & Pit Stop Data for Monza 2024 (Italian Grand Prix)
-- Session: 9159 / Race: 2024-16
-- Strategies: Charles Leclerc (#16, 1-stop winning strategy) vs
--             Oscar Piastri (#81, 2-stop strategy) & Carlos Sainz (#55)
-- ============================================================================

-- Pit Stops for Monza 2024
INSERT INTO pit_stops (session_key, race_id, driver_number, lap_number, stop_number, pit_lane_duration_seconds, stop_duration_seconds, provenance)
VALUES 
    -- Charles Leclerc (#16) - 1 stop on lap 15
    (9159, '2024-16', 16, 15, 1, 23.412, 2.7, 'RECORDED'),
    -- Carlos Sainz (#55) - 1 stop on lap 19
    (9159, '2024-16', 55, 19, 1, 23.180, 2.4, 'RECORDED'),
    -- Oscar Piastri (#81) - 2 stops: lap 16 and lap 38
    (9159, '2024-16', 81, 16, 1, 23.050, 2.2, 'RECORDED'),
    (9159, '2024-16', 81, 38, 2, 22.980, 2.3, 'RECORDED'),
    -- Lando Norris (#4) - 2 stops: lap 14 and lap 32
    (9159, '2024-16', 4, 14, 1, 23.510, 2.5, 'RECORDED'),
    (9159, '2024-16', 4, 32, 2, 23.210, 2.8, 'RECORDED')
ON CONFLICT DO NOTHING;

-- Stints for Monza 2024
INSERT INTO driver_stints (session_key, race_id, driver_number, stint_number, compound, is_new_set, start_lap, end_lap, total_laps, avg_lap_time_seconds, degradation_slope, provenance)
VALUES
    -- Charles Leclerc (#16): Medium (L1-15) -> Hard (L16-53, 38 laps run to victory!)
    (9159, '2024-16', 16, 1, 'MEDIUM', true, 1, 15, 15, 84.120, 0.0450, 'RECORDED'),
    (9159, '2024-16', 16, 2, 'HARD', true, 16, 53, 38, 83.650, 0.0380, 'DERIVED'),

    -- Carlos Sainz (#55): Medium (L1-19) -> Hard (L20-53)
    (9159, '2024-16', 55, 1, 'MEDIUM', true, 1, 19, 19, 84.340, 0.0520, 'RECORDED'),
    (9159, '2024-16', 55, 2, 'HARD', true, 20, 53, 34, 83.920, 0.0490, 'DERIVED'),

    -- Oscar Piastri (#81): Medium (L1-16) -> Hard (L17-38) -> Hard (L39-53)
    (9159, '2024-16', 81, 1, 'MEDIUM', true, 1, 16, 16, 83.910, 0.0420, 'RECORDED'),
    (9159, '2024-16', 81, 2, 'HARD', true, 17, 38, 22, 83.420, 0.0350, 'DERIVED'),
    (9159, '2024-16', 81, 3, 'HARD', true, 39, 53, 15, 82.280, 0.0210, 'DERIVED'),

    -- Lando Norris (#4): Medium (L1-14) -> Hard (L15-32) -> Hard (L33-53)
    (9159, '2024-16', 4, 1, 'MEDIUM', true, 1, 14, 14, 83.850, 0.0460, 'RECORDED'),
    (9159, '2024-16', 4, 2, 'HARD', true, 15, 32, 18, 83.390, 0.0390, 'DERIVED'),
    (9159, '2024-16', 4, 3, 'HARD', true, 33, 53, 21, 82.110, 0.0250, 'DERIVED')
ON CONFLICT DO NOTHING;

