# F1 Race Intelligence REST API Documentation

Base URL: `http://localhost:8080` (Local)  
Version: `v1.0.0`  
Interactive OpenAPI Contract: [`openapi.yaml`](./openapi.yaml)

---

## 1. Architectural Conventions

* **No Authentication:** All endpoints are open and public. No API tokens, passwords, or headers required.
* **Request Tracing:** Every request accepts or generates a unique `X-Request-ID` UUID returned in response headers and inside error payloads.
* **Uniform Envelopes:**
  * **Success:** `{"data": <payload>, "pagination": <optional>}`
  * **Error:** `{"error": {"code": "<CODE>", "message": "<reason>", "request_id": "<uuid>"}}`
* **Data Provenance:** Results include a `classification` field (`RECORDED`, `DERIVED`, `ESTIMATED`, `PREDICTED`, `SIMULATED`, `UNAVAILABLE`).

---

## 2. System & Health Probes

### Liveness Probe
Checks if the Go process is running.
* **`GET /livez`**
* **Response (200 OK):**
```json
{
  "data": {
    "status": "UP",
    "timestamp": "2026-11-04T10:30:00Z"
  }
}
```

### Readiness Probe
Pings the PostgreSQL connection pool.
* **`GET /readyz`**
* **Response (200 OK):**
```json
{
  "data": {
    "database": "CONNECTED",
    "status": "READY",
    "timestamp": "2026-11-04T10:30:00Z"
  }
}
```
* **Response (503 Service Unavailable):**
```json
{
  "error": {
    "code": "DATABASE_UNAVAILABLE",
    "message": "database connection pool unhealthy",
    "request_id": "c89bfbce-0523-4d93-a5fa-3f44b0d7e7d6"
  }
}
```

---

## 3. Historical Explorer Endpoints (`/api/v1`)

### 3.1 Seasons

#### List Seasons
Retrieve all championship seasons from 1950 to present.
* **`GET /api/v1/seasons?limit=50&offset=0`**
* **Query Parameters:**
  * `limit` *(int, default 50, max 100)*: Items per page.
  * `offset` *(int, default 0)*: Starting index.
* **Response (200 OK):**
```json
{
  "data": [
    {
      "year": 1950,
      "url": "https://en.wikipedia.org/wiki/1950_Formula_One_season"
    },
    {
      "year": 2024,
      "url": "https://en.wikipedia.org/wiki/2024_Formula_One_season"
    }
  ],
  "pagination": {
    "total": 77,
    "limit": 50,
    "offset": 0
  }
}
```

---

### 3.2 Circuits

#### List Circuits
* **`GET /api/v1/circuits?limit=50&offset=0`**
* **Response (200 OK):**
```json
{
  "data": [
    {
      "circuit_id": "monza",
      "name": "Autodromo Nazionale di Monza",
      "locality": "Monza",
      "country": "Italy",
      "lat": 45.6156,
      "lng": 9.28111,
      "url": "https://en.wikipedia.org/wiki/Autodromo_Nazionale_Monza"
    }
  ],
  "pagination": {
    "total": 78,
    "limit": 50,
    "offset": 0
  }
}
```

#### Get Circuit Details
* **`GET /api/v1/circuits/{circuitId}`**
* **Response (200 OK):**
```json
{
  "data": {
    "circuit_id": "silverstone",
    "name": "Silverstone Circuit",
    "locality": "Silverstone",
    "country": "UK",
    "lat": 52.0786,
    "lng": -1.01694,
    "url": "https://en.wikipedia.org/wiki/Silverstone_Circuit"
  }
}
```

---

### 3.3 Races & Schedules

#### Get Season Calendar
* **`GET /api/v1/seasons/{season}/races`**
* **Example:** `GET /api/v1/seasons/2024/races`
* **Response (200 OK):**
```json
{
  "data": [
    {
      "race_id": "2024-1",
      "season_year": 2024,
      "round": 1,
      "name": "Bahrain Grand Prix",
      "circuit_id": "bahrain",
      "race_date": "2024-03-02",
      "race_time": "15:00:00",
      "url": "https://en.wikipedia.org/wiki/2024_Bahrain_Grand_Prix"
    }
  ]
}
```

---

### 3.4 Race Results

#### Get Race Classification
* **`GET /api/v1/seasons/{season}/races/{round}/results`**
* **Example:** `GET /api/v1/seasons/2024/races/1/results`
* **Response (200 OK):**
```json
{
  "data": [
    {
      "position": 1,
      "position_text": "1",
      "points": 26.0,
      "driver_id": "max_verstappen",
      "constructor_id": "red_bull",
      "grid": 1,
      "laps": 57,
      "status": "Finished",
      "time_millis": 5506745,
      "time_text": "1:31:44.745",
      "fastest_lap": 39,
      "fastest_lap_time": "1:32.608",
      "classification": "RECORDED"
    }
  ]
}
```

