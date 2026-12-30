'use client';

import React, { useEffect, useState, useRef } from 'react';
import { f1Api } from '@/lib/f1-client';
import { getDriverLivery } from '@/lib/f1-colors';
import { AnimatedTrackMap } from '@/components/circuit/AnimatedTrackMap';
import { ReplaySession, ReplaySnapshot, ReplayDriverState } from '@/types/f1';
import {
  Play,
  Pause,
  RotateCcw,
  FastForward,
  Activity,
  Flag,
  Gauge,
  Clock,
  Layers,
  CheckCircle,
} from 'lucide-react';

const SPEED_OPTIONS = [0.5, 1, 2, 5, 10];

export default function ReplayPage() {
  const [sessions, setSessions] = useState<ReplaySession[]>([]);
  const [snapshot, setSnapshot] = useState<ReplaySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sliderVal, setSliderVal] = useState(0);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  // Load available sessions and initial replay snapshot
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [sessList, state] = await Promise.all([
          f1Api.getReplaySessions(),
          f1Api.getReplayState(),
        ]);
        setSessions(sessList || []);
        setSnapshot(state);
        setSliderVal(state.elapsed_seconds || 0);
      } catch (err: any) {
        setError(err.message || 'Failed to load replay infrastructure data');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Poll state while playing
  useEffect(() => {
    if (snapshot?.state === 'PLAYING') {
      pollingRef.current = setInterval(async () => {
        try {
          const fresh = await f1Api.getReplayState();
          setSnapshot(fresh);
          setSliderVal(fresh.elapsed_seconds);
        } catch {
          // ignore transient poll errors
        }
      }, 500);
    } else {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [snapshot?.state]);

  const handlePlay = async () => {
    try {
      const res = await f1Api.playReplay(snapshot?.speed || 1.0);
      setSnapshot(res);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handlePause = async () => {
    try {
      const res = await f1Api.pauseReplay();
      setSnapshot(res);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleReset = async () => {
    try {
      const res = await f1Api.resetReplay();
      setSnapshot(res);
      setSliderVal(0);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSeek = async (val: number) => {
    setSliderVal(val);
    try {
      const res = await f1Api.seekReplay(val);
      setSnapshot(res);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSpeed = async (spd: number) => {
    try {
      const res = await f1Api.setReplaySpeed(spd);
      setSnapshot(res);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const formatElapsed = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainder = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const activeSession = sessions[0];
  const maxSec = activeSession ? activeSession.duration_seconds : 5100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-red-600 animate-pulse" />
            Historical Race Replay Engine
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Deterministic time-travel playback reconstructs full race state from recorded telemetry and timing events.
          </p>
        </div>

        {/* Provenance Badge */}
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle className="w-3.5 h-3.5" />
            Data Provenance: {snapshot?.provenance || 'RECORDED'}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
            Kafka Topic: f1.replay.events
          </span>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Main Playback Control Bar */}
      <div className="bg-card text-card-foreground border border-border rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Controls */}
          <div className="flex items-center gap-3">
            {snapshot?.state === 'PLAYING' ? (
              <button
                onClick={handlePause}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 rounded-lg font-medium transition cursor-pointer shadow-sm"
              >
                <Pause className="w-4 h-4 fill-current" />
                Pause
              </button>
            ) : (
              <button
                onClick={handlePlay}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg font-medium transition cursor-pointer shadow-sm"
              >
                <Play className="w-4 h-4 fill-current" />
                Play
              </button>
            )}

            <button
              onClick={handleReset}
              className="flex items-center gap-2 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border px-4 py-2.5 rounded-lg font-medium transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>

          {/* Time & Flag Indicators */}
          <div className="flex items-center gap-6">
            <div className="text-center">
              <span className="text-xs uppercase text-muted-foreground font-bold tracking-wider block">Race Elapsed</span>
              <span className="text-xl font-mono font-bold text-foreground">
                {formatElapsed(snapshot?.elapsed_seconds || 0)}
              </span>
            </div>

            <div className="text-center">
              <span className="text-xs uppercase text-muted-foreground font-bold tracking-wider block">Race Flag</span>
              <span
                className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${
                  snapshot?.flag === 'CHEQUERED'
                    ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700'
                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800'
                }`}
              >
                {snapshot?.flag || 'GREEN'}
              </span>
            </div>

            <div className="text-center">
              <span className="text-xs uppercase text-muted-foreground font-bold tracking-wider block">Replay Time (UTC)</span>
              <span className="text-sm font-mono text-muted-foreground font-medium">
                {snapshot?.timestamp ? new Date(snapshot.timestamp).toLocaleTimeString() : '--:--:--'}
              </span>
            </div>
          </div>

          {/* Speed Multiplier Pill Selectors */}
          <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-lg border border-border">
            <span className="text-xs text-muted-foreground px-2 flex items-center gap-1">
              <FastForward className="w-3.5 h-3.5" />
            </span>
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                onClick={() => handleSpeed(spd)}
                className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer transition ${
                  snapshot?.speed === spd
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* Replay Scrubbing Timeline Slider */}
        <div className="mt-6 pt-4 border-t border-border space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground font-mono">
            <span>00:00 (Start)</span>
            <span>15:00 (Pit Stops)</span>
            <span>38:20 (Second Stops)</span>
            <span>{formatElapsed(maxSec)} (Finish)</span>
          </div>
          <input
            type="range"
            min={0}
            max={maxSec}
            step={1}
            value={sliderVal}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-red-600"
          />
        </div>
      </div>

      {/* Animated Track Position Map */}
      <div className="bg-card text-card-foreground border border-border rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
            <Activity className="w-4 h-4 text-red-600" />
            Live Replay Track Position (Monza)
          </h2>
          <span className="text-xs font-mono text-muted-foreground">
            t = {formatElapsed(snapshot?.elapsed_seconds ?? 0)}
          </span>
        </div>
        <AnimatedTrackMap
          layoutId="monza-current"
          cars={(snapshot?.drivers ?? []).map((d: ReplayDriverState) => ({
            driverNumber: d.driver_number,
            driverCode: d.driver_code,
            position: d.position,
            progress: (((snapshot?.elapsed_seconds ?? 0) - d.gap_to_leader_seconds) / 82.5) % 1,
            inPit: d.event_type === 'PIT_STOP',
            speedKmh: d.speed_kmh,
            isSelected: d.position === 1,
          }))}
        />
      </div>

      {/* Driver Standings & State Matrix */}
      <div className="bg-card text-card-foreground border border-border rounded-xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Layers className="w-5 h-5 text-muted-foreground" />
            Live Projected Leaderboard & Driver Telemetry
          </h2>
          <span className="text-xs text-muted-foreground font-mono">
            {snapshot?.drivers?.length || 0} active tracked cars
          </span>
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
                <th className="px-6 py-3">Event Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono">
              {snapshot?.drivers && snapshot.drivers.length > 0 ? (
                snapshot.drivers
                  .sort((a, b) => a.position - b.position)
                  .map((d: ReplayDriverState) => (
                    <tr key={d.driver_number} className="hover:bg-muted/40 transition">
                      <td className="px-6 py-3.5 font-bold">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                          d.position === 1 ? 'bg-amber-400 text-amber-950 font-extrabold' : 'bg-muted text-foreground'
                        }`}>
                          {d.position}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-sans font-bold flex items-center gap-2">
                        <span
                          className="w-1 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: getDriverLivery(d.driver_code).hex }}
                        />
                        <span style={{ color: getDriverLivery(d.driver_code).hex }}>#{d.driver_number}</span>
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
                          d.event_type === 'OVERTAKE'
                            ? 'bg-purple-100 text-purple-700 border border-purple-200 dark:bg-purple-950 dark:text-purple-400 dark:border-purple-800'
                            : d.event_type === 'PIT_STOP'
                            ? 'bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-950 dark:text-blue-400 dark:border-blue-800'
                            : 'text-muted-foreground'
                        }`}>
                          {d.event_type}
                        </span>
                      </td>
                    </tr>
                  ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-muted-foreground font-sans">
                    No active telemetry slice found for this elapsed timestamp.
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

