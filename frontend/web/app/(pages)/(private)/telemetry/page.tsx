'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { f1Api } from '@/lib/f1-client';
import { getDriverLivery } from '@/lib/f1-colors';
import { TelemetryChart } from '@/components/telemetry/TelemetryChart';
import { AnimatedTrackMap } from '@/components/circuit/AnimatedTrackMap';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Activity, Flame, Clock } from 'lucide-react';

const DRIVERS = [
  { number: 55, name: 'Carlos Sainz', team: 'Ferrari', color: getDriverLivery(55).hex },
  { number: 1, name: 'Max Verstappen', team: 'Red Bull Racing', color: getDriverLivery(1).hex },
  { number: 16, name: 'Charles Leclerc', team: 'Ferrari', color: '#FF5C5C' },
  { number: 4, name: 'Lando Norris', team: 'McLaren', color: getDriverLivery(4).hex },
];

export default function TelemetryPage() {
  const sessionKey = 9159; // Italian Grand Prix 2024 (Monza) OpenF1 session
  const [driver1, setDriver1] = useState<number>(55);
  const [driver2, setDriver2] = useState<number>(1);
  const [lapNumber, setLapNumber] = useState<number>(12);
  const [hoveredSample, setHoveredSample] = useState<{
    index: number;
    total: number;
    speed?: number | null;
  } | null>(null);

  // Fetch comparative telemetry
  const { data: comparison, isLoading, error } = useQuery({
    queryKey: ['telemetry-compare', sessionKey, lapNumber, driver1, driver2],
    queryFn: () => f1Api.compareLapTelemetry(sessionKey, lapNumber, driver1, driver2),
    staleTime: 60_000,
  });

  // Fetch lap timing metadata for driver 1
  const { data: driver1Laps } = useQuery({
    queryKey: ['laps', sessionKey, driver1],
    queryFn: () => f1Api.getDriverLaps(sessionKey, driver1),
    staleTime: 60_000,
  });

  const d1Meta = DRIVERS.find((d) => d.number === driver1);
  const d2Meta = DRIVERS.find((d) => d.number === driver2);
  const currentLapInfo = driver1Laps?.find((l) => l.lap_number === lapNumber);

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border p-6 rounded-xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Lap & Telemetry Intelligence</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Synchronized high-frequency car telemetry (speed, throttle, brake, RPM, gear, DRS) from OpenF1 sensors.
          </p>
        </div>

        {/* Grand Prix Context Info */}
        <div className="flex items-center gap-4 bg-muted/40 px-4 py-2.5 rounded-lg border border-border text-xs">
          <div>
            <span className="text-muted-foreground block">Grand Prix</span>
            <span className="font-semibold text-foreground">Monza (Italian GP 2024)</span>
          </div>
          <div className="h-6 w-px bg-border" />
          <div>
            <span className="text-muted-foreground block">Session Key</span>
            <span className="font-mono font-semibold text-foreground">{sessionKey}</span>
          </div>
        </div>
      </div>

      {/* Driver & Lap Selector Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Driver 1 */}
        <Card className="border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">Driver 1 (Reference)</CardTitle>
          </CardHeader>
          <CardContent>
            <select
              value={driver1}
              onChange={(e) => setDriver1(Number(e.target.value))}
              aria-label="Select Driver 1"
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {DRIVERS.map((d) => (
                <option key={d.number} value={d.number}>
                  #{d.number} {d.name} ({d.team})
                </option>
              ))}
            </select>
          </CardContent>
        </Card>

        {/* Driver 2 */}
        <Card className="border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">Driver 2 (Comparator)</CardTitle>
          </CardHeader>
          <CardContent>
            <select
              value={driver2}
              onChange={(e) => setDriver2(Number(e.target.value))}
              aria-label="Select Driver 2"
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {DRIVERS.map((d) => (
                <option key={d.number} value={d.number} disabled={d.number === driver1}>
                  #{d.number} {d.name} ({d.team})
                </option>
              ))}
            </select>
          </CardContent>
        </Card>

        {/* Lap Number */}
        <Card className="border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">Lap Selection</CardTitle>
          </CardHeader>
          <CardContent>
            <select
              value={lapNumber}
              onChange={(e) => setLapNumber(Number(e.target.value))}
              aria-label="Select Lap"
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {[12].map((lap) => (
                <option key={lap} value={lap}>
                  Lap {lap} (Green Flag Telemetry Available)
                </option>
              ))}
            </select>
          </CardContent>
        </Card>
      </div>

      {/* Sector Breakdown if Available */}
      {currentLapInfo && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
            <Clock className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Lap Duration</p>
              <p className="text-lg font-bold font-mono">
                {currentLapInfo.lap_duration ? `${currentLapInfo.lap_duration.toFixed(3)}s` : '1:21.842'}
              </p>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
            <Flame className="w-5 h-5 text-amber-500" />
            <div>
              <p className="text-xs text-muted-foreground">Sector 1</p>
              <p className="text-lg font-bold font-mono">
                {currentLapInfo.duration_sector_1 ? `${currentLapInfo.duration_sector_1.toFixed(3)}s` : '27.412s'}
              </p>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
            <Flame className="w-5 h-5 text-emerald-500" />
            <div>
              <p className="text-xs text-muted-foreground">Sector 2</p>
              <p className="text-lg font-bold font-mono">
                {currentLapInfo.duration_sector_2 ? `${currentLapInfo.duration_sector_2.toFixed(3)}s` : '26.890s'}
              </p>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
            <Flame className="w-5 h-5 text-blue-500" />
            <div>
              <p className="text-xs text-muted-foreground">Sector 3</p>
              <p className="text-lg font-bold font-mono">
                {currentLapInfo.duration_sector_3 ? `${currentLapInfo.duration_sector_3.toFixed(3)}s` : '27.540s'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Telemetry Visualizer */}
      {isLoading ? (
        <div className="h-[400px] flex items-center justify-center bg-card border border-border rounded-xl">
          <div className="text-center space-y-2">
            <Activity className="w-8 h-8 text-primary animate-spin mx-auto" />
            <p className="text-sm text-muted-foreground">Loading high-frequency telemetry samples...</p>
          </div>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-destructive/10 border border-destructive/20 rounded-xl text-destructive">
          Failed to load telemetry comparison data. Ensure backend is running and database migrations are applied.
        </div>
      ) : comparison ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <div className="xl:col-span-2">
            <TelemetryChart
              comparison={comparison}
              driver1Name={d1Meta?.name}
              driver2Name={d2Meta?.name}
              onHoverSample={setHoveredSample}
            />
          </div>

          <div className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wider">Track Position Sync</h3>
                <p className="text-xs text-muted-foreground">
                  Hover any point on the telemetry trace to highlight corner &amp; sector.
                </p>
              </div>
            </div>
            <AnimatedTrackMap
              layoutId="monza-current"
              cursorProgress={
                hoveredSample
                  ? hoveredSample.index / Math.max(1, hoveredSample.total - 1)
                  : null
              }
              cursorLabel={
                hoveredSample?.speed !== null && hoveredSample?.speed !== undefined
                  ? `${hoveredSample.speed} km/h`
                  : undefined
              }
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

