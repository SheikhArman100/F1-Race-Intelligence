'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { f1Api } from '@/lib/f1-client';
import { CircuitPoint } from '@/types/f1';
import { getDriverLivery } from '@/lib/f1-colors';

export interface TrackCarMarker {
  driverNumber: number;
  driverCode: string;
  position: number;
  /** Normalized 0..1 position along the circuit lap */
  progress: number;
  inPit?: boolean;
  speedKmh?: number;
  isSelected?: boolean;
}

interface AnimatedTrackMapProps {
  layoutId?: string;
  cars?: TrackCarMarker[];
  onSelectDriver?: (driverCode: string) => void;
  /** Normalized 0..1 lap progress for telemetry hover sync */
  cursorProgress?: number | null;
  cursorLabel?: string;
  className?: string;
}

const MONZA_FALLBACK_PATH =
  'M 180 500 L 780 500 C 820 500 850 480 870 440 C 890 400 870 340 830 300 L 720 220 C 700 205 680 205 660 215 L 590 260 C 575 270 555 265 545 250 L 515 205 C 505 190 485 185 470 195 L 390 250 C 375 260 355 255 345 240 L 310 180 C 290 140 240 130 200 160 L 150 205 C 100 250 110 330 140 370 L 170 410 C 185 430 185 470 180 500 Z';
const MONZA_FALLBACK_PIT = 'M 185 524 L 775 524';

export function AnimatedTrackMap({
  layoutId = 'monza-current',
  cars = [],
  onSelectDriver,
  cursorProgress = null,
  cursorLabel,
  className = '',
}: AnimatedTrackMapProps) {
  const uid = useId().replace(/:/g, '');
  const pathRef = useRef<SVGPathElement | null>(null);
  const [totalLength, setTotalLength] = useState<number>(0);

  const { data: layout } = useQuery({
    queryKey: ['circuit-layout', layoutId],
    queryFn: () => f1Api.getCircuitLayoutById(layoutId),
    staleTime: Infinity,
  });

  const trackPath = layout?.track_path_svg || MONZA_FALLBACK_PATH;
  const pitPath = layout?.pit_lane_path_svg || MONZA_FALLBACK_PIT;
  const viewBox = layout?.svg_viewbox || '0 0 1000 600';
  const points: CircuitPoint[] = layout?.points ?? [];

  useEffect(() => {
    if (pathRef.current) {
      try {
        const len = pathRef.current.getTotalLength();
        if (len > 0) setTotalLength(len);
      } catch {
        // Ignore SVG measurement errors in non-DOM environments
      }
    }
  }, [trackPath]);

  const getPointAndAngle = (progress: number) => {
    if (!pathRef.current || totalLength <= 0) {
      return { x: 350, y: 500, angle: 0 };
    }
    const normalized = ((progress % 1) + 1) % 1;
    const dist = normalized * totalLength;
    const aheadDist = (dist + 4) % totalLength;
    const p1 = pathRef.current.getPointAtLength(dist);
    const p2 = pathRef.current.getPointAtLength(aheadDist);
    const angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
    return { x: p1.x, y: p1.y, angle };
  };

  const carPositions = useMemo(() => {
    return cars.map((car) => {
      const { x, y, angle } = getPointAndAngle(car.progress);
      const livery = getDriverLivery(car.driverCode);
      return {
        ...car,
        x,
        y: car.inPit ? y + 22 : y,
        angle,
        color: livery.hex,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cars, totalLength]);

  const cursorPoint = useMemo(() => {
    if (cursorProgress === null || cursorProgress === undefined || totalLength <= 0) return null;
    const { x, y, angle } = getPointAndAngle(cursorProgress);
    let nearest: CircuitPoint | null = null;
    let minDist = Infinity;
    for (const p of points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < minDist) {
        minDist = d;
        nearest = p;
      }
    }
    return { x, y, angle, nearest: minDist < 120 ? nearest : null };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursorProgress, totalLength, points]);

  const drsPoints = points.filter((p) => p.point_type === 'DRS_ACTIVATION');
  const startFinish = points.find((p) => p.point_type === 'START_FINISH');
  const corners = points.filter((p) => p.point_type === 'CORNER');

  return (
    <div className={`flex flex-col gap-2.5 ${className}`}>
      {cursorPoint?.nearest && (
        <div className="flex items-center justify-between text-xs px-3 py-1.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-medium">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            {cursorPoint.nearest.name}
          </span>
          <span className="font-mono text-[11px]">
            {cursorPoint.nearest.sector ? `Sector ${cursorPoint.nearest.sector}` : 'Track Marker'}
          </span>
        </div>
      )}

      <div className="relative w-full rounded-xl bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-center p-2 overflow-hidden">
        <svg viewBox={viewBox} className="w-full h-auto max-h-[290px] select-none">
          <defs>
            {/* Telemetry Radar Grid */}
            <pattern id={`grid-${uid}`} width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#1e293b"
                strokeWidth="1"
                opacity="0.55"
              />
            </pattern>

            {/* Radial Pit-Wall Glow */}
            <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>

            {/* Checkered S/F Pattern */}
            <pattern id={`sf-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="4" height="4" fill="#ffffff" />
              <rect x="4" width="4" height="4" fill="#0f172a" />
              <rect y="4" width="4" height="4" fill="#0f172a" />
              <rect x="4" y="4" width="4" height="4" fill="#ffffff" />
            </pattern>

            <filter id={`car-shadow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.85" />
            </filter>
          </defs>

          {/* Radar Backdrop */}
          <rect width="1000" height="600" fill={`url(#glow-${uid})`} />
          <rect width="1000" height="600" fill={`url(#grid-${uid})`} />

          {/* Pit Lane Tarmac */}
          {pitPath && (
            <>
              <path
                d={pitPath}
                fill="none"
                stroke="#1e293b"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d={pitPath}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.5"
                strokeDasharray="8 6"
                strokeLinecap="round"
                opacity={0.85}
              />
            </>
          )}

          {/* Outer Track Shoulder / Kerb */}
          <path
            d={trackPath}
            fill="none"
            stroke="#475569"
            strokeWidth="28"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.45}
          />

          {/* Red/White Apex Kerb Accents */}
          <path
            d={trackPath}
            fill="none"
            stroke="#dc2626"
            strokeWidth="24"
            strokeDasharray="10 18"
            strokeLinecap="butt"
            strokeLinejoin="round"
            opacity={0.35}
          />

          {/* Main Asphalt Tarmac */}
          <path
            ref={pathRef}
            d={trackPath}
            fill="none"
            stroke="#1e293b"
            strokeWidth="20"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Subtle Inner Racing Line */}
          <path
            d={trackPath}
            fill="none"
            stroke="#64748b"
            strokeWidth="1.5"
            strokeDasharray="6 6"
            opacity={0.5}
          />

          {/* Sector Colored Segments along Racing Line */}
          {totalLength > 0 && (
            <>
              <path
                d={trackPath}
                fill="none"
                stroke="#ef4444"
                strokeWidth="3"
                strokeDasharray={`${totalLength * 0.33} ${totalLength}`}
                strokeDashoffset={0}
                opacity={0.75}
              />
              <path
                d={trackPath}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3"
                strokeDasharray={`${totalLength * 0.34} ${totalLength}`}
                strokeDashoffset={-totalLength * 0.33}
                opacity={0.75}
              />
              <path
                d={trackPath}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="3"
                strokeDasharray={`${totalLength * 0.33} ${totalLength}`}
                strokeDashoffset={-totalLength * 0.67}
                opacity={0.75}
              />
            </>
          )}

          {/* Subtle Corner Numbers */}
          {corners
            .filter((_, idx) => idx % 2 === 0)
            .map((corner) => (
              <g key={corner.id} opacity={0.7}>
                <circle cx={corner.x} cy={corner.y} r="9" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
                <text
                  x={corner.x}
                  y={corner.y + 3.5}
                  fill="#cbd5e1"
                  fontSize="10"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  {corner.number}
                </text>
              </g>
            ))}

          {/* DRS Activation Zones */}
          {drsPoints.map((drs) => (
            <g key={drs.id}>
              <circle cx={drs.x} cy={drs.y} r="13" fill="#10b981" opacity={0.18} />
              <rect
                x={drs.x - 18}
                y={drs.y - 30}
                width="36"
                height="16"
                rx="4"
                fill="#064e3b"
                stroke="#10b981"
                strokeWidth="1"
              />
              <text
                x={drs.x}
                y={drs.y - 18.5}
                fill="#34d399"
                fontSize="10"
                fontWeight="bold"
                textAnchor="middle"
              >
                DRS
              </text>
            </g>
          ))}

          {/* Checkered Start / Finish Line */}
          {startFinish && (
            <g>
              <rect
                x={startFinish.x - 5}
                y={startFinish.y - 14}
                width="10"
                height="28"
                fill={`url(#sf-${uid})`}
                stroke="#f59e0b"
                strokeWidth="1.5"
              />
              <text
                x={startFinish.x}
                y={startFinish.y + 30}
                fill="#fbbf24"
                fontSize="11"
                fontWeight="bold"
                textAnchor="middle"
              >
                START/FINISH
              </text>
            </g>
          )}

          {/* Telemetry Hover Cursor */}
          {cursorPoint && (
            <g
              style={{
                transform: `translate(${cursorPoint.x}px, ${cursorPoint.y}px)`,
              }}
            >
              <circle r="22" fill="#f59e0b" opacity={0.22} className="animate-ping" />
              <g style={{ transform: `rotate(${cursorPoint.angle}deg)` }}>
                {/* Directional F1 Cursor Silhouette */}
                <polygon
                  points="14,0 -10,-7 -6,0 -10,7"
                  fill="#f59e0b"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              </g>
              {cursorLabel && (
                <g transform="translate(0, -26)">
                  <rect
                    x="-36"
                    y="-12"
                    width="72"
                    height="18"
                    rx="4"
                    fill="#0f172a"
                    stroke="#f59e0b"
                    strokeWidth="1.2"
                  />
                  <text
                    y="1"
                    fill="#fbbf24"
                    fontSize="11"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {cursorLabel}
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Animated F1 Car Silhouettes + Broadcast Timing Tags */}
          {carPositions.map((car) => (
            <g
              key={car.driverNumber}
              onClick={() => onSelectDriver?.(car.driverCode)}
              filter={`url(#car-shadow-${uid})`}
              style={{
                transform: `translate(${car.x}px, ${car.y}px)`,
                transition: 'transform 450ms linear',
                cursor: onSelectDriver ? 'pointer' : 'default',
              }}
            >
              {car.isSelected && (
                <circle r="20" fill={car.color} opacity={0.28} className="animate-ping" />
              )}

              {/* Oriented Top-Down F1 Car Silhouette */}
              <g style={{ transform: `rotate(${car.angle}deg)` }}>
                {/* Front Wing */}
                <rect x="8" y="-7" width="3.5" height="14" rx="1" fill={car.color} />
                {/* Nose & Chassis */}
                <path
                  d="M -11 -4.5 L 2 -4.5 L 10 -2 L 10 2 L 2 4.5 L -11 4.5 Z"
                  fill={car.color}
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
                {/* Cockpit / Halo */}
                <ellipse cx="0" cy="0" rx="3.2" ry="1.8" fill="#0f172a" />
                {/* Rear Wing */}
                <rect x="-12.5" y="-6.5" width="3" height="13" rx="1" fill={car.color} />
              </g>

              {/* Broadcast Driver Tag */}
              <g transform="translate(0, -18)">
                <rect
                  x="-23"
                  y="-11"
                  width="46"
                  height="15"
                  rx="3.5"
                  fill="#0f172a"
                  stroke={car.isSelected ? '#ffffff' : car.color}
                  strokeWidth={car.isSelected ? '1.6' : '1.1'}
                />
                <rect x="-23" y="-11" width="4" height="15" rx="1.5" fill={car.color} />
                <text
                  x="2"
                  y="0"
                  fill="#f8fafc"
                  fontSize="10"
                  fontWeight="bold"
                  textAnchor="middle"
                  fontFamily="monospace"
                >
                  {car.driverCode}
                </text>
              </g>
            </g>
          ))}
        </svg>

        {/* Bottom-left Track Telemetry Legend */}
        <div className="absolute bottom-2 left-2.5 flex items-center gap-2.5 px-2.5 py-1 rounded-md bg-slate-900/85 border border-slate-800 text-[10px] font-mono text-slate-300 backdrop-blur-xs">
          <span className="flex items-center gap-1">
            <span className="w-2 h-0.5 bg-red-500 inline-block" /> S1
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-0.5 bg-sky-400 inline-block" /> S2
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-0.5 bg-amber-500 inline-block" /> S3
          </span>
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> DRS
          </span>
          <span className="flex items-center gap-1 text-amber-400">
            <span className="w-2 h-0.5 bg-amber-400 inline-block" /> PIT
          </span>
        </div>
      </div>
    </div>
  );
}
