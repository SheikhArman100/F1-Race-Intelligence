'use client';

import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Layers,
  ArrowRight,
  RefreshCw,
  Plus,
  Trash2,
  TrendingDown,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Activity,
  Sliders,
} from 'lucide-react';
import { f1Api } from '@/lib/f1-client';
import { StintPlan, SimulationComparison } from '@/types/f1';

const DEFAULT_SESSION_KEY = 9590; // 2024 Italian GP

export default function StrategySimulatorPage() {
  const [sessionKey] = useState<number>(DEFAULT_SESSION_KEY);
  const [totalLaps, setTotalLaps] = useState<number>(53);
  const [baselinePace, setBaselinePace] = useState<number>(84.0);
  const [pitLoss, setPitLoss] = useState<number>(24.0);
  const [safetyCarLap, setSafetyCarLap] = useState<number | undefined>(undefined);

  // Baseline Plan (e.g. Piastri 2-Stop: M-15, H-18, H-20)
  const [baselineStints, setBaselineStints] = useState<StintPlan[]>([
    { compound: 'MEDIUM', laps: 15 },
    { compound: 'HARD', laps: 18 },
    { compound: 'HARD', laps: 20 },
  ]);

  // Hypothetical Alternative (e.g. Leclerc 1-Stop: M-20, H-33)
  const [hypoStints, setHypoStints] = useState<StintPlan[]>([
    { compound: 'MEDIUM', laps: 20 },
    { compound: 'HARD', laps: 33 },
  ]);

  const [loading, setLoading] = useState<boolean>(false);
  const [comparison, setComparison] = useState<SimulationComparison | null>(null);

  const runSimulation = async () => {
    try {
      setLoading(true);
      const res = await f1Api.compareStrategy(
        sessionKey,
        {
          session_key: sessionKey,
          driver_number: 81,
          total_race_laps: totalLaps,
          baseline_lap_seconds: baselinePace,
          pit_lane_loss_seconds: pitLoss,
          safety_car_lap: safetyCarLap,
          stints: baselineStints,
        },
        {
          session_key: sessionKey,
          driver_number: 16,
          total_race_laps: totalLaps,
          baseline_lap_seconds: baselinePace,
          pit_lane_loss_seconds: pitLoss,
          safety_car_lap: safetyCarLap,
          stints: hypoStints,
        }
      );
      setComparison(res);
    } catch (err) {
      console.error('Failed to run strategy simulation', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSimulation();
  }, []);

  const addHypoStint = () => {
    setHypoStints([...hypoStints, { compound: 'HARD', laps: 15 }]);
  };

  const removeHypoStint = (idx: number) => {
    if (hypoStints.length <= 1) return;
    setHypoStints(hypoStints.filter((_, i) => i !== idx));
  };

  const updateHypoStint = (idx: number, field: keyof StintPlan, val: any) => {
    const updated = [...hypoStints];
    updated[idx] = { ...updated[idx], [field]: val };
    setHypoStints(updated);
  };

  const getCompoundBadge = (compound: string) => {
    switch (compound.toUpperCase()) {
      case 'SOFT':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800">SOFT</span>;
      case 'HARD':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-zinc-100 text-zinc-800 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">HARD</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800">MEDIUM</span>;
    }
  };

  const totalHypoLaps = hypoStints.reduce((acc, s) => acc + Number(s.laps || 0), 0);
  const totalBaseLaps = baselineStints.reduce((acc, s) => acc + Number(s.laps || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Cpu className="w-6 h-6 text-red-600" />
              Advanced Race Strategy Simulator (Phase 13)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
              Hypothetical Exploration
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Simulate what-if undercut/overcut pit strategies without altering immutable historical records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-lg border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/30 text-purple-800 dark:text-purple-300 text-xs font-mono font-bold">
            Data Provenance: SIMULATED / ESTIMATED
          </div>
        </div>
      </div>

      {/* Simulator Inputs Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
        <div>
          <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">
            Race Distance (Laps)
          </label>
          <input
            type="number"
            value={totalLaps}
            onChange={(e) => setTotalLaps(Number(e.target.value))}
            className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-red-600"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">
            Baseline Lap Pace (Sec)
          </label>
          <input
            type="number"
            step="0.1"
            value={baselinePace}
            onChange={(e) => setBaselinePace(Number(e.target.value))}
            className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-red-600"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">
            Pit Lane Loss (Sec)
          </label>
          <input
            type="number"
            step="0.5"
            value={pitLoss}
            onChange={(e) => setPitLoss(Number(e.target.value))}
            className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-red-600"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">
            Safety Car Lap (Optional)
          </label>
          <input
            type="number"
            placeholder="None"
            value={safetyCarLap || ''}
            onChange={(e) => setSafetyCarLap(e.target.value ? Number(e.target.value) : undefined)}
            className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-red-600"
          />
        </div>
      </div>

      {/* Comparison Grid: Baseline vs Hypothetical Stint Plans */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Recorded Baseline */}
        <div className="p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Reference Baseline</span>
              <h3 className="font-bold text-foreground text-base">Recorded Strategy (2-Stop Example)</h3>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground">
              {totalBaseLaps} / {totalLaps} Laps
            </span>
          </div>

          <div className="space-y-3">
            {baselineStints.map((stint, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-muted-foreground">Stint #{idx + 1}</span>
                  {getCompoundBadge(stint.compound)}
                </div>
                <div className="text-sm font-mono font-semibold text-foreground">
                  {stint.laps} Laps
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Hypothetical Alternative Plan */}
        <div className="p-5 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div>
              <span className="text-xs uppercase font-bold tracking-wider text-purple-600 dark:text-purple-400">What-If Scenario</span>
              <h3 className="font-bold text-foreground text-base">Hypothetical Alternative Strategy</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                totalHypoLaps === totalLaps ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
              }`}>
                {totalHypoLaps} / {totalLaps} Laps
              </span>
              <button
                onClick={addHypoStint}
                className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-secondary hover:bg-secondary/80 text-foreground transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Stint
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {hypoStints.map((stint, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-muted-foreground">Stint #{idx + 1}</span>
                  <select
                    value={stint.compound}
                    onChange={(e) => updateHypoStint(idx, 'compound', e.target.value)}
                    className="bg-card border border-border text-xs font-semibold rounded px-2 py-1 text-foreground"
                  >
                    <option value="SOFT">SOFT</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HARD">HARD</option>
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={stint.laps}
                      onChange={(e) => updateHypoStint(idx, 'laps', Number(e.target.value))}
                      className="w-16 bg-card border border-border rounded px-2 py-1 text-xs font-mono text-foreground text-right"
                    />
                    <span className="text-xs text-muted-foreground">laps</span>
                  </div>
                  {hypoStints.length > 1 && (
                    <button
                      onClick={() => removeHypoStint(idx)}
                      className="text-muted-foreground hover:text-red-600 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={runSimulation}
            disabled={loading}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold text-sm bg-red-600 hover:bg-red-700 text-white transition shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Run Strategy Comparison
          </button>
        </div>
      </div>

      {/* Simulation Results & Verdict */}
      {comparison && (
        <div className="p-6 rounded-xl border border-border bg-card text-card-foreground shadow-xs">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-border pb-4 mb-6">
            <div>
              <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Simulation Outcome</span>
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2 mt-1">
                Verdict: <span className={comparison.delta_seconds < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
                  {comparison.verdict}
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-xs uppercase text-muted-foreground font-bold block">Delta to Baseline</span>
                <span className={`text-2xl font-mono font-black ${
                  comparison.delta_seconds < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600'
                }`}>
                  {comparison.delta_seconds < 0 ? '' : '+'}{comparison.delta_seconds.toFixed(3)}s
                </span>
              </div>
            </div>
          </div>

          {/* KPI Comparison */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="p-4 rounded-lg bg-muted/40 border border-border">
              <span className="text-[11px] text-muted-foreground uppercase font-semibold">Baseline Stops</span>
              <div className="text-xl font-bold font-mono text-foreground mt-1">
                {comparison.baseline.total_pit_stops} Pit Stops
              </div>
              <span className="text-xs text-muted-foreground font-mono">
                {comparison.baseline.total_pit_loss_seconds.toFixed(1)}s loss
              </span>
            </div>

            <div className="p-4 rounded-lg bg-muted/40 border border-border">
              <span className="text-[11px] text-muted-foreground uppercase font-semibold">Hypothetical Stops</span>
              <div className="text-xl font-bold font-mono text-purple-600 dark:text-purple-400 mt-1">
                {comparison.hypothetical.total_pit_stops} Pit Stops
              </div>
              <span className="text-xs text-muted-foreground font-mono">
                {comparison.hypothetical.total_pit_loss_seconds.toFixed(1)}s loss
              </span>
            </div>

            <div className="p-4 rounded-lg bg-muted/40 border border-border">
              <span className="text-[11px] text-muted-foreground uppercase font-semibold">Baseline Race Time</span>
              <div className="text-xl font-bold font-mono text-foreground mt-1">
                {(comparison.baseline.total_race_time_seconds / 60).toFixed(2)} min
              </div>
              <span className="text-xs text-muted-foreground font-mono">
                Avg: {comparison.baseline.avg_lap_time_seconds.toFixed(3)}s
              </span>
            </div>

            <div className="p-4 rounded-lg bg-muted/40 border border-border">
              <span className="text-[11px] text-muted-foreground uppercase font-semibold">Hypo Race Time</span>
              <div className="text-xl font-bold font-mono text-foreground mt-1">
                {(comparison.hypothetical.total_race_time_seconds / 60).toFixed(2)} min
              </div>
              <span className="text-xs text-muted-foreground font-mono">
                Avg: {comparison.hypothetical.avg_lap_time_seconds.toFixed(3)}s
              </span>
            </div>
          </div>

          {/* Model Assumptions Disclosure */}
          <div className="p-4 rounded-lg bg-muted/20 border border-border">
            <div className="flex items-center gap-2 mb-2 text-xs font-bold uppercase text-muted-foreground">
              <HelpCircle className="w-4 h-4 text-muted-foreground" />
              Documented Physics & Degradation Assumptions
            </div>
            <ul className="list-disc list-inside text-xs text-muted-foreground space-y-1">
              {comparison.hypothetical.assumptions.map((assump, idx) => (
                <li key={idx}>{assump}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

