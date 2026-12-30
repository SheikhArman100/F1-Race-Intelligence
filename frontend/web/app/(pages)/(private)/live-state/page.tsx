'use client';

import React, { useEffect, useState } from 'react';
import { f1Api } from '@/lib/f1-client';
import { LiveStateResponse, CacheMetrics, LiveDriverProjection } from '@/types/f1';
import {
  Database,
  RefreshCw,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Server,
  Zap,
  Gauge,
  Layers,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';

export default function LiveStatePage() {
  const [sessionKey, setSessionKey] = useState<number>(9159); // Monza 2024
  const [liveState, setLiveState] = useState<LiveStateResponse | null>(null);
  const [metrics, setMetrics] = useState<CacheMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [cacheStatus, stateRes] = await Promise.allSettled([
        f1Api.getCacheMetrics(),
        f1Api.getLiveState(sessionKey),
      ]);

      if (cacheStatus.status === 'fulfilled') {
        setMetrics(cacheStatus.value);
      }

      if (stateRes.status === 'fulfilled') {
        setLiveState(stateRes.value);
      } else {
        setLiveState(null);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to communicate with live state service');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, [sessionKey]);

  const handleInvalidate = async () => {
    try {
      await f1Api.invalidateLiveCache(sessionKey);
      setActionMsg(`Session ${sessionKey} cache invalidated successfully`);
      fetchData();
      setTimeout(() => setActionMsg(null), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleWarmCache = async () => {
    try {
      // Seek to second 2300 in replay which updates Redis
      await f1Api.seekReplay(2300);
      setActionMsg(`Cache populated from deterministic historical replay (Lap 38)`);
      fetchData();
      setTimeout(() => setActionMsg(null), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Zap className="w-6 h-6 text-red-600" />
            Redis Live Race State & Projections
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Fast in-memory projections of session and driver telemetry with TTL rules, staleness detection, and deterministic recovery.
          </p>
        </div>

        {/* Status Badges */}
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle className="w-3.5 h-3.5" />
            Redis: {metrics?.status || 'CONNECTED'}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
            Keys: {metrics?.total_keys || 0}
          </span>
        </div>
      </div>

      {actionMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 px-4 py-3 rounded-lg text-sm flex items-center justify-between">
          <span>{actionMsg}</span>
          <button onClick={() => setActionMsg(null)} className="text-emerald-700 font-bold">×</button>
        </div>
      )}

      {error && (
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Control & KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Session Projection Status */}
        <div className="bg-card text-card-foreground border border-border p-5 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs uppercase font-bold tracking-wider">Active Session</span>
            <Server className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-xl font-bold font-mono">#{sessionKey} (Monza)</div>
          <div className="text-xs text-muted-foreground mt-1">
            Status: <span className="font-semibold text-foreground">{liveState?.session?.state || 'IDLE'}</span>
          </div>
        </div>

        {/* Projection Staleness */}
        <div className="bg-card text-card-foreground border border-border p-5 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs uppercase font-bold tracking-wider">Cache Staleness</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold">
            {liveState ? (
              liveState.is_stale ? (
                <span className="text-amber-600 flex items-center gap-1.5">
                  STALE (&gt;15s)
                </span>
              ) : (
                <span className="text-emerald-600 flex items-center gap-1.5">
                  FRESH (&lt;15s)
                </span>
              )
            ) : (
              <span className="text-muted-foreground">NO DATA</span>
            )}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            TTL: 30 min session / 10 min driver
          </div>
        </div>

        {/* Tracked Cars in Redis */}
        <div className="bg-card text-card-foreground border border-border p-5 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs uppercase font-bold tracking-wider">Cached Cars</span>
            <Database className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold font-mono">
            {liveState?.drivers?.length || 0} Cars
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Key: <code className="text-[11px]">f1:session:{sessionKey}:driver:*</code>
          </div>
        </div>

        {/* Action Controls */}
        <div className="bg-card text-card-foreground border border-border p-5 rounded-xl shadow-xs flex flex-col justify-between">
          <div className="text-xs uppercase font-bold tracking-wider text-muted-foreground mb-2">
            Cache Management
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleWarmCache}
              className="flex-1 flex items-center justify-center gap-1 bg-primary text-primary-foreground text-xs py-2 px-3 rounded-lg font-medium hover:bg-primary/90 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Populate
            </button>
            <button
              onClick={handleInvalidate}
              className="flex items-center justify-center gap-1 bg-destructive/10 text-destructive border border-destructive/20 text-xs py-2 px-3 rounded-lg font-medium hover:bg-destructive/20 transition cursor-pointer"
              title="Invalidate session projection cache"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Flush
            </button>
          </div>
        </div>
      </div>

      {/* Live Projection Leaderboard Table */}
      <div className="bg-card text-card-foreground border border-border rounded-xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Redis Projected Driver State View</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">
              Updated: {liveState?.session?.updated_at ? new Date(liveState.session.updated_at).toLocaleTimeString() : 'Never'}
            </span>
            <Link
              href="/replay"
              className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center gap-1"
            >
              Control Clock in Replay <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase text-muted-foreground font-mono border-b border-border">
              <tr>
                <th className="px-6 py-3">Pos</th>
                <th className="px-6 py-3">Driver</th>
                <th className="px-6 py-3">Lap</th>
                <th className="px-6 py-3">Gap to Leader</th>
                <th className="px-6 py-3">Interval</th>
                <th className="px-6 py-3">Speed</th>
                <th className="px-6 py-3">Tyre</th>
                <th className="px-6 py-3">Event Type</th>
                <th className="px-6 py-3">Freshness</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono">
              {liveState?.drivers && liveState.drivers.length > 0 ? (
                liveState.drivers
                  .sort((a, b) => a.position - b.position)
                  .map((d: LiveDriverProjection) => (
                    <tr key={d.driver_number} className="hover:bg-muted/40 transition">
                      <td className="px-6 py-3.5 font-bold">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                          d.position === 1 ? 'bg-amber-400 text-amber-950 font-extrabold' : 'bg-muted text-foreground'
                        }`}>
                          {d.position}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-sans font-bold flex items-center gap-2">
                        <span className="text-red-600">#{d.driver_number}</span>
                        <span className="text-foreground tracking-wide">{d.driver_code}</span>
                      </td>
                      <td className="px-6 py-3.5 text-muted-foreground">L{d.lap_number}</td>
                      <td className="px-6 py-3.5">
                        {d.position === 1 ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">LEADER</span>
                        ) : (
                          `+${d.gap_to_leader_seconds.toFixed(3)}s`
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-muted-foreground">
                        {d.position === 1 ? '--' : `+${d.interval_seconds.toFixed(3)}s`}
                      </td>
                      <td className="px-6 py-3.5 flex items-center gap-1 text-foreground">
                        <Gauge className="w-3.5 h-3.5 text-muted-foreground" />
                        {d.speed_kmh} km/h
                      </td>
                      <td className="px-6 py-3.5">
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded ${
                          d.compound === 'SOFT'
                            ? 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950 dark:text-red-400 dark:border-red-800'
                            : d.compound === 'MEDIUM'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950 dark:text-amber-400 dark:border-amber-800'
                            : 'bg-zinc-100 text-zinc-800 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
                        }`}>
                          {d.compound}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className={`px-2 py-0.5 text-xs rounded uppercase font-bold tracking-wider ${
                          d.last_event_type === 'OVERTAKE'
                            ? 'bg-purple-100 text-purple-700 border border-purple-200 dark:bg-purple-950 dark:text-purple-400 dark:border-purple-800'
                            : d.last_event_type === 'PIT_STOP'
                            ? 'bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-950 dark:text-blue-400 dark:border-blue-800'
                            : 'text-muted-foreground'
                        }`}>
                          {d.last_event_type}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        {d.is_stale ? (
                          <span className="text-amber-600 font-semibold text-xs">STALE</span>
                        ) : (
                          <span className="text-emerald-600 font-semibold text-xs">LIVE</span>
                        )}
                      </td>
                    </tr>
                  ))
              ) : (
                <tr>
                  <td colSpan={9} className="px-6 py-10 text-center text-muted-foreground font-sans">
                    <Database className="w-8 h-8 mx-auto mb-2 text-muted-foreground/60" />
                    No active Redis cache found for Session #{sessionKey}.<br />
                    Click <span className="font-semibold text-foreground">&quot;Populate&quot;</span> above or run the replay engine to project real-time state into Redis.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

