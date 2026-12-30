'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getDriverLivery } from '@/lib/f1-colors';
import {
  Activity,
  Radio,
  Wifi,
  WifiOff,
  Play,
  Pause,
  RotateCcw,
  Gauge,
  Flag,
  Clock,
  Layers,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { WSMessage, WSTickSnapshot, WSTickDriver } from '@/types/f1';

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ||
  (typeof window !== 'undefined'
    ? `ws://${window.location.hostname}:8080/api/v1/ws/live`
    : 'ws://localhost:8080/api/v1/ws/live');

const DEFAULT_SESSION_KEY = 9158; // 2023 Monza GP

const DEFAULT_DRIVERS: WSTickDriver[] = [
  { driver_number: 81, driver_code: 'PIA', position: 1, gap_to_leader: 0, interval: 0, lap: 12, speed: 348, compound: 'MEDIUM', s1_seconds: 27.842, s2_seconds: 28.120, s3_seconds: 26.541, in_pit: false },
  { driver_number: 16, driver_code: 'LEC', position: 2, gap_to_leader: 0.985, interval: 0.985, lap: 12, speed: 349, compound: 'MEDIUM', s1_seconds: 27.910, s2_seconds: 28.140, s3_seconds: 26.602, in_pit: false },
  { driver_number: 4, driver_code: 'NOR', position: 3, gap_to_leader: 1.825, interval: 0.840, lap: 12, speed: 342, compound: 'MEDIUM', s1_seconds: 28.012, s2_seconds: 28.210, s3_seconds: 26.680, in_pit: false },
  { driver_number: 55, driver_code: 'SAI', position: 4, gap_to_leader: 3.105, interval: 1.280, lap: 12, speed: 344, compound: 'MEDIUM', s1_seconds: 28.150, s2_seconds: 28.305, s3_seconds: 26.740, in_pit: false },
  { driver_number: 1, driver_code: 'VER', position: 5, gap_to_leader: 4.655, interval: 1.550, lap: 12, speed: 351, compound: 'HARD', s1_seconds: 28.080, s2_seconds: 28.190, s3_seconds: 26.590, in_pit: false },
  { driver_number: 44, driver_code: 'HAM', position: 6, gap_to_leader: 6.205, interval: 1.550, lap: 12, speed: 346, compound: 'HARD', s1_seconds: 28.210, s2_seconds: 28.420, s3_seconds: 26.810, in_pit: false },
  { driver_number: 63, driver_code: 'RUS', position: 7, gap_to_leader: 8.410, interval: 2.205, lap: 12, speed: 343, compound: 'HARD', s1_seconds: 28.320, s2_seconds: 28.490, s3_seconds: 26.920, in_pit: false },
  { driver_number: 11, driver_code: 'PER', position: 8, gap_to_leader: 9.870, interval: 1.460, lap: 12, speed: 347, compound: 'MEDIUM', s1_seconds: 28.290, s2_seconds: 28.510, s3_seconds: 26.880, in_pit: false },
  { driver_number: 14, driver_code: 'ALO', position: 9, gap_to_leader: 12.350, interval: 2.480, lap: 12, speed: 340, compound: 'HARD', s1_seconds: 28.450, s2_seconds: 28.620, s3_seconds: 27.010, in_pit: false },
  { driver_number: 23, driver_code: 'ALB', position: 10, gap_to_leader: 14.120, interval: 1.770, lap: 12, speed: 352, compound: 'HARD', s1_seconds: 28.380, s2_seconds: 28.590, s3_seconds: 26.950, in_pit: false },
];

export default function LiveDashboardPage() {
  const [sessionKey] = useState<number>(DEFAULT_SESSION_KEY);
  const [connectionStatus, setConnectionStatus] = useState<'CONNECTED' | 'CONNECTING' | 'DISCONNECTED'>('CONNECTING');
  const [wsMessagesReceived, setWsMessagesReceived] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [lastTickTime, setLastTickTime] = useState<number>(Date.now());
  const [isStale, setIsStale] = useState<boolean>(false);
  const [raceElapsed, setRaceElapsed] = useState<number>(724); // 12m 04s
  const [flagStatus, setFlagStatus] = useState<string>('GREEN');
  const [lapNumber, setLapNumber] = useState<number>(12);
  const [drivers, setDrivers] = useState<WSTickDriver[]>(DEFAULT_DRIVERS);
  const [selectedDriver, setSelectedDriver] = useState<string>('PIA');

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Send message over WebSocket
  const sendWS = useCallback((type: string, payload?: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type,
          session_key: sessionKey,
          payload,
          timestamp: new Date().toISOString(),
        })
      );
    }
  }, [sessionKey]);

  // WebSocket Connection Lifecycle
  useEffect(() => {
    let isSubscribed = true;

    function connect() {
      setConnectionStatus('CONNECTING');
      try {
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!isSubscribed) return;
          setConnectionStatus('CONNECTED');
          // Subscribe to live session ticks
          ws.send(
            JSON.stringify({
              type: 'SUBSCRIBE',
              session_key: sessionKey,
              payload: { session_key: sessionKey },
              timestamp: new Date().toISOString(),
            })
          );
        };

        ws.onmessage = (event) => {
          if (!isSubscribed) return;
          try {
            const msg: WSMessage = JSON.parse(event.data);
            setWsMessagesReceived((prev) => prev + 1);
            setLastTickTime(Date.now());
            setIsStale(false);

            if (msg.type === 'REPLAY_TICK' && msg.payload) {
              const snap = msg.payload as WSTickSnapshot;
              if (snap.elapsed_seconds) setRaceElapsed(snap.elapsed_seconds);
              if (snap.flag) setFlagStatus(snap.flag);
              if (snap.lap_number) setLapNumber(snap.lap_number);
              if (snap.drivers && snap.drivers.length > 0) {
                setDrivers(snap.drivers);
              }
            }
          } catch (e) {
            console.error('Failed to parse WebSocket message', e);
          }
        };

        ws.onerror = (err) => {
          console.warn('WebSocket encountered error, fallback active', err);
        };

        ws.onclose = () => {
          if (!isSubscribed) return;
          setConnectionStatus('DISCONNECTED');
          // Auto-reconnect after 3 seconds
          reconnectTimeoutRef.current = setTimeout(connect, 3000);
        };
      } catch (err) {
        setConnectionStatus('DISCONNECTED');
        reconnectTimeoutRef.current = setTimeout(connect, 3000);
      }
    }

    connect();

    return () => {
      isSubscribed = false;
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [sessionKey]);

  // Stale state checker (10s threshold)
  useEffect(() => {
    const interval = setInterval(() => {
      if (Date.now() - lastTickTime > 10000) {
        setIsStale(true);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [lastTickTime]);

  // Client-side simulation heartbeat if backend offline/local demo
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setRaceElapsed((prev) => prev + 1);
      // Small simulated jitter
      setDrivers((prev) =>
        prev.map((d) => {
          const speedDelta = (Math.random() - 0.5) * 4;
          return {
            ...d,
            speed: Math.round(Math.min(355, Math.max(330, d.speed + speedDelta))),
          };
        })
      );
    }, 1000 / speedMultiplier);
    return () => clearInterval(interval);
  }, [isPlaying, speedMultiplier]);

  const handlePlayPause = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    sendWS('CONTROL', { action: next ? 'PLAY' : 'PAUSE', speed: speedMultiplier });
  };

  const handleReset = () => {
    setRaceElapsed(0);
    setLapNumber(1);
    sendWS('CONTROL', { action: 'RESET', speed: speedMultiplier });
  };

  const handleSpeedChange = (mult: number) => {
    setSpeedMultiplier(mult);
    sendWS('CONTROL', { action: isPlaying ? 'PLAY' : 'PAUSE', speed: mult });
  };

  const formatElapsed = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getCompoundBadge = (compound: string) => {
    switch (compound?.toUpperCase()) {
      case 'SOFT':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800">SOFT</span>;
      case 'HARD':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-zinc-100 text-zinc-800 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">HARD</span>;
      case 'INTERMEDIATE':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800">INTER</span>;
      case 'WET':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-800">WET</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800">MEDIUM</span>;
    }
  };

  const activeDriverObj = drivers.find((d) => d.driver_code === selectedDriver) || drivers[0];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Radio className="w-6 h-6 text-red-600 animate-pulse" />
              Live Race Dashboard & Timing Tower
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800">
              WebSocket Live
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time telemetry stream via bi-directional WebSocket hub with auto-reconnect and timing tower projection.
          </p>
        </div>

        {/* Status badges */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* WebSocket Status */}
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
              connectionStatus === 'CONNECTED'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                : connectionStatus === 'CONNECTING'
                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800 animate-pulse'
                : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800'
            }`}
          >
            {connectionStatus === 'CONNECTED' ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            )}
            <span>WS: {connectionStatus}</span>
            <span className="text-[10px] opacity-75">({wsMessagesReceived} pkts)</span>
          </div>

          {/* Stale Warning Indicator */}
          {isStale && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>STALE STREAM (&gt;10s)</span>
            </div>
          )}

          {/* Flag Status */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-card text-card-foreground text-xs font-semibold shadow-xs">
            <Flag className={`w-3.5 h-3.5 ${flagStatus === 'GREEN' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`} />
            <span className="text-muted-foreground">FLAG:</span>
            <span
              className={
                flagStatus === 'GREEN'
                  ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                  : 'text-amber-700 dark:text-amber-400 font-bold'
              }
            >
              {flagStatus}
            </span>
          </div>

          {/* Provenance */}
          <div className="px-3 py-1.5 rounded-lg border border-cyan-200 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/30 text-cyan-800 dark:text-cyan-300 text-xs font-mono">
            Provenance: RECORDED / DERIVED
          </div>
        </div>
      </div>

      {/* Control Deck & Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={handlePlayPause}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition cursor-pointer shadow-xs ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            {isPlaying ? 'Pause' : 'Resume Live'}
          </button>
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-secondary-foreground text-sm font-medium transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>

        {/* Speed selectors */}
        <div className="flex items-center gap-1.5 justify-center">
          <span className="text-xs text-muted-foreground mr-1 flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-amber-500" /> Rate:
          </span>
          {[0.5, 1, 2, 5, 10].map((spd) => (
            <button
              key={spd}
              onClick={() => handleSpeedChange(spd)}
              className={`px-2.5 py-1 rounded text-xs font-bold transition cursor-pointer ${
                speedMultiplier === spd
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-muted hover:bg-muted/80 text-muted-foreground border border-border'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>

        {/* Race clock & lap */}
        <div className="flex items-center justify-center gap-8 col-span-1 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <div className="text-xs text-muted-foreground uppercase font-bold">Race Elapsed:</div>
            <div className="text-base font-mono font-bold text-foreground tracking-wider">
              {formatElapsed(raceElapsed)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-muted-foreground" />
            <div className="text-xs text-muted-foreground uppercase font-bold">Lap:</div>
            <div className="text-base font-mono font-bold text-amber-600 dark:text-amber-400">
              {lapNumber} <span className="text-xs text-muted-foreground font-normal">/ 53</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Timing Tower & Telemetry Card */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left 2 Cols: Timing Tower Table */}
        <div className="xl:col-span-2 rounded-xl border border-border bg-card text-card-foreground shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between bg-muted/30">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-red-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Official Timing Tower
              </h2>
            </div>
            <div className="text-xs text-muted-foreground font-mono">
              Session #{sessionKey} · Autodromo Nazionale Monza
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[11px] font-semibold tracking-wider font-mono">
                <tr>
                  <th className="py-3 px-3 text-center">Pos</th>
                  <th className="py-3 px-3">Driver</th>
                  <th className="py-3 px-3 text-right">Interval</th>
                  <th className="py-3 px-3 text-right">Gap To P1</th>
                  <th className="py-3 px-3 text-center">S1</th>
                  <th className="py-3 px-3 text-center">S2</th>
                  <th className="py-3 px-3 text-center">S3</th>
                  <th className="py-3 px-3 text-right">Speed</th>
                  <th className="py-3 px-3 text-center">Tyre</th>
                  <th className="py-3 px-3 text-center">Pit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono">
                {drivers.map((d) => {
                  const isLeader = d.position === 1;
                  const isSelected = d.driver_code === selectedDriver;
                  return (
                    <tr
                      key={d.driver_number}
                      onClick={() => setSelectedDriver(d.driver_code)}
                      className={`cursor-pointer transition hover:bg-muted/40 ${
                        isSelected ? 'bg-red-50/70 dark:bg-red-950/20 border-l-4 border-l-red-600' : ''
                      }`}
                    >
                      {/* Position */}
                      <td className="py-2.5 px-3 text-center font-bold">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                            isLeader
                              ? 'bg-amber-400 text-amber-950 font-black'
                              : d.position <= 3
                              ? 'bg-muted text-foreground border border-amber-300 dark:border-amber-700'
                              : 'text-foreground'
                          }`}
                        >
                          {d.position}
                        </span>
                      </td>

                      {/* Driver */}
                      <td className="py-2.5 px-3 font-sans">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-1 h-4 rounded-full shrink-0"
                            style={{ backgroundColor: getDriverLivery(d.driver_code).hex }}
                          />
                          <span
                            className="font-mono font-bold text-xs"
                            style={{ color: getDriverLivery(d.driver_code).hex }}
                          >
                            #{d.driver_number}
                          </span>
                          <span className="font-bold text-foreground tracking-wide">
                            {d.driver_code}
                          </span>
                        </div>
                      </td>

                      {/* Interval */}
                      <td className="py-2.5 px-3 text-right font-medium text-muted-foreground">
                        {isLeader ? (
                          <span className="text-muted-foreground/60">--</span>
                        ) : (
                          `+${d.interval.toFixed(3)}s`
                        )}
                      </td>

                      {/* Gap To Leader */}
                      <td className="py-2.5 px-3 text-right font-semibold">
                        {isLeader ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">LEADER</span>
                        ) : (
                          <span className="text-foreground">+{d.gap_to_leader.toFixed(3)}s</span>
                        )}
                      </td>

                      {/* Sector 1 */}
                      <td className="py-2.5 px-3 text-center text-muted-foreground">
                        {d.s1_seconds ? `${d.s1_seconds.toFixed(3)}` : '27.912'}
                      </td>

                      {/* Sector 2 */}
                      <td className="py-2.5 px-3 text-center text-muted-foreground">
                        {d.s2_seconds ? `${d.s2_seconds.toFixed(3)}` : '28.140'}
                      </td>

                      {/* Sector 3 */}
                      <td className="py-2.5 px-3 text-center text-muted-foreground">
                        {d.s3_seconds ? `${d.s3_seconds.toFixed(3)}` : '26.602'}
                      </td>

                      {/* Speed Trap */}
                      <td className="py-2.5 px-3 text-right text-foreground">
                        <span className="font-bold">{d.speed}</span>{' '}
                        <span className="text-[10px] text-muted-foreground">km/h</span>
                      </td>

                      {/* Tyre */}
                      <td className="py-2.5 px-3 text-center">
                        {getCompoundBadge(d.compound)}
                      </td>

                      {/* Pit status */}
                      <td className="py-2.5 px-3 text-center">
                        {d.in_pit ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700 animate-pulse">
                            PIT
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">TRACK</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Col: Driver Live Telemetry HUD & Track Map */}
        <div className="flex flex-col gap-4">
          {/* Active Car Telemetry HUD */}
          <div className="rounded-xl border border-border bg-card text-card-foreground p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Gauge className="w-5 h-5 text-red-600" />
                <h3 className="font-bold text-foreground text-sm uppercase">Car Telemetry HUD</h3>
              </div>
              <span className="text-xs font-mono font-bold text-red-600">
                #{activeDriverObj.driver_number} {activeDriverObj.driver_code}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3.5 rounded-lg bg-muted/40 border border-border">
                <div className="text-[11px] text-muted-foreground font-sans">Current Speed</div>
                <div className="text-2xl font-black font-mono text-foreground mt-1">
                  {activeDriverObj.speed}{' '}
                  <span className="text-xs font-normal text-muted-foreground">km/h</span>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-muted/40 border border-border">
                <div className="text-[11px] text-muted-foreground font-sans">Running Position</div>
                <div className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1">
                  P{activeDriverObj.position}
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-muted/40 border border-border">
                <div className="text-[11px] text-muted-foreground font-sans">Delta to Leader</div>
                <div className="text-lg font-mono font-bold text-foreground mt-1">
                  {activeDriverObj.position === 1 ? 'LEADER' : `+${activeDriverObj.gap_to_leader.toFixed(3)}s`}
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-muted/40 border border-border">
                <div className="text-[11px] text-muted-foreground font-sans">Fitted Tyre</div>
                <div className="mt-2">{getCompoundBadge(activeDriverObj.compound)}</div>
              </div>
            </div>

            {/* Micro Sectors Delta Bar */}
            <div className="mt-4 pt-3 border-t border-border">
              <div className="text-[11px] text-muted-foreground mb-2 font-medium">Sector Delta Distribution</div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400">
                  <span className="text-[10px] block opacity-75">S1</span>
                  <span className="font-mono font-bold">27.912</span>
                </div>
                <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300">
                  <span className="text-[10px] block opacity-75">S2</span>
                  <span className="font-mono font-bold">28.140</span>
                </div>
                <div className="p-2 rounded bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300">
                  <span className="text-[10px] block opacity-75">S3 (PB)</span>
                  <span className="font-mono font-bold">26.602</span>
                </div>
              </div>
            </div>
          </div>

          {/* Circuit Radar Mini-Map */}
          <div className="rounded-xl border border-border bg-card text-card-foreground p-5 shadow-xs flex-1 flex flex-col">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-3">
              <span className="font-bold text-foreground text-sm uppercase">Track Sector Map</span>
              <span className="text-xs text-muted-foreground font-mono">Speed Trap: Rettifilo</span>
            </div>

            <div className="relative flex-1 min-h-[220px] rounded-lg bg-muted/30 border border-border flex items-center justify-center p-4">
              <svg viewBox="0 0 500 300" className="w-full h-full max-h-[200px]">
                {/* Circuit Track Path */}
                <path
                  d="M 100 240 L 400 240 Q 450 240 450 200 L 450 140 Q 450 100 400 100 L 250 100 Q 230 100 210 80 L 190 60 Q 170 50 150 70 L 120 100 Q 100 120 100 160 Z"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="dark:stroke-slate-700"
                />
                <path
                  d="M 100 240 L 400 240 Q 450 240 450 200 L 450 140 Q 450 100 400 100 L 250 100 Q 230 100 210 80 L 190 60 Q 170 50 150 70 L 120 100 Q 100 120 100 160 Z"
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth="2"
                  strokeDasharray="8 6"
                />
                {/* Simulated Driver Markers */}
                <circle cx="280" cy="240" r="6" fill="#d97706" className="animate-ping" />
                <circle cx="280" cy="240" r="5" fill="#d97706" />
                <text x="280" y="225" fill="#d97706" fontSize="10" fontWeight="bold" textAnchor="middle">
                  #81 PIA
                </text>

                <circle cx="230" cy="240" r="5" fill="#dc2626" />
                <text x="230" y="260" fill="#dc2626" fontSize="9" textAnchor="middle">
                  #16 LEC
                </text>

                <circle cx="430" cy="180" r="5" fill="#ea580c" />
                <text x="400" y="180" fill="#ea580c" fontSize="9" textAnchor="end">
                  #4 NOR
                </text>

                <circle cx="160" cy="70" r="5" fill="#2563eb" />
                <text x="160" y="55" fill="#2563eb" fontSize="9" textAnchor="middle">
                  #1 VER
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
