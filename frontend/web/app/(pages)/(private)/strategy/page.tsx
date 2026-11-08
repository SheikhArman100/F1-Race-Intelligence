'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { f1Api } from '@/lib/f1-client';
import { StintTimeline } from '@/components/strategy/StintTimeline';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Timer, ArrowRightLeft, Fuel, Activity, Trophy } from 'lucide-react';

export default function StrategyPage() {
  const sessionKey = 9159; // Monza 2024 (Italian GP)

  const { data: strategy, isLoading, error } = useQuery({
    queryKey: ['strategy', sessionKey],
    queryFn: () => f1Api.getSessionStrategy(sessionKey),
    staleTime: 60_000,
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border p-6 rounded-xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Tyre & Pit-Stop Intelligence</h1>
            <Badge variant="outline" className="text-xs uppercase bg-primary/10 text-primary border-primary/20">
              Phase 7
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Analysis of tyre compound degradation, stint lengths, stationary pit times, and strategic undercut/overcut deltas.
          </p>
        </div>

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

      {/* Key Strategy Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">Winning Strategy</CardTitle>
              <Trophy className="w-4 h-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-foreground">1-Stop Gamble</div>
            <p className="text-xs text-muted-foreground mt-1">
              Charles Leclerc (#16) ran 38 laps on Hard tyres to clinch victory against McLaren&apos;s 2-stop strategy.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">Fastest Pit Stop</CardTitle>
              <Timer className="w-4 h-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold font-mono text-emerald-500">2.20s</div>
            <p className="text-xs text-muted-foreground mt-1">
              Oscar Piastri (#81) - Lap 16 stationary stop (McLaren Pit Crew).
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">Pit Lane Loss Delta</CardTitle>
              <ArrowRightLeft className="w-4 h-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold font-mono">~23.1s</div>
            <p className="text-xs text-muted-foreground mt-1">
              Average pit lane transit delta at Monza (Speed limit 80 km/h).
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Stint Timeline */}
      {isLoading ? (
        <div className="h-[300px] flex items-center justify-center bg-card border border-border rounded-xl">
          <div className="text-center space-y-2">
            <Activity className="w-8 h-8 text-primary animate-spin mx-auto" />
            <p className="text-sm text-muted-foreground">Loading stint timeline and pit telemetry...</p>
          </div>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-destructive/10 border border-destructive/20 rounded-xl text-destructive">
          Failed to load tyre and pit strategy data. Ensure the backend container is running.
        </div>
      ) : strategy ? (
        <StintTimeline
          stints={strategy.stints || []}
          pitStops={strategy.pit_stops || []}
          totalRaceLaps={53}
        />
      ) : null}
    </div>
  );
}

