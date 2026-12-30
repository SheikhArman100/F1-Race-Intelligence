'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { TelemetryComparison, TelemetryPoint } from '@/types/f1';
import { Badge } from '@/components/ui/badge';
import { Activity, Gauge, Zap } from 'lucide-react';

interface TelemetryChartProps {
  comparison: TelemetryComparison;
  driver1Name?: string;
  driver2Name?: string;
  onHoverSample?: (sample: { index: number; total: number; speed?: number | null } | null) => void;
}

export function TelemetryChart({
  comparison,
  driver1Name = 'Driver 1',
  driver2Name = 'Driver 2',
  onHoverSample,
}: TelemetryChartProps) {
  const [activeMetric, setActiveMetric] = useState<'speed' | 'throttle' | 'brake' | 'gear' | 'rpm'>('speed');

  const {
    driver1_telemetry = [],
    driver2_telemetry = [],
    driver1_number,
    driver2_number,
    max_speed_driver1,
    max_speed_driver2,
    delta_speed_avg,
    lap_number
  } = comparison;

  // Merge telemetry points on common index/timestamp for comparative visualization
  const maxLength = Math.max(driver1_telemetry.length, driver2_telemetry.length);
  const chartData = Array.from({ length: maxLength }).map((_, index) => {
    const p1: TelemetryPoint | undefined = driver1_telemetry[index];
    const p2: TelemetryPoint | undefined = driver2_telemetry[index];

    return {
      index,
      sampleTime: p1?.recorded_at ? new Date(p1.recorded_at).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit', fractionalSecondDigits: 1 }) : `${index}`,
      d1_speed: p1?.speed ?? null,
      d2_speed: p2?.speed ?? null,
      d1_throttle: p1?.throttle ?? null,
      d2_throttle: p2?.throttle ?? null,
      d1_brake: (p1?.brake ?? 0) > 0 ? 100 : 0,
      d2_brake: (p2?.brake ?? 0) > 0 ? 100 : 0,
      d1_gear: p1?.gear ?? null,
      d2_gear: p2?.gear ?? null,
      d1_rpm: p1?.rpm ?? null,
      d2_rpm: p2?.rpm ?? null,
      speed_delta: (p1 && p2) ? p1.speed - p2.speed : 0,
    };
  });

  return (
    <div className="bg-card border border-border rounded-xl p-6 shadow-sm space-y-6">
      {/* Header & Stats Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border/50">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold tracking-tight">Lap {lap_number} Telemetry Overlay</h3>
            <Badge variant="outline" className="text-xs font-mono uppercase bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
              RECORDED (OpenF1 3.7Hz)
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Comparing #{driver1_number} ({driver1Name}) vs #{driver2_number} ({driver2Name})
          </p>
        </div>

        {/* Metric Badges */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
            <Gauge className="w-4 h-4" />
            <span className="font-semibold">#{driver1_number}: {max_speed_driver1} km/h max</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-500 text-sm">
            <Gauge className="w-4 h-4" />
            <span className="font-semibold">#{driver2_number}: {max_speed_driver2} km/h max</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 text-sm">
            <Zap className="w-4 h-4" />
            <span className="font-semibold">&Delta; {delta_speed_avg > 0 ? `+${delta_speed_avg}` : delta_speed_avg} km/h avg</span>
          </div>
        </div>
      </div>

      {/* Metric Selector Tabs */}
      <div className="flex items-center gap-2 bg-muted/40 p-1.5 rounded-lg w-fit border border-border">
        {(['speed', 'throttle', 'brake', 'gear', 'rpm'] as const).map((metric) => (
          <button
            key={metric}
            onClick={() => setActiveMetric(metric)}
            className={`px-3 py-1 text-xs font-medium uppercase rounded-md transition-all ${
              activeMetric === metric
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            {metric}
          </button>
        ))}
      </div>

      {/* Main Chart Area */}
      <div className="h-[360px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            syncId="telemetry-sync"
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            onMouseMove={(state: { activeTooltipIndex?: number }) => {
              const idx = state?.activeTooltipIndex;
              if (typeof idx === 'number' && idx >= 0 && idx < chartData.length) {
                onHoverSample?.({
                  index: idx,
                  total: chartData.length,
                  speed: chartData[idx]?.d1_speed,
                });
              }
            }}
            onMouseLeave={() => onHoverSample?.(null)}
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis dataKey="sampleTime" tick={{ fontSize: 11 }} minTickGap={40} />
            <YAxis
              domain={
                activeMetric === 'speed' ? [50, 360] :
                activeMetric === 'throttle' ? [0, 105] :
                activeMetric === 'brake' ? [0, 100] :
                activeMetric === 'gear' ? [1, 8] :
                [8000, 13000]
              }
              tick={{ fontSize: 11 }}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-popover text-popover-foreground border border-border p-3 rounded-lg shadow-lg text-xs space-y-1">
                      <p className="font-semibold text-foreground">{payload[0]?.payload?.sampleTime}</p>
                      <p className="text-red-500 font-medium">
                        #{driver1_number} ({driver1Name}): {payload[0]?.value} {activeMetric === 'speed' ? 'km/h' : activeMetric === 'rpm' ? 'RPM' : '%'}
                      </p>
                      {payload[1] && (
                        <p className="text-blue-500 font-medium">
                          #{driver2_number} ({driver2Name}): {payload[1]?.value} {activeMetric === 'speed' ? 'km/h' : activeMetric === 'rpm' ? 'RPM' : '%'}
                        </p>
                      )}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey={`d1_${activeMetric}`}
              name={`#${driver1_number} (${driver1Name})`}
              stroke="#ef4444"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey={`d2_${activeMetric}`}
              name={`#${driver2_number} (${driver2Name})`}
              stroke="#3b82f6"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Speed Delta Differential Mini Chart */}
      {activeMetric === 'speed' && (
        <div className="pt-4 border-t border-border/50">
          <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            <Activity className="w-3.5 h-3.5 text-amber-500" />
            <span>Speed Delta Trace (Driver 1 &minus; Driver 2 km/h)</span>
          </div>
          <div className="h-[120px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                syncId="telemetry-sync"
                margin={{ top: 5, right: 30, left: 0, bottom: 0 }}
                onMouseMove={(state: { activeTooltipIndex?: number }) => {
                  const idx = state?.activeTooltipIndex;
                  if (typeof idx === 'number' && idx >= 0 && idx < chartData.length) {
                    onHoverSample?.({
                      index: idx,
                      total: chartData.length,
                      speed: chartData[idx]?.d1_speed,
                    });
                  }
                }}
                onMouseLeave={() => onHoverSample?.(null)}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                <XAxis dataKey="sampleTime" hide />
                <YAxis domain={[-30, 30]} tick={{ fontSize: 10 }} />
                <Tooltip
                  formatter={(val: any) => [`${val} km/h`, 'Speed Delta']}
                  labelFormatter={(idx: any) => `Sample ${idx}`}
                />
                <Line
                  type="monotone"
                  dataKey="speed_delta"
                  name="Speed Delta (km/h)"
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

