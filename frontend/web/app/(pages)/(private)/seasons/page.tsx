'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { f1Api } from '@/lib/f1-client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Calendar,
  ExternalLink,
  Search,
  Flag,
  MapPin,
  Clock,
  Layers,
  ChevronRight,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import { Race } from '@/types/f1';

export default function SeasonsPage() {
  const [search, setSearch] = useState('');
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);

  const {
    data: seasonsData,
    isLoading: isSeasonsLoading,
    error: seasonsError,
    refetch: refetchSeasons,
  } = useQuery({
    queryKey: ['seasons-list'],
    queryFn: () => f1Api.getSeasons(100, 0),
  });

  const {
    data: racesData,
    isLoading: isRacesLoading,
    error: racesError,
  } = useQuery({
    queryKey: ['season-races', selectedSeason],
    queryFn: () => (selectedSeason ? f1Api.getSeasonRaces(selectedSeason) : Promise.resolve([])),
    enabled: !!selectedSeason,
  });

  const seasons = seasonsData?.data ?? [];
  const filteredSeasons = seasons.filter((s) =>
    s.year.toString().includes(search.trim())
  );

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">F1 Championship Seasons</h1>
          <p className="text-sm text-muted-foreground">
            Complete FIA Formula One World Championship archive spanning 1950 to 2026.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by year (e.g. 2024)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-card border-border"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetchSeasons()}
            title="Refresh database seasons"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {isSeasonsLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
          <p className="text-sm font-medium">Loading championship seasons from PostgreSQL...</p>
        </div>
      ) : seasonsError ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-center border border-destructive/20 rounded-lg bg-destructive/5 p-6">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <h3 className="font-semibold text-lg">Failed to retrieve seasons</h3>
          <p className="text-sm text-muted-foreground max-w-md">
            Unable to communicate with the historical backend API service. Please verify that the backend container is running.
          </p>
          <Button onClick={() => refetchSeasons()} variant="outline" size="sm">
            Try Again
          </Button>
        </div>
      ) : filteredSeasons.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 border rounded-lg border-dashed text-center">
          <Calendar className="h-10 w-10 text-muted-foreground/50 mb-2" />
          <p className="font-medium">No matching seasons found</p>
          <p className="text-xs text-muted-foreground">Try clearing your search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredSeasons.map((season) => (
            <Card
              key={season.year}
              className="group hover:border-primary/50 transition-all shadow-sm hover:shadow-md flex flex-col justify-between cursor-pointer"
              onClick={() => setSelectedSeason(season.year)}
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-md bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                    {season.year.toString().slice(-2)}
                  </div>
                  <div>
                    <CardTitle className="text-lg font-bold">{season.year}</CardTitle>
                    <div className="text-[11px] text-muted-foreground">FIA Formula 1</div>
                  </div>
                </div>
                <Calendar className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </CardHeader>

              <CardContent className="flex flex-col gap-3 pt-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Round Schedule</span>
                  <span className="flex items-center text-primary font-medium group-hover:translate-x-0.5 transition-transform">
                    View Races <ChevronRight className="h-3 w-3 ml-0.5" />
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/50">
                  <Badge variant="outline" className="text-[10px] tracking-wide">
                    RECORDED
                  </Badge>
                  {season.url && (
                    <a
                      href={season.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 hover:underline"
                    >
                      Wikipedia <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Season Races Modal */}
      <Dialog open={selectedSeason !== null} onOpenChange={(open) => !open && setSelectedSeason(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="font-mono text-xs">
                {selectedSeason}
              </Badge>
              <DialogTitle className="text-xl">
                {selectedSeason} Grand Prix Calendar
              </DialogTitle>
            </div>
            <DialogDescription>
              Rounds and verified Grand Prix schedule for the {selectedSeason} Formula 1 championship.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-3">
            {isRacesLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
                <p className="text-xs">Loading race rounds...</p>
              </div>
            ) : racesError ? (
              <div className="p-4 rounded-md border border-destructive/20 bg-destructive/5 text-center text-sm text-destructive">
                Failed to load race rounds for this season.
              </div>
            ) : !racesData || racesData.length === 0 ? (
              <div className="p-8 text-center border border-dashed rounded-lg">
                <Flag className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                <p className="text-sm font-medium">No recorded race rounds found</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Individual race sessions for season {selectedSeason} have not yet been imported or occurred.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {racesData.map((race: Race) => (
                  <div
                    key={race.race_id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-muted/40 px-3 rounded-md transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-xs shrink-0 mt-0.5">
                        R{race.round}
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm leading-tight flex items-center gap-2">
                          {race.name}
                          {race.circuit?.country && (
                            <Badge variant="outline" className="text-[10px] font-normal py-0">
                              {race.circuit.country}
                            </Badge>
                          )}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                          {race.circuit?.name && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> {race.circuit.name}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {race.race_date}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {race.circuit_id && (
                        <Link href={`/circuits/${race.circuit_id}`}>
                          <Button size="sm" variant="ghost" className="h-8 text-xs gap-1">
                            <Layers className="h-3.5 w-3.5" /> Circuit
                          </Button>
                        </Link>
                      )}
                      {race.url && (
                        <a
                          href={race.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-muted-foreground hover:text-foreground p-1"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

