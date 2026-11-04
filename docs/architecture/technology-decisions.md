# Architecture Technology Decisions & Trade-Offs

## ADR-001: Backend Language & Architecture Model
* **Decision:** Go (1.26+) structured as a Modular Monolith with distinct `cmd/` entry points sharing cohesive `internal/` packages.
* **Context:** High-throughput streaming (telemetry, replay clock, WebSockets) requires low memory footprint, predictable concurrency (goroutines/channels), and straightforward deployment without complex runtime baggage.
* **Alternatives Evaluated:**
  * *Python (FastAPI):* Excellent for ML/data science, but significantly slower for continuous telemetry ingestion and high-concurrency WebSocket broadcasting.
  * *Microservices from Day 1:* Unjustified operational overhead, deployment friction, and distributed transaction complexity for a local/self-contained stack.
* **Outcome:** Clean package separation (`internal/domain`, `internal/application`, `internal/infrastructure`, `internal/interfaces`). Handlers remain thin transport boundaries.

---

## ADR-002: Relational Database & Persistence
* **Decision:** PostgreSQL 16 using `pgx/v5` driver and SQL migrations (`golang-migrate` or standalone SQL files).
* **Context:** F1 historical records (circuits, drivers, constructors, races, results, pit stops) are inherently relational and demand strong integrity, strict foreign key constraints, and transactional consistency.
* **Alternatives Evaluated:**
  * *MongoDB / Document DB:* Weak relational guarantees, high risk of inconsistent historical references across drivers, constructors, and results.
  * *ORM (GORM):* Adds hidden query generation overhead and hides SQL query optimization on high-volume lap and telemetry queries.
* **Outcome:** Native SQL with explicit schema migrations, strict composite unique constraints for idempotency, and indexes mapped directly to real query plans.

---

## ADR-003: Event Streaming & Message Broker
* **Decision:** Apache Kafka (Docker Compose, KRaft mode or standard broker).
* **Context:** Decouples raw ingestion rates from database writes and provides durable log replay essential for the deterministic historical race replay engine.
* **Alternatives Evaluated:**
  * *Redis Pub/Sub:* In-memory only; lacks durable offset retention and cannot support reproducible seek/rewind replays from disk.
  * *RabbitMQ:* Capable message broker, but Kafka's partitioned log architecture aligns directly with session/race chronological streams.
* **Outcome:** Kafka topics partitioned by `session_id`. Consumer groups implement strict idempotency and at-least-once delivery handling.

---

## ADR-004: Live State Projections & Fast Retrieval
* **Decision:** Redis 7.
* **Context:** Real-time timing towers, live leaderboard positions, and replay clock sync require sub-millisecond retrieval without thrashing PostgreSQL.
* **Alternatives Evaluated:**
  * *Postgres in-memory tables:* Heavy locking and connection pooling pressure during multi-Hz replay ticks.
* **Outcome:** Redis acts as an ephemeral state cache with clear TTLs and deterministic rebuild-from-source capabilities. PostgreSQL remains the sole durable source of truth.

---

## ADR-005: Frontend Framework & Visualization
* **Decision:** Next.js (TypeScript) + Tailwind CSS + Apache ECharts + Custom SVG.
* **Context:** Single-page dashboard requires interactive charting for telemetry traces, responsive layouts, and granular SVG DOM control for track coordinates and driver markers.
* **Alternatives Evaluated:**
  * *Plain React Vite SPA:* Lacks native SSR options and built-in routing conventions.
  * *Plotly / Chart.js:* ECharts offers superior performance for streaming multi-thousand point telemetry series with canvas acceleration.
* **Outcome:** Clean component separation: UI/Dashboard in Next.js, charts isolated in dedicated lightweight canvas/SVG wrapper components.

---

## ADR-006: Authentication & Security Model
* **Decision:** Zero Authentication (No Auth, No Users, No JWTs, No Sessions).
* **Context:** The application is a local-first, public exploration intelligence platform. Authentication adds unnecessary maintenance burden, friction for evaluators, and security attack surface without business value.
* **Alternatives Evaluated:**
  * *JWT / OAuth / Supabase Auth:* Adds unnecessary operational complexity, session stores, and sign-up gates to open historical data.
* **Outcome:** No user entities, auth middleware, or sensitive credential handling. Complete focus on data accuracy and performance.

