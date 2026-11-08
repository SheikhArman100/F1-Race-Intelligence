'use client';

import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { f1Api } from '@/lib/f1-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { EventEnvelope } from '@/types/f1';
import { Radio, Activity, CheckCircle2, Send, Cpu, Layers } from 'lucide-react';

export default function StreamingPage() {
  const [publishedEvents, setPublishedEvents] = useState<EventEnvelope[]>([]);

  // Query Kafka Topics from backend API
  const { data: topics, isLoading, refetch } = useQuery({
    queryKey: ['streaming-topics'],
    queryFn: () => f1Api.getStreamingTopics(),
    refetchInterval: 10_000,
  });

  // Test event publishing mutation
  const publishMutation = useMutation({
    mutationFn: () => f1Api.publishTestEvent(),
    onSuccess: (newEvent) => {
      setPublishedEvents((prev) => [newEvent, ...prev.slice(0, 9)]);
    },
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border p-6 rounded-xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Kafka Event Infrastructure</h1>
            <Badge variant="outline" className="text-xs uppercase bg-primary/10 text-primary border-primary/20">
              Phase 8 (Milestone R3)
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Distributed event streaming backbone powered by Apache Kafka KRaft mode for high-throughput F1 telemetry and race replay events.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-muted/40 px-4 py-2.5 rounded-lg border border-border text-xs">
          <div>
            <span className="text-muted-foreground block">Broker Mode</span>
            <span className="font-semibold text-foreground">KRaft (No ZooKeeper)</span>
          </div>
          <div className="h-6 w-px bg-border" />
          <div>
            <span className="text-muted-foreground block">Cluster Port</span>
            <span className="font-mono font-semibold text-foreground">9092</span>
          </div>
        </div>
      </div>

      {/* Cluster Status KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">Cluster Health</CardTitle>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-emerald-500">HEALTHY</div>
            <p className="text-xs text-muted-foreground mt-1">
              Broker 1 active with auto-topic creation and idempotent deduplication.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">Managed Topics</CardTitle>
              <Layers className="w-4 h-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold font-mono">
              {topics ? topics.filter((t) => t.status === 'READY').length : 0} / 7
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Dedicated topics for telemetry, positions, laps, and race replay.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-semibold uppercase text-muted-foreground">Diagnostic Producer</CardTitle>
              <Cpu className="w-4 h-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              size="sm"
              disabled={publishMutation.isPending}
              onClick={() => publishMutation.mutate()}
              className="w-full text-xs font-semibold gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              {publishMutation.isPending ? 'Publishing...' : 'Emit Diagnostic Event'}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Topics Grid */}
      <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border/50">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-base">Active Event Topics</h3>
          </div>
          <Button variant="ghost" size="sm" onClick={() => refetch()} className="text-xs">
            Refresh Status
          </Button>
        </div>

        {isLoading ? (
          <div className="h-40 flex items-center justify-center">
            <Activity className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : topics && topics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {topics.map((topic) => (
              <div
                key={topic.name}
                className="p-3.5 rounded-lg border border-border/60 bg-muted/20 flex items-center justify-between"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-foreground block">{topic.name}</span>
                  <span className="text-[11px] text-muted-foreground">{topic.partitions} partitions</span>
                </div>
                <Badge
                  variant="outline"
                  className={`text-[10px] font-mono ${
                    topic.status === 'READY'
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                      : 'bg-destructive/10 text-destructive'
                  }`}
                >
                  {topic.status}
                </Badge>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Live Event Stream Log */}
      {publishedEvents.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-border/50">
            <Activity className="w-4 h-4 text-emerald-500" />
            <h3 className="font-bold text-sm">Recently Emitted Event Envelopes</h3>
          </div>
          <div className="space-y-2">
            {publishedEvents.map((evt) => (
              <div
                key={evt.event_id}
                className="p-3 rounded-lg bg-background border border-border font-mono text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                  <span>ID: {evt.event_id}</span>
                  <span>{new Date(evt.timestamp).toLocaleTimeString()}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-primary font-semibold">{evt.event_type}</span>
                  <Badge variant="outline" className="text-[9px]">
                    v{evt.version}
                  </Badge>
                  <span className="text-emerald-500 text-[11px] uppercase">{evt.data_provenance}</span>
                </div>
                <div className="text-muted-foreground text-[11px] truncate">
                  Payload: {JSON.stringify(evt.payload)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

