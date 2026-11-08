-- ============================================================================
-- Migration: 000006_create_replay_events_schema.up.sql
-- Module: Replay Engine (Phase 9)
-- Description: Replay events timeline, state snapshots, and driver positions
-- ============================================================================

-- 1. Replay Sessions Table (Registered replays from recorded sessions)
CREATE TABLE IF NOT EXISTS replay_sessions (
    id VARCHAR(64) PRIMARY KEY, -- e.g. 'replay-monza-2024'
    session_key INT NOT NULL,
    race_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    circuit_id VARCHAR(64) NOT NULL,
    total_laps INT NOT NULL DEFAULT 53,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    duration_seconds INT NOT NULL,
    provenance VARCHAR(32) NOT NULL DEFAULT 'RECORDED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_replay_race FOREIGN KEY (race_id) REFERENCES races(race_id) ON DELETE CASCADE
);

-- 2. Replay Driver Positions & Progress Timeline
-- Normalized, timestamp-indexed state slices at 1-second / micro-sector resolution
CREATE TABLE IF NOT EXISTS replay_timeline_events (
    id BIGSERIAL PRIMARY KEY,
    session_key INT NOT NULL,
    elapsed_seconds INT NOT NULL,      -- Offset from race green flag (0 to race end)
    event_timestamp TIMESTAMPTZ NOT NULL,
    event_type VARCHAR(64) NOT NULL,    -- 'TICK', 'LAP_COMPLETE', 'PIT_STOP', 'SAFETY_CAR', 'OVERTAKE'
    driver_number INT,
    driver_code VARCHAR(8),
    position INT,                       -- P1..P20
    lap_number INT,
    gap_to_leader_seconds NUMERIC(6, 3),
    interval_seconds NUMERIC(6, 3),
    speed_kmh INT,
    compound VARCHAR(16),
    flag VARCHAR(32) DEFAULT 'GREEN',   -- GREEN, YELLOW, VIRTUAL_SAFETY_CAR, SAFETY_CAR, RED, CHEQUERED
    provenance VARCHAR(32) NOT NULL DEFAULT 'RECORDED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_replay_events_session_elapsed 
    ON replay_timeline_events(session_key, elapsed_seconds);
CREATE INDEX IF NOT EXISTS idx_replay_events_driver 
    ON replay_timeline_events(session_key, driver_number);

-- Seed Replay Session for Monza 2024 (Italian Grand Prix)
INSERT INTO replay_sessions (id, session_key, race_id, name, circuit_id, total_laps, start_time, end_time, duration_seconds, provenance)
VALUES (
    'monza-2024',
    9159,
    '2024-16',
    '2024 Italian Grand Prix - Monza Replay',
    'monza',
    53,
    '2024-09-01T13:00:00Z',
    '2024-09-01T14:25:00Z',
    5100,
    'RECORDED'
) ON CONFLICT (id) DO NOTHING;

-- Seed Timeline Slice for Monza 2024 Replay
-- Key moments: Green Flag (0s), Lap 1 Chicanes (60s), First Pit Window (900s), Second Pit / Attack (1800s), Chequered Flag Finish
INSERT INTO replay_timeline_events (session_key, elapsed_seconds, event_timestamp, event_type, driver_number, driver_code, position, lap_number, gap_to_leader_seconds, interval_seconds, speed_kmh, compound, flag, provenance)
VALUES
    -- T=0s: Green Flag Start
    (9159, 0, '2024-09-01T13:03:00Z', 'TICK', 4, 'NOR', 1, 1, 0.000, 0.000, 290, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 0, '2024-09-01T13:03:00Z', 'TICK', 81, 'PIA', 2, 1, 0.280, 0.280, 288, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 0, '2024-09-01T13:03:00Z', 'TICK', 16, 'LEC', 3, 1, 0.650, 0.370, 289, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 0, '2024-09-01T13:03:00Z', 'TICK', 55, 'SAI', 4, 1, 1.100, 0.450, 287, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 0, '2024-09-01T13:03:00Z', 'TICK', 1, 'VER', 5, 1, 1.550, 0.450, 291, 'HARD', 'GREEN', 'RECORDED'),
    (9159, 0, '2024-09-01T13:03:00Z', 'TICK', 44, 'HAM', 6, 1, 2.100, 0.550, 288, 'HARD', 'GREEN', 'RECORDED'),

    -- T=60s: Lap 1 Turn 4 (Piastri overtakes Norris for P1 at della Roggia)
    (9159, 60, '2024-09-01T13:04:00Z', 'OVERTAKE', 81, 'PIA', 1, 1, 0.000, 0.000, 220, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 60, '2024-09-01T13:04:00Z', 'OVERTAKE', 16, 'LEC', 2, 1, 0.420, 0.420, 218, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 60, '2024-09-01T13:04:00Z', 'TICK', 4, 'NOR', 3, 1, 0.850, 0.430, 215, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 60, '2024-09-01T13:04:00Z', 'TICK', 55, 'SAI', 4, 1, 1.450, 0.600, 216, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 60, '2024-09-01T13:04:00Z', 'TICK', 1, 'VER', 5, 1, 2.200, 0.750, 219, 'HARD', 'GREEN', 'RECORDED'),
    (9159, 60, '2024-09-01T13:04:00Z', 'TICK', 44, 'HAM', 6, 1, 2.900, 0.700, 217, 'HARD', 'GREEN', 'RECORDED'),

    -- T=300s: Lap 4 DRS Enabled
    (9159, 300, '2024-09-01T13:08:00Z', 'TICK', 81, 'PIA', 1, 4, 0.000, 0.000, 345, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 300, '2024-09-01T13:08:00Z', 'TICK', 16, 'LEC', 2, 4, 0.980, 0.980, 348, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 300, '2024-09-01T13:08:00Z', 'TICK', 4, 'NOR', 3, 4, 1.820, 0.840, 342, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 300, '2024-09-01T13:08:00Z', 'TICK', 55, 'SAI', 4, 4, 3.100, 1.280, 344, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 300, '2024-09-01T13:08:00Z', 'TICK', 1, 'VER', 5, 4, 4.650, 1.550, 349, 'HARD', 'GREEN', 'RECORDED'),
    (9159, 300, '2024-09-01T13:08:00Z', 'TICK', 44, 'HAM', 6, 4, 6.200, 1.550, 346, 'HARD', 'GREEN', 'RECORDED'),

    -- T=900s: Lap 14-15 Pit Window Opens (Norris pits Lap 14, Leclerc pits Lap 15)
    (9159, 900, '2024-09-01T13:18:00Z', 'PIT_STOP', 4, 'NOR', 7, 14, 24.200, 2.500, 80, 'HARD', 'GREEN', 'RECORDED'),
    (9159, 900, '2024-09-01T13:18:00Z', 'TICK', 81, 'PIA', 1, 14, 0.000, 0.000, 346, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 900, '2024-09-01T13:18:00Z', 'TICK', 16, 'LEC', 2, 14, 1.450, 1.450, 344, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 900, '2024-09-01T13:18:00Z', 'TICK', 55, 'SAI', 3, 14, 3.800, 2.350, 343, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 900, '2024-09-01T13:18:00Z', 'TICK', 1, 'VER', 4, 14, 7.200, 3.400, 347, 'HARD', 'GREEN', 'RECORDED'),

    -- T=1020s: Lap 16 (Piastri pits, Leclerc 1-stop strategy commitment begins)
    (9159, 1020, '2024-09-01T13:20:00Z', 'PIT_STOP', 81, 'PIA', 4, 16, 23.050, 2.200, 80, 'HARD', 'GREEN', 'RECORDED'),
    (9159, 1020, '2024-09-01T13:20:00Z', 'TICK', 55, 'SAI', 1, 16, 0.000, 0.000, 344, 'MEDIUM', 'GREEN', 'RECORDED'),
    (9159, 1020, '2024-09-01T13:20:00Z', 'TICK', 1, 'VER', 2, 16, 3.100, 3.100, 348, 'HARD', 'GREEN', 'RECORDED'),
    (9159, 1020, '2024-09-01T13:20:00Z', 'TICK', 16, 'LEC', 3, 16, 6.200, 3.100, 345, 'HARD', 'GREEN', 'RECORDED'),

    -- T=2300s: Lap 38 (McLaren second pit stop for Piastri, Leclerc takes Lead on 1-Stop)
    (9159, 2300, '2024-09-01T13:41:20Z', 'OVERTAKE', 16, 'LEC', 1, 38, 0.000, 0.000, 345, 'HARD', 'GREEN', 'RECORDED'),
    (9159, 2300, '2024-09-01T13:41:20Z', 'TICK', 55, 'SAI', 2, 38, 11.200, 11.200, 341, 'HARD', 'GREEN', 'RECORDED'),
    (9159, 2300, '2024-09-01T13:41:20Z', 'PIT_STOP', 81, 'PIA', 3, 38, 17.500, 6.300, 80, 'HARD', 'GREEN', 'RECORDED'),
    (9159, 2300, '2024-09-01T13:41:20Z', 'TICK', 4, 'NOR', 4, 38, 20.800, 3.300, 343, 'HARD', 'GREEN', 'RECORDED'),
    (9159, 2300, '2024-09-01T13:41:20Z', 'TICK', 1, 'VER', 5, 38, 31.400, 10.600, 346, 'HARD', 'GREEN', 'RECORDED'),

    -- T=3180s: Lap 53 Race Finish (Leclerc wins for Ferrari at Monza!)
    (9159, 3180, '2024-09-01T13:56:00Z', 'TICK', 16, 'LEC', 1, 53, 0.000, 0.000, 335, 'HARD', 'CHEQUERED', 'RECORDED'),
    (9159, 3180, '2024-09-01T13:56:00Z', 'TICK', 81, 'PIA', 2, 53, 2.664, 2.664, 342, 'HARD', 'CHEQUERED', 'RECORDED'),
    (9159, 3180, '2024-09-01T13:56:00Z', 'TICK', 4, 'NOR', 3, 53, 6.153, 3.489, 344, 'HARD', 'CHEQUERED', 'RECORDED'),
    (9159, 3180, '2024-09-01T13:56:00Z', 'TICK', 55, 'SAI', 4, 53, 15.621, 9.468, 338, 'HARD', 'CHEQUERED', 'RECORDED'),
    (9159, 3180, '2024-09-01T13:56:00Z', 'TICK', 44, 'HAM', 5, 53, 22.820, 7.199, 340, 'HARD', 'CHEQUERED', 'RECORDED'),
    (9159, 3180, '2024-09-01T13:56:00Z', 'TICK', 1, 'VER', 6, 53, 37.932, 15.112, 345, 'HARD', 'CHEQUERED', 'RECORDED')
ON CONFLICT DO NOTHING;

