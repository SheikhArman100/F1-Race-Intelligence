-- 000002_create_historical_f1_schema.up.sql
-- Relational historical schema for F1 Race Intelligence with provenance and idempotency

-- 1. Seasons
CREATE TABLE IF NOT EXISTS seasons (
    year INT PRIMARY KEY,
    url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Circuits
CREATE TABLE IF NOT EXISTS circuits (
    circuit_id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    locality VARCHAR(255) NOT NULL DEFAULT '',
    country VARCHAR(255) NOT NULL DEFAULT '',
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION,
    url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Drivers
CREATE TABLE IF NOT EXISTS drivers (
    driver_id VARCHAR(100) PRIMARY KEY,
    permanent_number VARCHAR(10) DEFAULT '',
    code VARCHAR(10) DEFAULT '',
    given_name VARCHAR(100) NOT NULL,
    family_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    nationality VARCHAR(100) NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Constructors (Teams)
CREATE TABLE IF NOT EXISTS constructors (
    constructor_id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    nationality VARCHAR(100) NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Races
CREATE TABLE IF NOT EXISTS races (
    race_id VARCHAR(100) PRIMARY KEY, -- e.g. "2024-1" or "2024-bahrain"
    season_year INT NOT NULL REFERENCES seasons(year) ON DELETE CASCADE,
    round INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    circuit_id VARCHAR(100) NOT NULL REFERENCES circuits(circuit_id),
    race_date DATE NOT NULL,
    race_time TIME,
    url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_season_round UNIQUE (season_year, round)
);

CREATE INDEX IF NOT EXISTS idx_races_season ON races(season_year);

-- 6. Race Results
CREATE TABLE IF NOT EXISTS race_results (
    id BIGSERIAL PRIMARY KEY,
    race_id VARCHAR(100) NOT NULL REFERENCES races(race_id) ON DELETE CASCADE,
    driver_id VARCHAR(100) NOT NULL REFERENCES drivers(driver_id),
    constructor_id VARCHAR(100) NOT NULL REFERENCES constructors(constructor_id),
    number INT,
    grid INT NOT NULL DEFAULT 0,
    position INT,
    position_text VARCHAR(20) NOT NULL DEFAULT '',
    points NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
    laps INT NOT NULL DEFAULT 0,
    status VARCHAR(100) NOT NULL DEFAULT '',
    time_millis BIGINT,
    time_text VARCHAR(100) DEFAULT '',
    fastest_lap INT,
    fastest_lap_rank INT,
    fastest_lap_time VARCHAR(50) DEFAULT '',
    fastest_lap_avg_speed NUMERIC(8, 3),
    classification VARCHAR(20) NOT NULL DEFAULT 'RECORDED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_race_driver UNIQUE (race_id, driver_id)
);

CREATE INDEX IF NOT EXISTS idx_results_race ON race_results(race_id);
CREATE INDEX IF NOT EXISTS idx_results_driver ON race_results(driver_id);
CREATE INDEX IF NOT EXISTS idx_results_constructor ON race_results(constructor_id);

-- 7. Driver Standings
CREATE TABLE IF NOT EXISTS driver_standings (
    id BIGSERIAL PRIMARY KEY,
    season_year INT NOT NULL REFERENCES seasons(year) ON DELETE CASCADE,
    round INT NOT NULL,
    driver_id VARCHAR(100) NOT NULL REFERENCES drivers(driver_id),
    points NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
    position INT NOT NULL,
    position_text VARCHAR(20) NOT NULL DEFAULT '',
    wins INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_driver_season_round UNIQUE (season_year, round, driver_id)
);

CREATE INDEX IF NOT EXISTS idx_driver_standings_season ON driver_standings(season_year, round);

-- 8. Constructor Standings
CREATE TABLE IF NOT EXISTS constructor_standings (
    id BIGSERIAL PRIMARY KEY,
    season_year INT NOT NULL REFERENCES seasons(year) ON DELETE CASCADE,
    round INT NOT NULL,
    constructor_id VARCHAR(100) NOT NULL REFERENCES constructors(constructor_id),
    points NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
    position INT NOT NULL,
    position_text VARCHAR(20) NOT NULL DEFAULT '',
    wins INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_constructor_season_round UNIQUE (season_year, round, constructor_id)
);

CREATE INDEX IF NOT EXISTS idx_constructor_standings_season ON constructor_standings(season_year, round);

-- 9. Ingestion Tracking & Audit Log
CREATE TABLE IF NOT EXISTS ingestion_runs (
    id BIGSERIAL PRIMARY KEY,
    source VARCHAR(50) NOT NULL, -- e.g. "jolpica"
    entity_type VARCHAR(50) NOT NULL, -- e.g. "seasons", "races", "results", "standings"
    season_year INT,
    round INT,
    records_processed INT NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL, -- "IN_PROGRESS", "SUCCESS", "FAILED"
    error_message TEXT DEFAULT '',
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ingestion_runs_source ON ingestion_runs(source, entity_type);

