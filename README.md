# F1 Race Intelligence Platform

A high-performance Formula 1 intelligence platform built with **Go**, **PostgreSQL**, **Kafka**, **Redis**, and **Next.js**. The platform provides historical exploration (1950–present), interactive circuit intelligence, telemetry and tyre degradation analytics, and a deterministic historical race replay engine.

---

## Key Principles & Design Rules

* **Deterministic Historical Replay:** Reconstructs race states slice-by-slice strictly from timestamped recorded events, never random or fabricated telemetry.
* **Strict Data Provenance:** Every displayed metric carries an explicit taxonomy: `RECORDED`, `DERIVED`, `ESTIMATED`, `PREDICTED`, `SIMULATED`, or `UNAVAILABLE`.
* **Zero Cost & Local-First:** Runs entirely via local containerized infrastructure (`docker compose`) using free, non-commercial open data (Jolpica-F1, OpenF1 free tier). No paid cloud subscriptions or API keys required.
* **No Authentication:** No signups, logins, JWTs, or role checks. Direct, instant access to race telemetry and insights.
* **Clean Architectural Separation:** Standalone Go modular backend and Next.js/TypeScript frontend.

---

## Tech Stack Overview

| Tier | Technology | Purpose |
|---|---|---|
| **Backend** | Go 1.26+, Gin, `pgx/v5` | High-throughput REST API, ingestion workers, and replay engine. |
| **Relational Storage** | PostgreSQL 16 | Canonical source of truth for all historical F1 entities and results. |
| **Event Streaming** | Apache Kafka | Event bus for high-volume telemetry ingestion and replay clock distribution. |
| **Live State Cache** | Redis 7 | Ephemeral session projection, leaderboard, and live timing state cache. |
| **Frontend** | Next.js, React, Tailwind CSS | Modular dashboard, season explorer, telemetry charts, and race control. |
| **Visualization** | Apache ECharts, Custom SVG | High-frequency telemetry traces and responsive interactive circuit maps. |
| **Orchestration** | Docker Compose | Reproducible local deployment of all backing services. |

---

## Project Structure

```text
.
├── backend/                  # Go modular monolith
│   ├── cmd/                  # Entry points: api, ingestion-worker, replay-worker, websocket-server
│   ├── internal/             # Domain logic, application services, adapters, transport
│   ├── migrations/           # SQL migration files
│   └── configs/              # Environment-based configuration
├── frontend/
│   └── web/                  # Next.js + TypeScript application
├── infrastructure/           # Docker Compose, Postgres, Kafka, Redis configs
├── docs/
│   ├── architecture/         # System architecture and ADRs
│   ├── data-sources/         # Licensing, rate limits, and provider analysis
│   └── PHASE_STATUS.md       # Multi-phase execution and milestone tracking
└── F1_Race_Intelligence_Phase_Plan.md  # Canonical 17-phase master plan
```

---

## Current Roadmap & Development Status

The project is governed by the 17-phase implementation plan outlined in [`F1_Race_Intelligence_Phase_Plan.md`](F1_Race_Intelligence_Phase_Plan.md).

* **Milestone R1 — Historical Explorer:**
  * **Phase 0:** Product and technical foundation — **READY FOR REVIEW**
  * **Phase 1:** Go backend foundation — `NOT STARTED`
  * **Phase 2:** Historical data ingestion — `NOT STARTED`
  * **Phase 3:** Historical Explorer APIs — `NOT STARTED`
  * **Phase 4:** Frontend foundation and historical dashboard — `NOT STARTED`
* Track real-time progress across all phases in [`docs/PHASE_STATUS.md`](docs/PHASE_STATUS.md).

---

## Licensing & Data Attribution

All external data utilized by this project is strictly for non-commercial educational and research purposes:
* Historical data courtesy of **Jolpica-F1** (Ergast successor) under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
* Telemetry, weather, and session data courtesy of **OpenF1** under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
