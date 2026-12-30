'use client';

import { use, useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { f1Api } from '@/lib/f1-client';
import { InteractiveCircuit } from '@/components/circuit/InteractiveCircuit';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Compass, MapPin, ExternalLink, Calendar, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function CircuitDetailPage({ params }: { params: Promise<{ circuitId: string }> }) {
  const resolvedParams = use(params);
  const circuitId = resolvedParams.circuitId;

  const { data: circuit, isLoading: loadingCircuit } = useQuery({
    queryKey: ['circuit-detail', circuitId],
    queryFn: () => f1Api.getCircuitById(circuitId),
  });

  const { data: layouts, isLoading: loadingLayouts } = useQuery({
    queryKey: ['circuit-layouts', circuitId],
    queryFn: () => f1Api.getCircuitLayouts(circuitId),
  });

  const [selectedLayoutId, setSelectedLayoutId] = useState<string | null>(null);

  useEffect(() => {
    if (layouts && layouts.length > 0 && !selectedLayoutId) {
      setSelectedLayoutId(layouts[0].layout_id);
    }
  }, [layouts, selectedLayoutId]);

  const { data: activeLayout, isLoading: loadingLayoutDetail } = useQuery({
    queryKey: ['layout-detail', selectedLayoutId],
    queryFn: () => (selectedLayoutId ? f1Api.getCircuitLayoutById(selectedLayoutId) : null),
    enabled: !!selectedLayoutId,
  });

  if (loadingCircuit) {
    return <div className="p-8 text-sm text-muted-foreground">Loading circuit details...</div>;
  }

  if (!circuit) {
    return (
      <div className="p-8 flex flex-col gap-4 items-start">
        <h2 className="text-xl font-bold">Circuit Not Found</h2>
        <Link href="/circuits" className="text-sm text-primary hover:underline flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> Back to circuits
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header Breadcrumb */}
      <div className="flex items-center gap-2">
        <Link href="/circuits" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition">
          <ArrowLeft className="h-3.5 w-3.5" /> Circuits
        </Link>
        <span className="text-xs text-muted-foreground">/</span>
        <span className="text-xs font-semibold text-foreground">{circuit.name}</span>
      </div>

      {/* Circuit Meta Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/50 pb-5">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight">{circuit.name}</h1>
            <Badge variant="outline" className="text-xs font-mono uppercase">
              {circuit.circuit_id}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 text-red-500" />
            <span>
              {circuit.locality}, {circuit.country}
            </span>
            {circuit.lat && circuit.lng && (
              <span className="text-xs font-mono bg-secondary/50 px-2 py-0.5 rounded">
                GPS: {circuit.lat.toFixed(4)}, {circuit.lng.toFixed(4)}
              </span>
            )}
          </div>
        </div>

        {circuit.url && (
          <a
            href={circuit.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-3 py-1.5 rounded-md bg-secondary hover:bg-secondary/80 font-medium inline-flex items-center gap-1.5 transition self-start md:self-auto"
          >
            Wikipedia Reference <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {/* Main Interactive Track Layout Section */}
      {activeLayout ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold">Interactive Track Geometry</h2>
              {layouts && layouts.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {layouts.map((l) => (
                    <button
                      key={l.layout_id}
                      onClick={() => setSelectedLayoutId(l.layout_id)}
                      className={`text-xs px-2.5 py-1 rounded-md transition ${
                        selectedLayoutId === l.layout_id
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {l.version_name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <InteractiveCircuit layout={activeLayout} />
        </div>
      ) : (
        <Card className="border border-border/50 bg-card/40">
          <CardContent className="p-12 text-center flex flex-col items-center gap-2">
            <Compass className="h-10 w-10 text-muted-foreground/40 mb-2" />
            <h3 className="font-semibold text-lg">No Vector Geometry Seeded Yet</h3>
            <p className="text-xs text-muted-foreground max-w-md">
              Vector layouts with turn coordinates and DRS zones are currently verified and loaded for Monza (`monza`) and Silverstone (`silverstone`).
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

