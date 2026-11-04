'use client';

import { useQuery } from '@tanstack/react-query';
import { f1Api } from '@/lib/f1-client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Compass, MapPin, ExternalLink } from 'lucide-react';

export default function CircuitsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['circuits-list'],
    queryFn: () => f1Api.getCircuits(100, 0),
  });

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Circuits & Venues</h1>
        <p className="text-sm text-muted-foreground">
          Historical and modern racing circuits tracked across Formula 1 history.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-full py-8 text-center text-muted-foreground">
            Loading circuits from database...
          </div>
        ) : (
          data?.data.map((circuit) => (
            <Card key={circuit.circuit_id} className="hover:border-primary/50 transition">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg font-bold">{circuit.name}</CardTitle>
                <Compass className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>
                    {circuit.locality}, {circuit.country}
                  </span>
                </div>
                {circuit.lat && circuit.lng && (
                  <div className="text-[11px] font-mono text-muted-foreground">
                    Coord: {circuit.lat.toFixed(4)}, {circuit.lng.toFixed(4)}
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-border/50">
                  <Badge variant="outline" className="text-[10px] font-mono uppercase">
                    {circuit.circuit_id}
                  </Badge>
                  {circuit.url && (
                    <a
                      href={circuit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                    >
                      Details <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

