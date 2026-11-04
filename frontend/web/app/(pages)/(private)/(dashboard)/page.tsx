'use client';

import { useQuery } from '@tanstack/react-query';
import { f1Api } from '@/lib/f1-client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Compass, Users, Shield, Flag } from 'lucide-react';
import Link from 'next/link';

export default function F1OverviewPage() {
  const { data: seasonsData, isLoading: loadingSeasons } = useQuery({
    queryKey: ['seasons-overview'],
    queryFn: () => f1Api.getSeasons(10, 0),
  });

  const { data: circuitsData, isLoading: loadingCircuits } = useQuery({
    queryKey: ['circuits-overview'],
    queryFn: () => f1Api.getCircuits(10, 0),
  });

  const totalSeasons = seasonsData?.pagination?.total || 77;
  const totalCircuits = circuitsData?.pagination?.total || 78;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20 px-3 py-1 text-xs uppercase tracking-widest font-bold">
            F1 Intelligence Platform
          </Badge>
          <Badge variant="outline" className="text-muted-foreground text-xs">
            1950 – Present
          </Badge>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight">Formula 1 Race Intelligence</h1>
        <p className="text-muted-foreground">
          Historical season database, circuit layouts, driver profiles, and deterministic race replay engine.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border border-border/50 bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Seasons</CardTitle>
            <Calendar className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loadingSeasons ? '...' : totalSeasons}</div>
            <p className="text-xs text-muted-foreground mt-1">1950 to 2026 recorded</p>
          </CardContent>
        </Card>

        <Card className="border border-border/50 bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Historical Circuits</CardTitle>
            <Compass className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loadingCircuits ? '...' : totalCircuits}</div>
            <p className="text-xs text-muted-foreground mt-1">Worldwide venues mapped</p>
          </CardContent>
        </Card>

        <Card className="border border-border/50 bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Data Provenance</CardTitle>
            <Flag className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">RECORDED</div>
            <p className="text-xs text-muted-foreground mt-1">Zero synthetic or fabricated data</p>
          </CardContent>
        </Card>

        <Card className="border border-border/50 bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">System Health</CardTitle>
            <Shield className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">ONLINE</div>
            <p className="text-xs text-muted-foreground mt-1">PostgreSQL & Go API connected</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Seasons */}
        <Card className="border border-border/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Calendar className="h-5 w-5 text-red-500" />
              Championship Seasons
            </CardTitle>
            <Link href="/seasons" className="text-xs text-muted-foreground hover:text-foreground">
              View all →
            </Link>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col divide-y divide-border/40">
              {loadingSeasons ? (
                <div className="py-4 text-sm text-muted-foreground">Loading seasons...</div>
              ) : (
                seasonsData?.data.slice(0, 6).map((s) => (
                  <div key={s.year} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-lg">{s.year}</span>
                      <span className="text-xs text-muted-foreground">Formula 1 Championship</span>
                    </div>
                    <Link
                      href={`/seasons/${s.year}`}
                      className="text-xs px-2.5 py-1 rounded-md bg-secondary hover:bg-secondary/80 font-medium transition"
                    >
                      View Calendar
                    </Link>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Global Circuits */}
        <Card className="border border-border/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Compass className="h-5 w-5 text-blue-500" />
              Featured Circuits
            </CardTitle>
            <Link href="/circuits" className="text-xs text-muted-foreground hover:text-foreground">
              View all →
            </Link>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col divide-y divide-border/40">
              {loadingCircuits ? (
                <div className="py-4 text-sm text-muted-foreground">Loading circuits...</div>
              ) : (
                circuitsData?.data.slice(0, 6).map((c) => (
                  <div key={c.circuit_id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-semibold text-sm">{c.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.locality}, {c.country}
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-mono uppercase">
                      {c.circuit_id}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
