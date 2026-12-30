# F1 Race Intelligence Platform

A high-performance Formula 1 intelligence platform built with **Go**, **PostgreSQL**, **Kafka**, **Redis**, and **Next.js**. The platform provides historical exploration (1950–present), interactive SVG circuit intelligence, lap telemetry overlays, tyre degradation physics modeling, deterministic historical race replay, real-time WebSocket streaming, live race-control feeds, what-if strategy simulation, championship analytics, and Prometheus observability.

---

## Key Principles & Design Rules

* **Deterministic Historical Replay:** Reconstructs race states slice-by-slice strictly from timestamped recorded events, never random or fabricated telemetry.
* **Strict Data Provenance:** Every displayed metric carries an explicit taxonomy: `RECORDED`, `DERIVED`, `ESTIMATED`, `PREDICTED`, `SIMULATED`, or `UNAVAILABLE`.
* **Zero Cost & Local-First:** Runs entirely via local containerized infrastructure (`docker compose`) using free, non-commercial open data (Jolpica-F1, OpenF1 community tier). No paid cloud subscriptions or API keys required.
* **No Authentication:** No signups, logins, JWTs, or role checks. Direct, instant access to race telemetry and insights.
* **Clean Architectural Separation:** Standalone Go modular backend and Next.js/TypeScript frontend.

---

## Tech Stack Overview

| Tier | Technology | Purpose |
|---|---|---|
| **Backend** | Go 1.26+, Gin, `pgx/v5`, `gorilla/websocket` | High-throughput REST API, WebSocket hub, ingestion workers, and replay engine. |
| **Relational Storage** | PostgreSQL 16 | Canonical source of truth for all historical F1 entities, results, and circuit layouts. |
| **Event Streaming** | Apache Kafka (KRaft mode) | Event bus for high-volume telemetry ingestion and replay clock distribution across 7 partitioned topics. |
| **Live State Cache** | Redis 7 | Ephemeral session projection, leaderboard, and live timing state cache with staleness detection. |
| **Observability** | Prometheus (`client_golang`) | Request latency histograms, WebSocket connection counts, cache metrics, and replay tick metrics at `/metrics`. |
| **Frontend** | Next.js 15.5, React 19, TypeScript, Tailwind CSS | Modular dashboard, responsive layout, dark/light theme tokens, and interactive charts. |
| **Visualization** | Recharts, Custom SVG Canvas | Multi-driver telemetry traces, delta analysis, and interactive SVG circuit layouts with corner/sector tooltips. |
| **Orchestration** | Docker Compose | Reproducible local deployment of all backing services. |

---

## Architecture & Data Flow

```text
                               ┌───────────────────────────────────────────┐
                               │           Free Open Providers             │
                               │  - Jolpica-F1 (Historical Ergast data)    │
                               │  - OpenF1 Community (Telemetry/Race Ctrl) │
                               └─────────────────────┬─────────────────────┘
                                                     │ HTTP (Rate Limited)
                                                     ▼
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                             Go Backend                                                │
│                                                                                                       │
│   ┌────────────────────┐      ┌─────────────────────────┐      ┌──────────────────────────────────┐   │
│   │  Ingestion Worker  ├─────►│      PostgreSQL 16      │◄─────┤       Historical Modules         │   │
│   │ (4 req/s polite)   │      │ (Canonical Truth Store) │      │  - Seasons, Circuits, Results    │   │
│   └────────────────────┘      └────────────┬────────────┘      └──────────────────────────────────┘   │
│                                            │                                                          │
│                                            ▼                                                          │
│   ┌────────────────────┐      ┌─────────────────────────┐      ┌──────────────────────────────────┐   │
│   │   Replay Engine    ├─────►│   Apache Kafka (KRaft)  ├─────►│      Live State Projector        │   │
│   │ (Time-Travel Clock)│      │  - f1.replay.events     │      │   - Session & Driver Projections │   │
│   └─────────┬──────────┘      │  - f1.telemetry.raw     │      └─────────────────┬────────────────┘   │
│             │                 └─────────────────────────┘                        │                    │
│             ▼                                                                    ▼                    │
│   ┌────────────────────┐                                       ┌──────────────────────────────────┐   │
│   │   WebSocket Hub    │                                       │             Redis 7              │   │
│   │ (Sub-second ticks) │                                       │    (Fast State Cache / TTL)      │   │
│   └─────────┬──────────┘                                       └─────────────────┬────────────────┘   │
│             │                                                                    │                    │
│             │                                                                    │                    │
│   ┌─────────┴──────────┐                                                         │                    │
│   │ Prometheus Metrics │                                                         │                    │
│   │ (GET /metrics)     │                                                         │                    │
│   └────────────────────┘                                                         │                    │
└─────────────┼────────────────────────────────────────────────────────────────────┼────────────────────┘
              │ WebSocket                                                          │ REST HTTP
              ▼                                                                    ▼
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       Next.js Frontend (/web)                                         │
│                                                                                                       │
│   ├── /circuits        : Interactive SVG Circuit Layouts (Sectors, DRS, Turns, Speeds)                │
│   ├── /telemetry       : Multi-driver telemetry overlay (Speed, Throttle, Brake, RPM, Gear)           │
│   ├── /strategy        : Tyre degradation timelines & pit stop duration analysis                      │
│   ├── /replay          : Deterministic historical replay scrubber (0.5x, 1x, 2x, 5x, 10x)             │
│   ├── /live            : Real-time WebSocket Timing Tower, Car HUD & SVG Track Radar                  │
│   ├── /live-provider   : OpenF1 live race-control feed, steward notifications & health status         │
│   ├── /simulator       : What-if race strategy simulator (Undercut/Overcut comparisons)               │
│   ├── /standings       : Championship standings progression & mathematical title clinch permutations  │
│   └── /observability   : Real-time Prometheus metrics monitor & backing infrastructure health         │
└───────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Quick Start & Local Setup

### Prerequisites
* **Docker & Docker Compose** (Desktop or CLI)
* **Go 1.24+** (for local backend development)
* **Node.js 20+ & npm** (for local frontend development)

### 1. Start Infrastructure & Backend Containers
```bash
# Clone the repository
git clone https://github.com/your-org/f1-race-intelligence.git
cd f1-race-intelligence

# Start PostgreSQL, Redis, Kafka (KRaft), and Go API
docker-compose -f backend/docker-compose.yml up -d
```

Verify service readiness:
```bash
# Check Docker containers
docker ps

# Verify API live probe
curl http://localhost:8080/livez
# Output: {"status":"UP"}

# Verify Prometheus metrics scrape endpoint
curl http://localhost:8080/metrics
```

### 2. Run the Next.js Frontend
```bash
cd frontend/web

# Install dependencies
npm ci

# Start development server
npm run dev
```
Open **`http://localhost:3010`** in your browser.

---

## Completed Milestones & Phase Coverage

| Milestone | Phase | Description | Deliverables | Status |
|---|---|---|---|---|
| **R1: Historical Explorer** | Phase 0–4 | Foundation, DB Schema, Ingestion & UI | Jolpica adapter, migrations 000001–000002, Seasons, Circuits, Results | **ACCEPTED** |
| **R2: Track Intelligence** | Phase 5–7 | Circuits, Telemetry & Pit Strategy | Interactive SVG layouts, telemetry comparison charts, stint timelines | **ACCEPTED** |
| **R3: Streaming Foundation** | Phase 8–10 | Kafka, Replay Engine & Redis Cache | KRaft broker, time-travel replay clock, Redis state projections | **ACCEPTED** |
| **R4: Live Experience** | Phase 11–12 | WebSocket Hub & Live Provider | Bi-directional WebSocket timing tower, OpenF1 community live feed | **ACCEPTED** |
| **R5: Race Intelligence** | Phase 13–14 | Strategy Simulator & Predictions | What-if undercut simulator, title clinch mathematical permutations | **ACCEPTED** |
| **R6: Portfolio Release** | Phase 15–16 | Observability & Portfolio Docs | Prometheus metrics, Gin latency middleware, CI test suite, portfolio docs | **ACCEPTED** |

Track full phase criteria in [`docs/PHASE_STATUS.md`](docs/PHASE_STATUS.md).

---

## API Surface Summary

All backend endpoints are prefixed with `/api/v1` and do not require authentication:

| Method | Endpoint | Description | Provenance |
|---|---|---|---|
| `GET` | `/seasons` | List all historical Formula 1 seasons (1950–present) | `RECORDED` |
| `GET` | `/circuits` | List all canonical Formula 1 circuits | `RECORDED` |
| `GET` | `/circuits/:circuitId/layouts` | Detailed circuit geometry, turns, DRS zones & sectors | `RECORDED` |
| `GET` | `/sessions/:sessionKey/drivers/:driverNumber/laps` | Lap-by-lap timing records | `RECORDED` |
| `GET` | `/sessions/:sessionKey/telemetry` | High-frequency car telemetry (speed, throttle, brake, gear) | `RECORDED` |
| `GET` | `/sessions/:sessionKey/strategy` | Stint timeline and pit stop duration analysis | `RECORDED` |
| `POST` | `/sessions/:sessionKey/strategy/compare` | Evaluate hypothetical strategy vs. recorded baseline | `SIMULATED` |
| `GET` | `/replay/state` | Current snapshot of time-travel replay clock | `RECORDED` |
| `POST` | `/replay/play` \| `/pause` \| `/seek` | Deterministic replay controls | `RECORDED` |
| `GET` | `/live/sessions/:sessionKey/state` | Redis live cached session projection | `DERIVED` |
| `GET` | `/live/provider/status` | OpenF1 free provider reachability & latency | `LIVE_EXTERNAL` |
| `GET` | `/live/sessions/:sessionKey/race-control` | Live FIA steward messages & flags | `LIVE_EXTERNAL` |
| `GET` | `/analytics/seasons/:year/standings` | WDC & WCC standings + mathematical title clinch projections | `ESTIMATED` |
| `GET` | `/ws/live` | Bi-directional WebSocket stream for live race dashboard | `DERIVED` |
| `GET` | `/metrics` | Standard Prometheus metric scraper target | `SYSTEM` |

---

## Licensing & Data Attribution

All external data utilized by this project is strictly for non-commercial educational and research purposes:
* Historical records courtesy of **Jolpica-F1** (Ergast successor) under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
* Live telemetry, weather, and session data courtesy of **OpenF1** under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
