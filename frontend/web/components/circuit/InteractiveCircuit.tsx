'use client';

import React, { useState } from 'react';
import { CircuitLayout, CircuitPoint } from '@/types/f1';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ZoomIn, ZoomOut, RotateCcw, Flag, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface InteractiveCircuitProps {
  layout: CircuitLayout;
}

export function InteractiveCircuit({ layout }: InteractiveCircuitProps) {
  const [zoom, setZoom] = useState(1);
  const [activePoint, setActivePoint] = useState<CircuitPoint | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<CircuitPoint | null>(null);
  const [filterType, setFilterType] = useState<string>('ALL');

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.25, 2.5));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.25, 0.75));
  const handleReset = () => {
    setZoom(1);
    setActivePoint(null);
  };

  const points = layout.points || [];
  const filteredPoints = filterType === 'ALL'
    ? points
    : points.filter((p) => p.point_type === filterType);

  const getMarkerColor = (point: CircuitPoint) => {
    switch (point.point_type) {
      case 'CORNER':
        return 'fill-red-500 stroke-red-200';
      case 'START_FINISH':
        return 'fill-amber-400 stroke-amber-100';
      case 'DRS_ACTIVATION':
        return 'fill-emerald-400 stroke-emerald-100';
      case 'SECTOR_SPLIT':
        return 'fill-blue-400 stroke-blue-100';
      default:
        return 'fill-gray-400 stroke-gray-100';
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Controls & Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card/60 p-3 rounded-lg border border-border/40 backdrop-blur-sm">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            size="sm"
            variant={filterType === 'ALL' ? 'primary' : 'outline'}
            className="text-xs h-7 px-2.5"
            onClick={() => setFilterType('ALL')}
          >
            All Milestones
          </Button>
          <Button
            size="sm"
            variant={filterType === 'CORNER' ? 'primary' : 'outline'}
            className="text-xs h-7 px-2.5"
            onClick={() => setFilterType('CORNER')}
          >
            Corners ({points.filter((p) => p.point_type === 'CORNER').length})
          </Button>
          <Button
            size="sm"
            variant={filterType === 'DRS_ACTIVATION' ? 'primary' : 'outline'}
            className="text-xs h-7 px-2.5"
            onClick={() => setFilterType('DRS_ACTIVATION')}
          >
            DRS Zones ({points.filter((p) => p.point_type === 'DRS_ACTIVATION').length})
          </Button>
          <Button
            size="sm"
            variant={filterType === 'SECTOR_SPLIT' ? 'primary' : 'outline'}
            className="text-xs h-7 px-2.5"
            onClick={() => setFilterType('SECTOR_SPLIT')}
          >
            Sectors
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleZoomOut} title="Zoom Out">
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="text-[11px] font-mono px-1.5 text-muted-foreground">{Math.round(zoom * 100)}%</span>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleZoomIn} title="Zoom In">
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleReset} title="Reset View">
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* SVG Circuit Canvas */}
      <div className="relative w-full aspect-[16/10] bg-zinc-950 rounded-xl border border-border/50 overflow-hidden flex items-center justify-center shadow-inner">
        {/* Track watermark */}
        <div className="absolute top-4 left-4 z-10 flex flex-col gap-1 pointer-events-none">
          <span className="text-sm font-bold tracking-tight text-white/90">{layout.version_name}</span>
          <span className="text-xs font-mono text-zinc-400">
            {layout.track_length_meters.toLocaleString()}m · {layout.corners_count} Turns · {layout.drs_zones_count} DRS Zones
          </span>
        </div>

        {/* Provenance Badge */}
        <div className="absolute top-4 right-4 z-10">
          <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-mono">
            {layout.provenance} GEOMETRY
          </Badge>
        </div>

        {/* Interactive SVG */}
        <div
          className="w-full h-full p-8 transition-transform duration-200 ease-out flex items-center justify-center cursor-crosshair"
          style={{ transform: `scale(${zoom})` }}
        >
          <svg
            viewBox={layout.svg_viewbox}
            className="w-full h-full max-h-[500px] overflow-visible drop-shadow-[0_0_20px_rgba(239,68,68,0.15)]"
          >
            <defs>
              <linearGradient id="trackGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ef4444" />
                <stop offset="50%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#ef4444" />
              </linearGradient>
              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Pit lane (if mapped) */}
            {layout.pit_lane_path_svg && (
              <path
                d={layout.pit_lane_path_svg}
                fill="none"
                stroke="#71717a"
                strokeWidth="4"
                strokeDasharray="6 4"
                strokeLinecap="round"
                className="opacity-70"
              />
            )}

            {/* Main Racing Line / Track Border */}
            <path
              d={layout.track_path_svg}
              fill="none"
              stroke="#27272a"
              strokeWidth="18"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={layout.track_path_svg}
              fill="none"
              stroke="url(#trackGradient)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Interactive Milestone Markers (Corners, DRS, Sectors) */}
            {filteredPoints.map((point) => {
              const isSelected = activePoint?.id === point.id;
              const isHovered = hoveredPoint?.id === point.id;

              return (
                <g
                  key={point.id}
                  transform={`translate(${point.x}, ${point.y})`}
                  className="cursor-pointer transition-all duration-150"
                  onClick={() => setActivePoint(point)}
                  onMouseEnter={() => setHoveredPoint(point)}
                  onMouseLeave={() => setHoveredPoint(null)}
                >
                  <circle
                    r={isSelected || isHovered ? 12 : 7}
                    className={`${getMarkerColor(point)} stroke-2 transition-all duration-150`}
                  />
                  {point.number && (
                    <text
                      textAnchor="middle"
                      dy="3.5"
                      className="text-[9px] font-bold font-mono fill-zinc-950 select-none pointer-events-none"
                    >
                      {point.number}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Floating Tooltip on Hover */}
        {hoveredPoint && !activePoint && (
          <div
            className="absolute bottom-4 left-4 z-20 bg-zinc-900/90 text-white px-3 py-1.5 rounded-md border border-zinc-700 text-xs shadow-lg backdrop-blur-md flex items-center gap-2 pointer-events-none"
          >
            <span className="font-semibold">{hoveredPoint.name}</span>
            <Badge variant="outline" className="text-[9px] py-0">
              {hoveredPoint.point_type}
            </Badge>
          </div>
        )}
      </div>

      {/* Selected Marker Detail Card */}
      {activePoint && (
        <Card className="border border-primary/40 bg-card/60 backdrop-blur-sm animate-in fade-in-50 duration-200">
          <CardContent className="p-4 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                {activePoint.number || <Flag className="h-4 w-4" />}
              </div>
              <div>
                <h4 className="font-bold text-sm text-foreground">{activePoint.name}</h4>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                  <span>Type: {activePoint.point_type}</span>
                  {activePoint.sector && <span>· Sector {activePoint.sector}</span>}
                  <span>· Canvas: ({activePoint.x}, {activePoint.y})</span>
                </div>
              </div>
            </div>

            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => setActivePoint(null)}>
              Dismiss
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Attribution Note */}
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Info className="h-3.5 w-3.5 text-muted-foreground" />
        <span>Source: {layout.source_attribution}. Vector paths conform to true track layout.</span>
      </div>
    </div>
  );
}

