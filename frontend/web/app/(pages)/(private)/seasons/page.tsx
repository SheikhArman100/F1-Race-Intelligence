'use client';

import { useQuery } from '@tanstack/react-query';
import { f1Api } from '@/lib/f1-client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export default function SeasonsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['seasons-list'],
    queryFn: () => f1Api.getSeasons(100, 0),
  });

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">F1 Championship Seasons</h1>
        <p className="text-sm text-muted-foreground">
          Historical seasons dating back to the inaugural 1950 World Championship.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {isLoading ? (
          <div className="col-span-full py-8 text-center text-muted-foreground">
            Loading historical seasons from database...
          </div>
        ) : (
          data?.data.map((season) => (
            <Card key={season.year} className="hover:border-primary/50 transition">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xl font-bold">{season.year}</CardTitle>
                <Calendar className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="text-xs text-muted-foreground">FIA Formula One World Championship</div>
                <div className="flex items-center justify-between pt-2 border-t border-border/50">
                  <Badge variant="outline" className="text-[10px]">
                    RECORDED
                  </Badge>
                  {season.url && (
                    <a
                      href={season.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                    >
                      Wiki <ExternalLink className="h-3 w-3" />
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

