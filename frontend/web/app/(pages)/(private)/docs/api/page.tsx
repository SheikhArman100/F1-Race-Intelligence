'use client';

import React, { useState } from 'react';
import {
  FileText,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Check,
  Search,
  ExternalLink,
} from 'lucide-react';

interface EndpointDoc {
  method: 'GET' | 'POST' | 'WS';
  path: string;
  category: string;
  description: string;
  provenance: string;
  parameters?: { name: string; type: string; required?: boolean; description: string }[];
  sampleResponse?: string;
}

const API_ENDPOINTS: EndpointDoc[] = [
  // Health & System
  {
    method: 'GET',
    path: '/livez',
    category: 'System & Health',
    description: 'Process liveness probe checking if the Go HTTP server is healthy.',
    provenance: 'SYSTEM',
    sampleResponse: JSON.stringify({ data: { status: 'UP' } }, null, 2),
  },
  {
    method: 'GET',
    path: '/readyz',
    category: 'System & Health',
    description: 'Readiness probe verifying PostgreSQL connection pool health.',
    provenance: 'SYSTEM',
    sampleResponse: JSON.stringify({ data: { status: 'READY', database: 'CONNECTED' } }, null, 2),
  },
  {
    method: 'GET',
    path: '/metrics',
    category: 'System & Health',
    description: 'Standard OpenMetrics/Prometheus scraper endpoint reporting request latencies and connection gauges.',
    provenance: 'SYSTEM',
    sampleResponse: `# HELP f1_http_requests_total Total number of HTTP requests\n# TYPE f1_http_requests_total counter\nf1_http_requests_total{method="GET",path="/api/v1/seasons",status="200"} 42`,
  },
  {
    method: 'GET',
    path: '/api/v1/info',
    category: 'System & Health',
    description: 'Application metadata, version, and active environment.',
    provenance: 'SYSTEM',
    sampleResponse: JSON.stringify({ data: { app: 'f1-race-intelligence', version: '1.0.0', environment: 'development' } }, null, 2),
  },

  // Historical Explorer
  {
    method: 'GET',
    path: '/api/v1/seasons',
    category: 'Historical Explorer',
    description: 'List all historical Formula 1 World Championship seasons (1950 to present).',
    provenance: 'RECORDED',
    parameters: [
      { name: 'limit', type: 'integer', description: 'Results limit (default: 100)' },
      { name: 'offset', type: 'integer', description: 'Results offset for pagination' },
    ],
    sampleResponse: JSON.stringify({ data: [{ year: 2024, url: 'https://en.wikipedia.org/wiki/2024_Formula_One_World_Championship' }] }, null, 2),
  },
  {
    method: 'GET',
    path: '/api/v1/circuits',
    category: 'Historical Explorer',
    description: 'List canonical Formula 1 circuits with geographical coordinates and locality.',
    provenance: 'RECORDED',
    sampleResponse: JSON.stringify({ data: [{ circuit_id: 'monza', name: 'Autodromo Nazionale di Monza', locality: 'Monza', country: 'Italy', lat: 45.6156, lng: 9.2811 }] }, null, 2),
  },
  {
    method: 'GET',
    path: '/api/v1/seasons/{season}/races',
    category: 'Historical Explorer',
    description: 'Race calendar schedule for a given championship season year.',
    provenance: 'RECORDED',
    parameters: [
      { name: 'season', type: 'integer', required: true, description: 'Season year (e.g. 2024)' },
    ],
    sampleResponse: JSON.stringify({ data: [{ race_id: '2024-16', round: 16, name: 'Italian Grand Prix', circuit_id: 'monza', race_date: '2024-09-01' }] }, null, 2),
  },
  {
    method: 'GET',
    path: '/api/v1/seasons/{season}/races/{round}/results',
    category: 'Historical Explorer',
    description: 'Official Grand Prix classification results, finishing status, points, and grid positions.',
    provenance: 'RECORDED',
    parameters: [
      { name: 'season', type: 'integer', required: true, description: 'Season year' },
      { name: 'round', type: 'integer', required: true, description: 'Round number' },
    ],
    sampleResponse: JSON.stringify({ data: [{ position: 1, driver_id: 'leclerc', points: 25, status: 'Finished', laps: 53 }] }, null, 2),
  },

  // Track Intelligence
  {
    method: 'GET',
    path: '/api/v1/circuits/{circuitId}/layouts',
    category: 'Track Intelligence',
    description: 'Detailed circuit layout geometry: corner numbers, DRS zones, micro-sectors, and SVG coordinate path.',
    provenance: 'RECORDED',
    parameters: [
      { name: 'circuitId', type: 'string', required: true, description: 'Unique circuit identifier (e.g. monza)' },
    ],
    sampleResponse: JSON.stringify({ data: { circuit_id: 'monza', track_length_meters: 5793, turns: [{ number: 1, name: 'Variante del Rettifilo' }] } }, null, 2),
  },
  {
    method: 'GET',
    path: '/api/v1/sessions/{sessionKey}/telemetry',
    category: 'Track Intelligence',
    description: 'High-frequency telemetry traces: speed (km/h), throttle (0-100), brake, gear, and RPM.',
    provenance: 'RECORDED',
    parameters: [
      { name: 'sessionKey', type: 'integer', required: true, description: 'Session key' },
      { name: 'driver_number', type: 'integer', required: true, description: 'Car number (e.g. 16)' },
      { name: 'lap_number', type: 'integer', required: true, description: 'Lap number (e.g. 12)' },
    ],
    sampleResponse: JSON.stringify({ data: [{ distance_meters: 100, speed_kmh: 335, throttle: 100, brake: 0, gear: 8 }] }, null, 2),
  },
  {
    method: 'GET',
    path: '/api/v1/sessions/{sessionKey}/strategy',
    category: 'Track Intelligence',
    description: 'Recorded tyre stint timeline, fitted compound, laps completed, and pit stop stationary duration.',
    provenance: 'RECORDED',
    parameters: [
      { name: 'sessionKey', type: 'integer', required: true, description: 'Session key' },
    ],
    sampleResponse: JSON.stringify({ data: { session_key: 9158, stints: [{ driver_number: 16, compound: 'MEDIUM', start_lap: 1, end_lap: 20 }] } }, null, 2),
  },

  // Replay Engine & Live State
  {
    method: 'GET',
    path: '/api/v1/replay/state',
    category: 'Streaming & Replay',
    description: 'Current snapshot of time-travel replay engine clock and reconstructed driver leaderboard.',
    provenance: 'RECORDED',
    sampleResponse: JSON.stringify({ data: { state: 'PLAYING', elapsed_seconds: 724, speed: 1.0, flag: 'GREEN', drivers: [{ position: 1, driver_code: 'PIA' }] } }, null, 2),
  },
  {
    method: 'POST',
    path: '/api/v1/replay/seek?seconds={seconds}',
    category: 'Streaming & Replay',
    description: 'Deterministically seek the replay clock to any elapsed race second.',
    provenance: 'RECORDED',
    parameters: [
      { name: 'seconds', type: 'integer', required: true, description: 'Elapsed target second' },
    ],
    sampleResponse: JSON.stringify({ data: { state: 'PAUSED', elapsed_seconds: 1200 } }, null, 2),
  },
  {
    method: 'GET',
    path: '/api/v1/live/sessions/{sessionKey}/state',
    category: 'Streaming & Replay',
    description: 'Redis in-memory fast session projection with TTL staleness detection.',
    provenance: 'DERIVED',
    parameters: [
      { name: 'sessionKey', type: 'integer', required: true, description: 'Session key' },
    ],
    sampleResponse: JSON.stringify({ data: { session: { state: 'PLAYING', is_stale: false }, cached: true } }, null, 2),
  },

  // Live WebSocket
  {
    method: 'WS',
    path: '/api/v1/ws/live',
    category: 'Live WebSocket Stream',
    description: 'Full-duplex WebSocket stream. Inbound: SUBSCRIBE, CONTROL, PING. Outbound: REPLAY_TICK, PONG, ERROR.',
    provenance: 'DERIVED',
    sampleResponse: JSON.stringify({ type: 'REPLAY_TICK', session_key: 9158, payload: { elapsed_seconds: 725, flag: 'GREEN', lap_number: 12 } }, null, 2),
  },
  {
    method: 'GET',
    path: '/api/v1/live/provider/status',
    category: 'Live WebSocket Stream',
    description: 'OpenF1 public free live provider reachability and network round-trip latency.',
    provenance: 'LIVE_EXTERNAL',
    sampleResponse: JSON.stringify({ data: { provider_name: 'OpenF1 (Free Open Data)', is_healthy: true, latency_ms: 1177 } }, null, 2),
  },
  {
    method: 'GET',
    path: '/api/v1/live/sessions/{sessionKey}/race-control',
    category: 'Live WebSocket Stream',
    description: 'Real-time official FIA race control messages, steward investigations, penalties, and flags.',
    provenance: 'LIVE_EXTERNAL',
    parameters: [
      { name: 'sessionKey', type: 'integer', required: true, description: 'Session key' },
    ],
    sampleResponse: JSON.stringify({ data: { source: 'OpenF1 Community Live Feed', events: [{ category: 'Flag', flag: 'GREEN', message: 'SESSION STARTED' }] } }, null, 2),
  },

  // Simulator & Analytics
  {
    method: 'POST',
    path: '/api/v1/sessions/{sessionKey}/strategy/compare',
    category: 'Strategy Simulator & Analytics',
    description: 'Simulate and compare baseline vs hypothetical pit strategy using non-linear degradation physics.',
    provenance: 'SIMULATED / ESTIMATED',
    parameters: [
      { name: 'sessionKey', type: 'integer', required: true, description: 'Session key' },
    ],
    sampleResponse: JSON.stringify({ data: { verdict: 'STRATEGY_ADVANTAGE (FASTER)', delta_seconds: -14.687, baseline: { total_pit_stops: 2 }, hypothetical: { total_pit_stops: 1 } } }, null, 2),
  },
  {
    method: 'GET',
    path: '/api/v1/analytics/seasons/{year}/standings',
    category: 'Strategy Simulator & Analytics',
    description: 'World Drivers & Constructors championship standings and mathematical title clinching permutations.',
    provenance: 'ESTIMATED / PROJECTED',
    parameters: [
      { name: 'year', type: 'integer', required: true, description: 'Season year' },
    ],
    sampleResponse: JSON.stringify({ data: { season_year: 2024, title_clinch_scenario: { leader_driver_code: 'VER', earliest_clinch_round: 20, is_clenched: false } } }, null, 2),
  },
];

export default function ApiDocumentationPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const categories = ['ALL', 'System & Health', 'Historical Explorer', 'Track Intelligence', 'Streaming & Replay', 'Live WebSocket Stream', 'Strategy Simulator & Analytics'];

  const filteredEndpoints = API_ENDPOINTS.filter((ep) => {
    const matchesCat = selectedCategory === 'ALL' || ep.category === selectedCategory;
    const matchesSearch =
      ep.path.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ep.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleCopy = (path: string) => {
    navigator.clipboard.writeText(`http://localhost:8080${path}`);
    setCopiedPath(path);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  const getMethodBadge = (method: string) => {
    switch (method) {
      case 'GET':
        return <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-800">GET</span>;
      case 'POST':
        return <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800">POST</span>;
      case 'WS':
        return <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/60 dark:text-purple-400 dark:border-purple-800">WS</span>;
      default:
        return <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-muted text-foreground">{method}</span>;
    }
  };

  const getProvenanceBadge = (prov: string) => {
    return (
      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-muted text-muted-foreground border border-border">
        {prov}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <FileText className="w-6 h-6 text-red-600" />
              API Documentation & Endpoint Catalog
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              OpenAPI 3.0.3
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Complete interactive reference for all REST endpoints, WebSocket streams, and Prometheus metric exporters.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="http://localhost:8080/metrics"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-card hover:bg-muted border border-border text-foreground text-xs font-semibold transition shadow-xs"
          >
            <span>Prometheus /metrics</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href="http://localhost:8080/livez"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition"
          >
            <span>Health /livez</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Global API Design Principles Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
            Authentication
          </span>
          <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> None Required (Public)
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Local-first development architecture. No API keys, JWT tokens, or credit cards required.
          </p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
            Base Server URL
          </span>
          <div className="text-sm font-bold font-mono text-foreground">
            http://localhost:8080
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Exposed locally via containerized Go Gin router with CORS enabled for Next.js frontend.
          </p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
            Envelope Framing
          </span>
          <div className="text-sm font-bold font-mono text-purple-600 dark:text-purple-400">
            {`{"data": ...}`} / {`{"error": ...}`}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Predictable response envelopes with strict HTTP status code semantics and request tracing IDs.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-muted hover:bg-muted/80 text-muted-foreground border border-border'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search path or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-muted/40 border border-border rounded-lg pl-9 pr-3 py-1.5 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-red-600"
          />
        </div>
      </div>

      {/* Endpoint Cards Listing */}
      <div className="space-y-4">
        {filteredEndpoints.map((ep, idx) => (
          <div
            key={idx}
            className="p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs space-y-3"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                {getMethodBadge(ep.method)}
                <span className="font-mono text-sm font-bold text-foreground">
                  {ep.path}
                </span>
                {getProvenanceBadge(ep.provenance)}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium px-2 py-0.5 rounded bg-muted">
                  {ep.category}
                </span>
                <button
                  onClick={() => handleCopy(ep.path)}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-muted border border-border transition cursor-pointer"
                  title="Copy full URL"
                >
                  {copiedPath === ep.path ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPath === ep.path ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              {ep.description}
            </p>

            {/* Parameters if present */}
            {ep.parameters && ep.parameters.length > 0 && (
              <div className="pt-2 border-t border-border/60">
                <span className="text-[11px] font-bold uppercase text-muted-foreground block mb-1.5">
                  Parameters
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {ep.parameters.map((param, pIdx) => (
                    <div key={pIdx} className="text-xs font-mono p-2 rounded bg-muted/30 border border-border flex items-center justify-between">
                      <div>
                        <span className="font-bold text-foreground">{param.name}</span>{' '}
                        <span className="text-muted-foreground text-[10px]">({param.type})</span>
                        {param.required && <span className="text-red-600 text-[10px] ml-1 font-bold">req</span>}
                      </div>
                      <span className="text-[11px] text-muted-foreground font-sans">{param.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sample Response */}
            {ep.sampleResponse && (
              <div className="pt-2 border-t border-border/60">
                <span className="text-[11px] font-bold uppercase text-muted-foreground block mb-1">
                  Sample Wire Response
                </span>
                <pre className="p-3 rounded-lg bg-muted/30 border border-border font-mono text-xs text-muted-foreground overflow-x-auto max-h-40">
                  {ep.sampleResponse}
                </pre>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

