# Data Source Strategy, Terms & Licensing Analysis

This document outlines the evaluated external data providers, licensing terms, rate limits, coverage boundaries, and ingestion policies for the **F1 Race Intelligence** project.

---

## 1. Primary Data Providers

### 1.1 Jolpica-F1 (Successor to Ergast API)
* **Website / Repo:** `https://github.com/jolpica/jolpica-f1` / `https://api.jolpi.ca/ergast/f1/`
* **Data Domain:** Comprehensive historical F1 data from **1950 to present**.
  * Seasons, Circuits, Drivers, Constructors
  * Race Schedules, Results, Sprint Results
  * Qualifying, Lap Times (historical coverage varies), Pit Stops, Championship Standings
* **License & Terms:**
  * **License:** Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (**CC BY-NC-SA 4.0**).
  * **Commercial Use:** Restricted. Personal, academic, and non-commercial development only.
* **Rate Limits & Fair Use:**
  * **Burst Limit:** ~4 requests per second.
  * **Sustained Limit:** ~500 requests per hour without dedicated sponsorship token.
  * **Pagination:** Default 30 records, max 100 per request (`limit` / `offset`).
* **Ingestion Policy:**
  * Mandatory Custom User-Agent header (e.g., `F1-Race-Intelligence/1.0`).
  * Token-bucket rate limiter implemented in Go client (max 3 req/sec with exponential backoff on HTTP 429).
  * Ingested records permanently cached in PostgreSQL; historical seasons prior to current year are immutable and should never be continuously re-fetched.

---

### 1.2 OpenF1 API
* **Website / Docs:** `https://openf1.org`
* **Data Domain:** Modern granular telemetry, car data, and live/recorded sessions from **2023 to present**.
  * High-frequency car telemetry (speed, RPM, throttle, brake, gear, DRS)
  * Live intervals, gaps, driver track positions (x, y coordinates)
  * Race control messages, track status, weather metrics (air/track temp, rain, humidity, wind)
* **License & Terms:**
  * **License:** Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (**CC BY-NC-SA 4.0**).
  * **Cost:** Free Community Tier requires no authentication or API keys.
* **Rate Limits & Fair Use:**
  * **Community Tier Rate Limit:**
    * 3 requests per second.
    * 30 requests per minute.
  * **Live Stream Policy:** Free tier may experience restricted real-time streaming during peak live Grand Prix sessions to protect community servers. Historical session queries are unhindered.
* **Ingestion Policy:**
  * Client adapter strictly adheres to 30 req/min budget using bounded query windows.
  * Live feed is optional and non-critical; if throttled or unavailable, the application gracefully operates in Replay Mode using recorded session data.

---

### 1.3 Open Circuit Geometry Sources
* **Data Domain:** Vector track outlines, corner coordinates, DRS zones, sector split markers, pit lane entry/exit paths.
* **Candidate Sources:** Public domain SVG layouts, OpenStreetMap Overpass F1 geometries, and community-verified track datasets.
* **Verification Rules:**
  * No geometry is accepted without explicit license and source provenance recorded in database metadata.
  * Unsupported track features (e.g., missing DRS zones on older historic layouts) are marked as `UNAVAILABLE` rather than estimated or guessed.

---

## 2. Coverage Matrix & Data Availability Boundaries

| Era | Seasons | Data Depth Available | Telemetry & Car Data | Strategy & Pit Stops |
|---|---|---|---|---|
| **Early Era** | 1950–1995 | Final race results, podiums, drivers, constructors, circuits. | `UNAVAILABLE` | Minimal (basic stop counts in select seasons). |
| **Ergast Era** | 1996–2022 | Detailed lap times, qualifying splits, pit stop times, full race classification. | `UNAVAILABLE` (Except select public samples) | `RECORDED` (Pit stop durations and lap numbers). |
| **Modern Era** | 2023–Present | Full race laps, sector times, weather, speed traps, and granular car telemetry. | `RECORDED` (Speed, Throttle, Brake, Gear, RPM, DRS via OpenF1). | `RECORDED` (Stint lengths, compound selections, pit loss deltas). |

---

## 3. Provenance & Attribution Requirements
* All responses serving external data must preserve provider attribution (`Jolpica-F1 (CC BY-NC-SA 4.0)` or `OpenF1 (CC BY-NC-SA 4.0)`).
* Ingestion database tables store `provider_name`, `provider_entity_id`, and `retrieved_at` timestamps for every ingested record.
* UI footer and data inspection drawers must display clear attribution links in compliance with CC BY-NC-SA 4.0.

