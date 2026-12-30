# F1 Race Intelligence --- Phase-by-Phase Development Plan

**Backend:** Go \| **Frontend:** Next.js + TypeScript \| **Database:**
PostgreSQL\
**Data:** Free/open sources only \| **Authentication:** None \|
**Apps:** Separate backend and frontend

## Product vision

Build a Formula 1 intelligence platform covering historical seasons,
circuits, telemetry, tyre and pit-stop strategy, deterministic
historical race replay, optional live data, analytics and predictions.

### Non-negotiable principles

-   Historical replay must use recorded source data, never
    random/generated race positions.
-   Clearly distinguish `RECORDED`, `DERIVED`, `ESTIMATED`, `PREDICTED`,
    `SIMULATED` and `UNAVAILABLE` data.
-   Never fabricate missing telemetry, circuit geometry, results or live
    data.
-   Live data is optional; the core project must work without paid APIs.
-   Use free/open-source tools and local deployment. No paid cloud,
    subscriptions or credit cards.
-   No login, registration, users, JWT, RBAC or authentication.
-   Keep frontend and backend as separate applications.
-   Start with a modular Go backend; do not create microservices without
    a demonstrated need.

## Product modules

1.  **Overview:** season summary, calendar, standings, recent winners,
    next race and data freshness.
2.  **Historical Explorer:** seasons (1950 onward subject to coverage),
    races, results, qualifying, drivers, constructors, circuits and
    career statistics.
3.  **Circuit Intelligence:** interactive SVG layouts, sectors, corners,
    pit lane, DRS where known, layout history and lap comparisons.
4.  **Live Race Control:** timing tower, gaps, laps, sectors, positions,
    tyre, flags, SC/VSC, race control and weather where available.
5.  **Telemetry:** speed, throttle, brake, gear, RPM and DRS where
    available; driver/lap comparisons and sector analysis.
6.  **Tyre & Pit Strategy:** compounds, stints, degradation estimates,
    pit history, undercut/overcut and estimated pit windows.
7.  **Replay & Simulator:** play/pause/seek/speed controls, synchronized
    timing and track positions, events and hypothetical strategy
    scenarios.
8.  **Analytics & Predictions:** pace, consistency, DNF, pit impact,
    championship calculations, scenarios and transparent projections.

## Data-source strategy

Candidate providers: - **Jolpica-F1:** historical seasons, circuits,
drivers, constructors, race results, qualifying, laps, pit stops and
standings. Coverage varies. - **OpenF1:** modern session, driver, lap,
position, interval, telemetry, pit-stop, weather and race-control data.
Verify current terms, rate limits and free-access rules before
integration. Do not make paid real-time access a dependency. - Other
public datasets may be evaluated for geometry or supplemental metadata
only after checking license, attribution, coverage and update policy.

Use provider adapters. Keep provider-specific payloads out of domain
logic. Store source identifiers, retrieval timestamps and provenance.
Show coverage indicators. Rich telemetry is expected to be limited to
more recent seasons; do not imply complete 1950-present telemetry.

## Proposed stack

-   **Backend:** Go, Gin (or equivalent router), pgx, PostgreSQL, SQL
    migrations, Redis, Kafka, WebSockets, structured logging and
    OpenAPI.
-   **Frontend:** Next.js, TypeScript, React, Tailwind CSS, Apache
    ECharts, SVG/D3.js for circuit rendering.
-   **Infrastructure:** Docker Compose, Nginx reverse proxy, Prometheus
    and Grafana.
-   **Tooling:** free/open-source local tooling; no paid cloud
    dependency.

## Suggested repository structure

``` text
f1-race-intelligence/
├── backend/
│   ├── cmd/{api,ingestion-worker,replay-worker,websocket-server}/
│   ├── internal/{domain,application,infrastructure,interfaces,platform}/
│   ├── migrations/
│   ├── configs/
│   ├── tests/
│   ├── Dockerfile
│   └── go.mod
├── frontend/
│   └── web/
├── infrastructure/{nginx,postgres,kafka,redis,observability}/
├── docs/{architecture,api,database,data-sources,event-contracts,benchmarks,failure-drills}/
├── docker-compose.yml
├── .env.example
└── README.md
```

# Development phases

## Phase 0 --- Product and technical foundation

**Goal:** Establish an implementation-ready baseline.

Tasks: - Inspect repository, operating environment and existing code
before changes. - Confirm scope, exclusions, free-data policy and
no-auth requirement. - Document architecture, major data flows and
repository structure. - Evaluate data-provider coverage, licenses,
terms, rate limits and access restrictions. - Define domain vocabulary,
data provenance and coverage model. - Record technology decisions,
alternatives and coding/testing conventions. - Create phase tracking.

Deliverables: - `docs/PHASE_STATUS.md` -
`docs/architecture/overview.md` -
`docs/architecture/technology-decisions.md` -
`docs/data-sources/overview.md` - Root README baseline.

Acceptance: - Scope and exclusions are explicit. - Live access is
optional and no paid service is required for the core. - Data
limitations and unresolved licensing questions are documented. -
Architecture and phase status are reviewable.

**Stop here. Do not begin Phase 1 until Phase 0 is reviewed and
accepted.**

## Phase 1 --- Go backend foundation

**Goal:** Create a maintainable, testable Go API foundation.

Tasks: - Initialize Go module and API entry point. - Add validated
configuration, routing, middleware, request IDs and structured logs. -
Add health/readiness endpoints, centralized errors and response
conventions. - Configure PostgreSQL connection pooling and migrations. -
Add context-aware timeouts, graceful shutdown and test conventions. -
Add Dockerfile and local run instructions.

Deliverables: running API, config example, database/migration setup and
tests.

Acceptance: clean startup, clear configuration/database errors, graceful
shutdown, migrations work on a clean DB, tests run, handlers contain no
business logic.

## Phase 2 --- Historical data ingestion

**Goal:** Import normalized historical F1 data.

Tasks: - Define provider interfaces and normalized models. - Implement
Jolpica-F1 adapter. - Ingest seasons, circuits, drivers, constructors,
calendars, results, qualifying and standings. - Add laps and pit stops
where available. - Preserve source IDs and provenance. - Implement
pagination, rate limiting, retries, timeouts and idempotency. - Track
ingestion runs, errors and coverage; support incremental updates. - Add
fixtures and provider integration tests.

Deliverables: schema/migrations, provider adapter, ingestion
worker/command and coverage report.

Acceptance: safe re-runs, no duplicate logical records, observable
failures, retained provenance and honest coverage reporting.

## Phase 3 --- Historical Explorer APIs

**Goal:** Expose historical data through stable REST APIs.

Tasks: - Seasons, races, circuits, drivers, constructors and standings
endpoints. - Race detail, results, qualifying and career statistics. -
Filtering, sorting, pagination, validation and consistent errors. - Add
indexes based on query patterns, integration tests and OpenAPI docs.

Deliverables: `/api/v1` REST API, OpenAPI specification and examples.

Acceptance: APIs return normalized data, handle missing coverage
accurately, paginate consistently and have documented contracts.

## Phase 4 --- Frontend foundation and historical dashboard

**Goal:** Deliver the first end-to-end product release.

Tasks: - Initialize Next.js/TypeScript app in `frontend/web`. - Add
navigation, responsive layout, theme and typed API client. - Add
loading, empty, error and stale-data states. - Build overview dashboard,
season selector, calendar, race detail, standings,
driver/constructor/circuit profiles. - Add historical charts where data
supports them.

Deliverables: working frontend and historical explorer.

Acceptance: navigate from season to race, driver, constructor and
circuit; handle incomplete data; no authentication; frontend/backend run
independently.

**Milestone R1 --- Historical Explorer: Phases 0--4.**

## Phase 5 --- Circuit Intelligence

**Goal:** Make circuits interactive and connect geometry to session
data.

Tasks: - Verify geometry sources and licenses. - Define normalized,
versioned circuit-layout model. - Build interactive SVG renderer with
zoom, pan, hover and selection. - Add start/finish, corners, sectors,
pit lane and DRS only when supported. - Link circuit maps to
races/sessions and overlay driver/lap data where possible. - Display
geometry provenance and completeness.

Acceptance: no invented geometry; layout versions are distinct;
interactions work on desktop/mobile; unsupported elements are omitted or
labelled.

## Phase 6 --- Lap and telemetry analytics

**Goal:** Compare laps and driver telemetry accurately.

Tasks: - Ingest modern lap and telemetry data where permitted. - Define
channels, units, timestamps and session/driver/lap relationships. -
Implement bounded telemetry queries and lap/sector comparisons. - Align
laps by distance or time with documented methodology. - Build speed,
throttle, brake, gear, RPM and DRS charts when present. - Calculate
tested derived metrics; handle missing samples and incomplete laps.

Acceptance: correct session/lap linkage, documented units and sampling
limitations, no fabricated values, reproducible calculations and bounded
queries.

## Phase 7 --- Tyre and pit-stop intelligence

**Goal:** Analyze stints and strategy from available recorded data.

Tasks: - Normalize compounds, stints, pit stops and stop duration. -
Build stint timelines and lap-time trends. - Estimate degradation only
with sufficient data. - Add strategy comparisons and undercut/overcut
analysis with explicit assumptions. - Separate recorded events from
inferred interpretations.

Acceptance: recorded/estimated values are distinct; unknown values
remain unknown; assumptions are visible; calculations are tested.

**Milestone R2 --- Track Intelligence: Phases 5--7.**

## Phase 8 --- Kafka event infrastructure

**Goal:** Introduce event streaming for ingestion and replay.

Tasks: - Add Kafka to local Compose. - Define versioned event envelope
and schemas. - Create topics for session, telemetry, positions, laps,
pit stops, race control and replay. - Choose partition keys and document
ordering boundaries. - Implement Go producers/consumers, event IDs,
retries and dead-letter handling. - Make consumers idempotent; add lag
and throughput metrics.

Suggested topics: - `f1.session.events` - `f1.telemetry.raw` -
`f1.driver.positions` - `f1.lap.events` - `f1.pitstop.events` -
`f1.racecontrol.events` - `f1.replay.events`

Acceptance: versioned contracts, duplicate-safe consumers, explicit
delivery guarantees, observable/recoverable failures. Do not claim
exactly-once without proof.

## Phase 9 --- Historical race replay engine

**Goal:** Reconstruct and replay recorded races deterministically.

Tasks: - Define replay sessions, event timeline and state model. -
Prepare normalized replay data with timestamp ordering. - Implement
replay clock, play/pause/resume/seek/reset and speed controls (0.5x, 1x,
2x, 5x, 10x). - Reconstruct state at arbitrary replay positions. -
Synchronize positions, timing, laps, pit stops and race-control events
where available. - Publish replay events through Kafka. - Add
deterministic seek/state tests.

Acceptance: replay comes from recorded data; same timestamp yields same
state; speed does not change source timestamps; missing streams are
unavailable, not fabricated; historical records are immutable.

## Phase 10 --- Redis and live race state

**Goal:** Maintain fast current state for replay or optional live
sessions.

Tasks: - Add Redis and define session/driver state projections. -
Consume events and update current state. - Define TTL, snapshot, restore
and invalidation rules. - Support multiple isolated sessions. - Add
cache metrics and Redis failure behavior.

Acceptance: state can be rebuilt from events/snapshot; session keys are
isolated; stale state is detectable; Redis is not the source of truth.

**Milestone R3 --- Streaming Foundation: Phases 8--10.**

## Phase 11 --- WebSocket and live race dashboard

**Goal:** Stream replay updates to the browser for a live-style race
experience.

Tasks: - Define versioned WebSocket contracts, subscriptions, heartbeat
and connection lifecycle. - Implement reconnect/resubscribe. - Stream
replay state and events to frontend. - Build timing tower, session
status, SVG driver markers, sectors, pit stops and race-control
panels. - Add stale-data indicators, throttling and backpressure. - Add
replay-to-browser end-to-end tests.

Acceptance: dashboard works without a paid live API; reconnect restores
synchronization; stale data is clear; high-frequency updates do not
cause uncontrolled rendering.

## Phase 12 --- Optional live provider integration

**Goal:** Integrate a free live source only if terms and access allow.

Tasks: - Re-verify provider terms, live access, rate limits and coverage
at implementation time. - Build isolated provider adapter and health
checks. - Normalize live events into existing event contracts. - Handle
delayed, missing, duplicate and out-of-order events. - Expose source and
last-update time. - Preserve replay mode during provider outages.

Acceptance: no paid subscription/credit card for default build; if no
suitable free source exists, defer this phase; live and replay are
visibly distinct; provider outages do not break historical features.

**Milestone R4 --- Live Experience: Phases 11--12.**

## Phase 13 --- Advanced race strategy simulator

**Goal:** Explore hypothetical strategy choices without altering
recorded results.

Tasks: - Define scenario inputs: pit lap, compound, stint plan and
safety-car assumptions. - Build a model using documented assumptions and
suitable historical data. - Model pit-lane loss and tyre performance
with uncertainty. - Compare recorded baseline with hypothetical
alternatives. - Add scenario reset/comparison and sensitivity analysis.

Acceptance: outputs are labelled simulated/estimated, reproducible,
assumptions visible, uncertainty communicated and historical records
unchanged.

## Phase 14 --- Championship analytics and predictions

**Goal:** Add season-level analysis and transparent championship
scenarios.

Tasks: - Implement season-specific points rules. - Calculate
driver/constructor points and championship progression. - Add
remaining-race permutations and title-clinch scenarios. - Add pace,
consistency and trend metrics. - Add probabilistic projections only with
adequate data and documented methodology. - Validate historical
calculations against known standings.

Acceptance: correct applicable points rules; actual standings separate
from projections; assumptions, sample size and uncertainty visible.

**Milestone R5 --- Race Intelligence: Phases 13--14.**

## Phase 15 --- Observability, performance and reliability

**Goal:** Make the system measurable and resilient.

Tasks: - Add Prometheus metrics for API, ingestion, Kafka, Redis and
WebSockets. - Build Grafana dashboards and structured correlated logs. -
Benchmark telemetry ingestion and replay with reproducible workloads. -
Profile slow queries and Go hot paths; tune indexes based on query
plans. - Test provider outages, Kafka restarts, Redis loss and WebSocket
disconnects. - Document backup/restore, resource limits and operational
runbooks.

Acceptance: important services expose health/metrics; benchmarks state
environment/workload; failure behavior is tested; no invented results;
recovery is repeatable.

## Phase 16 --- Documentation and portfolio release

**Goal:** Make the project reproducible and portfolio-ready.

Tasks: - Complete README, architecture and data-flow diagrams. -
Document setup, environment variables, migrations and ingestion
commands. - Document REST, WebSocket and Kafka contracts. - Provide
sample data or a documented import path. - Document limitations,
coverage and data attribution. - Add CI, tests and demo walkthroughs. -
Check repository for secrets and unnecessary dependencies.

Acceptance: new developer can run locally from documentation; default
demo needs no paid credentials or auth; core flows work from clean
setup; provenance/limitations are clear; CI results are genuine.

**Milestone R6 --- Portfolio Release: Phases 15--16.**

## Phase 17 --- Quick UI/UX bug fixes and brand cleanup

**Goal:** Resolve visual, sorting, and template-leftover issues found during live frontend verification.

Tasks: - Fix `/standings` driver sorting by points descending (`analytics/service.go`). - Replace template branding (`"Thunder AI Logo"`, `/layout-14`, `@reui`, `" Dashboard"`) with F1 Race Intelligence branding. - Remove internal `(P6)`--`(P15)` and `Phase X` tags from sidebar and page headers. - Fix `StintTimeline` horizontal overflow at 1280px, light-mode `HARD` compound contrast, and `"1 Stop"` pluralization. - Update `/docs/api` breadcrumbs to display `"API Documentation"`.

Acceptance: `/standings` orders all drivers by descending points; zero template leftovers or internal phase tags remain; `/strategy` has no horizontal scrollbar at 1280px; Next.js production build passes.

## Phase 18 --- Pit-Wall Dark Mode and F1 constructor livery colors

**Goal:** Deliver an authentic F1 pit-wall visual theme while preserving light mode clarity.

Tasks: - Add a Pit-Wall Dark Mode toggle in the header persisted in `localStorage`. - Tune dark-mode contrast for `/live`, `/replay`, `/telemetry`, and `/strategy`. - Define an official constructor livery color map (Ferrari, McLaren, Red Bull, Mercedes, Aston Martin, etc.) and apply it consistently to driver badges, timing tower rows, and chart traces.

Acceptance: theme preference persists across navigation; constructor colors render consistently across light and dark modes with accessible contrast.

**Milestone R7 --- UI/UX Polish & Pit-Wall Identity: Phases 17--18.**

## Phase 19 --- Live animated track map and telemetry hover sync

**Goal:** Connect circuit SVG geometry directly to live timing, race replay, and telemetry comparison charts.

Tasks: - Animate active cars moving along the Monza/Silverstone SVG track path on `/live` and `/replay` with team-colored dots, pit-lane indicators, and DRS zone highlights. - Render the circuit SVG alongside the Speed, Throttle, Brake, Gear, RPM, and Delta charts on `/telemetry` with a synchronized vertical hover cursor highlighting the corresponding corner/sector on track.

Acceptance: WebSocket/replay updates animate car markers smoothly; hovering any telemetry sample highlights the matching track position.

## Phase 20 --- Undercut / overcut gap visualizer

**Goal:** Turn Strategy Simulator comparisons into a visual lap-by-lap race delta story.

Tasks: - Add a Lap-by-Lap Race Time & Gap Delta chart below the `/simulator` verdict comparing Baseline vs. Hypothetical strategies. - Highlight the exact undercut/overcut crossover lap, render a shaded Safety Car window band when enabled, and show tyre cliff warning markers when stint age exceeds optimal compound life.

Acceptance: changing compound, stint laps, or Safety Car lap dynamically updates the crossover lap and chart without altering historical DB records.

**Milestone R8 --- Interactive Track & Strategy Visuals: Phases 19--20.**

## Phase 21 --- Circuits search, era filter and mini-SVG silhouettes

**Goal:** Bring `/circuits` discovery up to parity with `/seasons` and surface track geometry upfront.

Tasks: - Add instant search by circuit name, locality, or country on `/circuits`. - Add an Era filter (e.g. 1950s--2020s / Current Calendar). - Render inline mini-SVG track silhouettes on circuit cards where layout geometry exists.

Acceptance: search and era filters narrow the 78 circuits instantaneously; cards link cleanly to `/circuits/[circuitId]`.

## Phase 22 --- Interactive "Try It Out" API playground

**Goal:** Turn `/docs/api` from a static OpenAPI catalog into a live developer sandbox.

Tasks: - Add editable path and query parameter inputs on endpoint cards in `/docs/api`. - Add a **Send Request** runner executing live calls against `http://localhost:8080/api/v1` and displaying formatted JSON, HTTP status badge, and response latency (`ms`).

Acceptance: users can test live endpoints (e.g. `/seasons`, `/seasons/2024/races`, `/circuits/monza/layouts`, `/live/metrics`) directly from `/docs/api`.

**Milestone R9 --- Discovery & API Playground: Phases 21--22.**

# API surface proposal

``` text
/api/v1/seasons
/api/v1/races
/api/v1/circuits
/api/v1/drivers
/api/v1/constructors
/api/v1/standings
/api/v1/sessions
/api/v1/telemetry
/api/v1/analytics
/api/v1/replay
/api/v1/live
```

Potential WebSocket event families: `session.state`, `race.position`,
`lap.completed`, `sector.updated`, `pitstop.recorded`,
`racecontrol.message`, `replay.clock`, `replay.state`,
`connection.status`.

# Engineering standards

## Go

-   Idiomatic Go, cohesive packages and explicit dependencies.
-   Pass `context.Context` through I/O and long-running work.
-   Set explicit HTTP, database and provider timeouts.
-   Keep handlers thin and business rules outside transport code.
-   Use interfaces at meaningful boundaries, not for every type.
-   Validate config at startup; use graceful shutdown.
-   Avoid global mutable state and silently ignored errors.

## Database and events

-   All schema changes use migrations.
-   Add constraints and indexes based on domain rules and measured
    queries.
-   Use transactions at consistency boundaries.
-   Preserve source IDs and provenance.
-   Assume at-least-once event delivery unless stronger guarantees are
    proven.
-   Include event ID, schema version, source time and ingestion time.
-   Document partitioning, ordering, retry and dead-letter behavior.

## Frontend

-   Typed API contracts and explicit loading/empty/error/stale states.
-   Batch or throttle high-frequency visual updates.
-   Charts show units, labels and provenance.
-   Support desktop and mobile.

## Testing

-   Unit-test domain calculations.
-   Integration-test repositories and provider adapters.
-   Contract-test REST and event schemas.
-   Test idempotency, retries, replay determinism and seeking.
-   End-to-end test critical user journeys.
-   Never report tests as passing unless actually run.

# AI coding-agent instructions

1.  Read this plan completely and inspect the repository/environment
    first.
2.  Implement only the currently authorized phase.
3.  Do not start the next phase until the user accepts the current
    phase.
4.  Preserve working code; avoid unrelated refactoring.
5.  Verify provider capabilities, licensing and access rules before
    integration.
6.  Do not invent data, provider features, benchmarks or test results.
7.  Use free/open-source dependencies; explain exceptions before adding
    them.
8.  Do not add authentication or user-management features.
9.  Keep frontend and backend separate.
10. Add tests for domain logic and critical integration paths.
11. Update documentation and `docs/PHASE_STATUS.md`.
12. If blocked, explain evidence, impact and the smallest decision
    required.
13. After each phase, report objective, findings, plan, files changed,
    decisions, commands, actual test results, limitations, acceptance
    checklist, status (`NOT STARTED`, `IN PROGRESS`, `BLOCKED`,
    `READY FOR REVIEW`, `ACCEPTED`) and recommended next step.
14. Stop after the phase report and wait for review.

# First instruction to the coding agent

> Read `F1_Race_Intelligence_Phase_Plan.md` completely. Inspect the
> repository and local environment. Execute **Phase 0 only**. Do not
> implement Phase 1 or application features. Create/update the Phase 0
> deliverables, document verified data-source facts and unresolved
> questions, and update `docs/PHASE_STATUS.md`. Do not assume free live
> access without verifying current terms. Provide the required phase
> report and stop for review.

# Milestone summary

  ------------------------------------------------------------------------
  Milestone                                   Phases Outcome
  --------------------- ---------------------------- ---------------------
  R1 --- Historical                             0--4 Historical browsing
  Explorer                                           and dashboard

  R2 --- Track                                  5--7 Circuit, telemetry,
  Intelligence                                       tyre and pit-stop
                                                     analysis

  R3 --- Streaming                             8--10 Kafka, replay
  Foundation                                         foundation and Redis
                                                     state

  R4 --- Live                                 11--12 WebSocket dashboard
  Experience                                         and optional free
                                                     live source

  R5 --- Race                                 13--14 Strategy simulation
  Intelligence                                       and championship
                                                     analytics

  R6 --- Portfolio                            15--16 Observability,
  Release                                            reliability and
                                                     portfolio release
  ------------------------------------------------------------------------

**Overall definition of done:** historical data can be ingested and
explored; circuit and telemetry features respect source coverage;
recorded races replay deterministically; simulated/predicted values are
labelled; and the project runs locally without paid services or
authentication.
