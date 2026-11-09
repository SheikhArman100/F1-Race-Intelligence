'use client';

import React, { useState, useEffect } from 'react';
import {
  Radio,
  ShieldCheck,
  RefreshCw,
  Activity,
  CheckCircle2,
  XCircle,
  Zap,
} from 'lucide-react';
import { f1Api } from '@/lib/f1-client';
import { ProviderStatus, LiveRaceControlMessage } from '@/types/f1';

const DEFAULT_SESSION_KEY = 9590; // 2024 Italian GP (Monza)

export default function LiveProviderPage() {
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);
  const [raceControlEvents, setRaceControlEvents] = useState<LiveRaceControlMessage[]>([]);
  const [sessionKey, setSessionKey] = useState<number>(DEFAULT_SESSION_KEY);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [, setError] = useState<string | null>(null);

  const fetchProviderData = async () => {
    try {
      setRefreshing(true);
      setError(null);

      // Fetch provider health and terms
      const statusRes = await f1Api.getLiveProviderStatus();
      setProviderStatus(statusRes);

      // Fetch live race control events
      const rcRes = await f1Api.getLiveRaceControl(sessionKey);
      if (rcRes && rcRes.events) {
        setRaceControlEvents(rcRes.events);
      }
    } catch (err: any) {
      console.error('Error fetching live provider feed:', err);
      setError(err?.message || 'Failed to connect to OpenF1 provider adapter');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchProviderData();
  }, [sessionKey]);

  const getFlagBadge = (flag: string | null | undefined) => {
    if (!flag) return null;
    switch (flag.toUpperCase()) {
      case 'GREEN':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800">GREEN FLAG</span>;
      case 'YELLOW':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800">YELLOW FLAG</span>;
      case 'RED':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800">RED FLAG</span>;
      case 'BLUE':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-800">BLUE FLAG</span>;
      case 'CHEQUERED':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-zinc-100 text-zinc-800 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">CHEQUERED</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-muted text-foreground">{flag}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Radio className="w-6 h-6 text-red-600" />
              Live Provider Integration (Phase 12)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              Free Open Provider (OpenF1)
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Zero-credit-card open data adapter connecting to free public telemetry and official race control events.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={fetchProviderData}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card hover:bg-muted border border-border text-foreground text-xs font-semibold transition cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Feed
          </button>
          <div className="px-3 py-1.5 rounded-lg border border-cyan-200 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/30 text-cyan-800 dark:text-cyan-300 text-xs font-mono">
            Provenance: LIVE_EXTERNAL
          </div>
        </div>
      </div>

      {/* Provider Health & Terms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Provider Health */}
        <div className="p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Endpoint Health</span>
            {providerStatus?.is_healthy ? (
              <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> HEALTHY
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs font-bold text-red-600 dark:text-red-400">
                <XCircle className="w-4 h-4" /> UNREACHABLE
              </span>
            )}
          </div>
          <div className="text-xl font-bold text-foreground">
            {providerStatus?.provider_name || 'OpenF1 Free API'}
          </div>
          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
            <div>
              Latency: <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">{providerStatus?.latency_ms ?? '--'} ms</span>
            </div>
            <div>
              Last check: <span className="text-foreground font-mono">{providerStatus?.last_checked_at ? new Date(providerStatus.last_checked_at).toLocaleTimeString() : '--'}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Terms & Authentication */}
        <div className="p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Access & Terms</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-sm font-semibold text-foreground">
            Free Community License
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            No API keys, no JWT, and no credit card required. Adheres to Softograph AI OS non-negotiable principles.
          </p>
          <div className="mt-2 text-[11px] font-mono text-cyan-600 dark:text-cyan-400">
            Tier: {providerStatus?.rate_limit_tier || 'Public Rate Limit (Burst 30 req/min)'}
          </div>
        </div>

        {/* Card 3: Outage Fallback Mode */}
        <div className="p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Resilience Boundary</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-sm font-semibold text-foreground">
            Isolated Provider Adapter
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            If external internet fails or OpenF1 is down, historical replay (Phase 9) and Redis live state (Phase 10) continue operating without disruption.
          </p>
        </div>
      </div>

      {/* Live Race Control Feed & Session Filter */}
      <div className="rounded-xl border border-border bg-card text-card-foreground shadow-xs overflow-hidden">
        <div className="p-5 border-b border-border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-muted/30">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-red-600" />
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Official Race Control Messages (Live Feed)
              </h2>
              <p className="text-xs text-muted-foreground">
                Direct steward notifications, investigations, track limits deletions, and safety car messages.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">Session Key:</span>
            <select
              value={sessionKey}
              onChange={(e) => setSessionKey(Number(e.target.value))}
              className="bg-card border border-border text-xs font-mono text-foreground rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-red-600"
            >
              <option value={9590}>9590 — 2024 Monza Race</option>
              <option value={9515}>9515 — 2024 Imola Race</option>
              <option value={9586}>9586 — 2024 Monza Qualifying</option>
            </select>
            <span className="text-xs font-mono text-muted-foreground">
              ({raceControlEvents.length} events logged)
            </span>
          </div>
        </div>

        {/* Race Control Event Table */}
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[11px] font-semibold sticky top-0 z-10 font-mono">
              <tr>
                <th className="py-3 px-4">Time (UTC)</th>
                <th className="py-3 px-4 text-center">Lap</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Flag / Status</th>
                <th className="py-3 px-4 text-center">Driver</th>
                <th className="py-3 px-4">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono">
              {raceControlEvents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground font-sans">
                    {loading ? 'Connecting to live provider...' : 'No race control events recorded for this session.'}
                  </td>
                </tr>
              ) : (
                raceControlEvents.map((evt, idx) => (
                  <tr key={idx} className="hover:bg-muted/40 transition">
                    <td className="py-2.5 px-4 text-muted-foreground text-[11px]">
                      {new Date(evt.date).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 px-4 text-center font-bold text-amber-600 dark:text-amber-400">
                      L{evt.lap_number}
                    </td>
                    <td className="py-2.5 px-4 font-sans text-foreground">
                      <span className="px-2 py-0.5 rounded bg-muted text-[11px] border border-border">
                        {evt.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      {getFlagBadge(evt.flag)}
                    </td>
                    <td className="py-2.5 px-4 text-center font-bold text-red-600">
                      {evt.driver_number ? `#${evt.driver_number}` : '--'}
                    </td>
                    <td className="py-2.5 px-4 font-sans text-foreground">
                      {evt.message}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
