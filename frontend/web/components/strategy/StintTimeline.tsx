'use client';

import React from 'react';
import { DriverStint, PitStop } from '@/types/f1';
import { Badge } from '@/components/ui/badge';
import { getDriverLivery } from '@/lib/f1-colors';

interface StintTimelineProps {
  stints: DriverStint[];
  pitStops: PitStop[];
  totalRaceLaps?: number;
}

const DRIVER_PROFILES: Record<number, { name: string; team: string; teamColor: string }> = {
  16: { name: 'Charles Leclerc', team: 'Ferrari', teamColor: '#dc2626' },
  81: { name: 'Oscar Piastri', team: 'McLaren', teamColor: '#f97316' },
  55: { name: 'Carlos Sainz', team: 'Ferrari', teamColor: '#ef4444' },
  4: { name: 'Lando Norris', team: 'McLaren', teamColor: '#fb923c' },
  1: { name: 'Max Verstappen', team: 'Red Bull Racing', teamColor: '#3b82f6' },
  44: { name: 'Lewis Hamilton', team: 'Mercedes', teamColor: '#06b6d4' },
};

const COMPOUND_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  SOFT: { bg: 'bg-red-500/20 text-red-500', text: 'text-red-500', border: 'border-red-500/40' },
  MEDIUM: { bg: 'bg-yellow-500/20 text-yellow-500', text: 'text-yellow-500', border: 'border-yellow-500/40' },
  HARD: { bg: 'bg-slate-200/70 text-slate-800 dark:bg-white/10 dark:text-white', text: 'text-slate-800 dark:text-foreground', border: 'border-slate-300 dark:border-white/30' },
  INTERMEDIATE: { bg: 'bg-green-500/20 text-green-500', text: 'text-green-500', border: 'border-green-500/40' },
  WET: { bg: 'bg-blue-500/20 text-blue-500', text: 'text-blue-500', border: 'border-blue-500/40' },
};

export function StintTimeline({ stints, pitStops, totalRaceLaps = 53 }: StintTimelineProps) {
  // Group stints by driver
  const driverNumbers = Array.from(new Set(stints.map((s) => s.driver_number)));

  return (
    <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border/50">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold tracking-tight">Tyre Stint Timeline & Pit Windows</h3>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Visualizing compound selection, stint lengths, and pit stop windows across the race distance.
          </p>
        </div>

        {/* Compound Legend */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground me-1 font-medium">Compounds:</span>
          {Object.entries(COMPOUND_COLORS).slice(0, 3).map(([name, style]) => (
            <span key={name} className={`px-2 py-0.5 rounded border ${style.bg} ${style.border} font-semibold whitespace-nowrap`}>
              {name[0]} - {name}
            </span>
          ))}
        </div>
      </div>

      {/* Axis Laps Indicator */}
      <div className="space-y-1 px-32">
        <div className="flex justify-between text-xs text-muted-foreground font-mono">
          <span>Lap 1</span>
          <span>Lap {Math.round(totalRaceLaps / 4)}</span>
          <span>Lap {Math.round(totalRaceLaps / 2)}</span>
          <span>Lap {Math.round((totalRaceLaps * 3) / 4)}</span>
          <span>Lap {totalRaceLaps} (Chequered Flag)</span>
        </div>
        <div className="h-1.5 w-full bg-muted/40 rounded-full overflow-hidden" />
      </div>

      {/* Stint Rows */}
      <div className="space-y-4">
        {driverNumbers.map((driverNum) => {
          const driverStints = stints.filter((s) => s.driver_number === driverNum);
          const driverStops = pitStops.filter((p) => p.driver_number === driverNum);
          const profile = DRIVER_PROFILES[driverNum] || { name: `Driver #${driverNum}`, team: 'F1 Team', teamColor: '#94a3b8' };
          const livery = getDriverLivery(driverNum);

          return (
            <div key={driverNum} className="flex items-center gap-4 py-2 border-b border-border/30 last:border-0">
              {/* Driver info */}
              <div className="w-28 shrink-0 flex items-center gap-2">
                <span className="w-1 h-7 rounded-full shrink-0" style={{ backgroundColor: livery.hex }} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm" style={{ color: livery.hex }}>#{driverNum}</span>
                    <span className="text-sm font-medium truncate">{profile.name.split(' ').pop()}</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground truncate block">{profile.team}</span>
                </div>
              </div>

              {/* Timeline bar */}
              <div className="flex-1 relative h-9 bg-muted/20 rounded-lg overflow-hidden flex items-center p-0.5 border border-border/40">
                {driverStints.map((stint, idx) => {
                  const stintLaps = (stint.end_lap ?? totalRaceLaps) - stint.start_lap + 1;
                  const widthPercent = (stintLaps / totalRaceLaps) * 100;
                  const cStyle = COMPOUND_COLORS[stint.compound] || COMPOUND_COLORS.HARD;

                  return (
                    <div
                      key={idx}
                      style={{ width: `${widthPercent}%` }}
                      className={`h-full border-r last:border-0 border-background/60 flex items-center justify-center relative group transition-all ${cStyle.bg}`}
                    >
                      <span className={`text-[11px] font-bold ${cStyle.text}`}>
                        {stint.compound[0]} ({stintLaps}L)
                      </span>

                      {/* Hover Tooltip */}
                      <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col items-center z-30 pointer-events-none">
                        <div className="bg-popover text-popover-foreground text-[10px] rounded px-2 py-1 shadow border border-border whitespace-nowrap">
                          <p className="font-semibold">{stint.compound} Tyre (Stint {stint.stint_number})</p>
                          <p>Laps {stint.start_lap} – {stint.end_lap ?? totalRaceLaps} ({stintLaps} laps)</p>
                          {stint.avg_lap_time_seconds && (
                            <p className="text-muted-foreground">Pace: {stint.avg_lap_time_seconds.toFixed(2)}s avg</p>
                          )}
                          <p className="text-emerald-500 font-mono text-[9px] uppercase">{stint.provenance}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Pit Stop Markers Overlay */}
                {driverStops.map((stop, sIdx) => {
                  const stopPosPercent = (stop.lap_number / totalRaceLaps) * 100;
                  return (
                    <div
                      key={sIdx}
                      style={{ left: `${stopPosPercent}%` }}
                      className="absolute top-0 bottom-0 w-1 bg-red-500 z-10 cursor-pointer group"
                    >
                      <div className="absolute -top-1 -translate-x-1/2 w-3 h-3 rounded-full bg-red-500 border border-background" />
                      <div className="absolute bottom-full mb-1 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-40 pointer-events-none">
                        <div className="bg-popover text-popover-foreground text-[10px] rounded px-2 py-1 shadow border border-border whitespace-nowrap">
                          <p className="font-bold text-red-500">Pit Stop #{stop.stop_number} (Lap {stop.lap_number})</p>
                          <p>Stationary: {stop.stop_duration_seconds}s</p>
                          <p>Pit Lane: {stop.pit_lane_duration_seconds}s</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Strategy summary tag */}
              <div className="w-20 shrink-0 text-right">
                <Badge variant="outline" className="text-[11px] font-mono">
                  {(() => {
                    const stops = Math.max(0, driverStints.length - 1);
                    return `${stops} ${stops === 1 ? 'Stop' : 'Stops'}`;
                  })()}
                </Badge>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

