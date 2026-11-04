# System Architecture Overview

## 1. System Vision & Architecture Principles

The **F1 Race Intelligence** platform is designed as an end-to-end, deterministic Formula 1 telemetry and race intelligence system covering historical seasons (1950–present), circuit layouts, telemetry, pit stop analytics, and synchronized race replay.

```mermaid
flowchart TD
    subgraph Data Sources ["External Data Providers (Free & Open)"]
        Jolpica["Jolpica-F1 REST API\n(Historical 1950+, CC BY-NC-SA 4.0)"]
        OpenF1["OpenF1 REST / Stream\n(Modern 2023+, Free Community Tier)"]
        GeoData["Open Circuit Geometries\n(Public Domain / CC SVGs)"]
    end

    subgraph Backend ["Go Backend (Modular Monolith)"]
        Ingest["Ingestion Worker\n(Adapters, Rate Limiting, Idempotency)"]
        API["REST API Service (/api/v1)\n(Go / Gin / pgx)"]
        ReplayEng["Deterministic Replay Engine\n(Seek, Clock, State Interpolation)"]
        WSServer["WebSocket Server\n(Session Broadcast & Subscriptions)"]
    end

    subgraph Storage ["Storage & Streaming Tier (Docker Compose)"]
        Postgres[(PostgreSQL 16\nPrimary Source of Truth & Migrations)]
        Kafka[[Kafka Cluster\nEvent Streaming & Telemetry Topics]]
        Redis[(Redis 7\nLive Session Projections & Cache)]
    end

    subgraph Frontend ["Frontend Application"]
        Web["Next.js + TypeScript Web App\n(Tailwind CSS, ECharts, SVG Track Maps)"]
    end

    Jolpica --> Ingest
    OpenF1 --> Ingest
    GeoData --> Ingest

    Ingest --> Postgres
    Ingest --> Kafka

    Kafka --> ReplayEng
    Kafka --> Redis
    ReplayEng --> Kafka

    Postgres --> API
    Redis --> API
    Redis --> WSServer

    API --> Web
    WSServer <--> Web
```

---

## 2. Component Boundaries & Responsibilities

### 2.1 Backend (`backend/`)
Implemented as a cohesive modular Go monolith before considering microservice decomposition:
* **`cmd/api`**: Serves normalized `/api/v1` REST endpoints for seasons, circuits, drivers, constructors, standings, telemetry, and replay state. Handlers remain thin with validation; domain logic resides in internal modules.
* **`cmd/ingestion-worker`**: Orchestrates polite data retrieval from Jolpica-F1 and OpenF1. Enforces client-side rate limiting (leaky bucket/token bucket), tracks retrieval provenance, and writes idempotent entities to PostgreSQL and Kafka.
* **`cmd/replay-worker`**: Runs the deterministic historical race replay clock (0.5x, 1x, 2x, 5x, 10x). Reconstructs race state slice-by-slice strictly from timestamped recorded events.
* **`cmd/websocket-server`**: Pushes live-style replay frames (timing towers, driver coordinates, flag changes) to connected web browsers with backpressure and subscription management.

### 2.2 Storage & Streaming Tier
* **PostgreSQL (v16)**: The canonical, relational source of truth. Stores all historical seasons, drivers, results, qualifying records, circuits, lap times, pit stops, and normalized schema models.
* **Apache Kafka**: Decouples high-volume telemetry samples and replay events from database transactions. Handles event families: `f1.session.events`, `f1.telemetry.raw`, `f1.driver.positions`, `f1.lap.events`, `f1.pitstop.events`, `f1.racecontrol.events`, and `f1.replay.events`.
* **Redis (v7)**: Serves ephemeral read-projections for the active race session, timing tower order, and current lap state. Redis is an ephemeral view, never the source of truth.

### 2.3 Frontend (`frontend/web/`)
A Next.js (TypeScript) standalone single-page/SSR web application:
* Modular views: Season Overview, Historical Explorer, Circuit Intelligence (interactive SVG tracks), Telemetry Comparator, and Live/Replay Race Control.
* Visualization: Custom SVG circuit layouts, Apache ECharts for telemetry traces (speed, throttle, brake, gear, RPM, DRS).
* Zero authentication: Direct access without login screens, user profiles, or paywalls.

---

## 3. Data Classification & Provenance Taxonomy

Every data point rendered on the frontend or returned via API must explicitly carry a classification enum:

| Classification | Definition | Example |
|---|---|---|
| `RECORDED` | Primary, raw historical facts directly sourced from verified providers. | Official race finishing positions, qualifying lap times, pit stop durations. |
| `DERIVED` | Direct mathematical computations produced deterministically from `RECORDED` data. | Sector gap deltas, average stint pace, rolling lap speed. |
| `ESTIMATED` | Statistical models or approximations with stated assumptions. | Tyre degradation rates, pit window openings, undercut delta estimates. |
| `PREDICTED` | Forward-looking probabilistic projections based on historical data. | Championship clinching probability, expected finishing position. |
| `SIMULATED` | Hypothetical "what-if" counterfactual calculations. | Re-running race strategy with an alternative lap-20 pit stop. |
| `UNAVAILABLE` | Data that does not exist in the source or lacks sufficient sampling fidelity. | Telemetry for 1976 season races, missing speed-trap data. |

**Strict Rule:** Missing data is explicitly returned and surfaced as `UNAVAILABLE`. Data points are never fabricated, interpolated without declaration, or randomized.

---

## 4. Non-Functional & Security Constraints
* **Authentication & Authorization:** None. The application has no auth boundary, user tables, passwords, or JWTs.
* **Local-First Deployment:** Entire architecture orchestrated via local `docker-compose.yml` (PostgreSQL, Kafka, Redis, API, Frontend).
* **Zero Cost Requirement:** Absolutely no paid cloud dependencies, hosted API tokens, or credit cards required for default execution.

