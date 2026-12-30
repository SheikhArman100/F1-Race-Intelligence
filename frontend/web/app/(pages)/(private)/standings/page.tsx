'use client';

import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Shield,
  Users,
  Calendar,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  RefreshCw,
  Award,
  Clock,
  Layers,
} from 'lucide-react';
import { f1Api } from '@/lib/f1-client';
import { getConstructorLivery } from '@/lib/f1-colors';
import { SeasonChampionshipResponse } from '@/types/f1';

export default function StandingsPage() {
  const [year, setYear] = useState<number>(2024);
  const [activeTab, setActiveTab] = useState<'DRIVERS' | 'CONSTRUCTORS'>('DRIVERS');
  const [data, setData] = useState<SeasonChampionshipResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const fetchStandings = async () => {
    try {
      setRefreshing(true);
      const res = await f1Api.getSeasonStandings(year);
      setData(res);
    } catch (err) {
      console.error('Failed to load championship standings', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStandings();
  }, [year]);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Trophy className="w-6 h-6 text-amber-500" />
              Championship Standings & Predictions
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
              Season {year}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Season progression, era-accurate points calculations, and title clinching scenario permutations.
          </p>
        </div>

        {/* Season Selector & Refresh */}
        <div className="flex items-center gap-3">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="bg-card border border-border text-xs font-mono text-foreground rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-red-600"
          >
            <option value={2024}>2024 Season</option>
            <option value={2023}>2023 Season</option>
            <option value={2021}>2021 Season</option>
          </select>

          <button
            onClick={fetchStandings}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card hover:bg-muted border border-border text-foreground text-xs font-semibold transition cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Title Clinch Scenario Widget */}
      {data?.title_clinch_scenario && (
        <div className="p-6 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/40 dark:bg-amber-950/20 shadow-xs">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs">
                <Award className="size-5" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                  Mathematical Title Clinch Projection
                </span>
                <h3 className="text-base font-bold text-foreground">
                  {data.title_clinch_scenario.clinch_condition}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                PROVENANCE: {data.title_clinch_scenario.data_provenance}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-amber-200/60 dark:border-amber-800/60">
            <div>
              <span className="text-[11px] uppercase font-semibold text-muted-foreground">Championship Leader</span>
              <div className="text-lg font-bold font-mono text-foreground">
                #{data.title_clinch_scenario.leader_driver_code}{' '}
                <span className="text-sm font-normal text-muted-foreground">({data.title_clinch_scenario.leader_points} pts)</span>
              </div>
            </div>

            <div>
              <span className="text-[11px] uppercase font-semibold text-muted-foreground">Nearest Challenger</span>
              <div className="text-lg font-bold font-mono text-foreground">
                #{data.title_clinch_scenario.challenger_code}{' '}
                <span className="text-sm font-normal text-muted-foreground">({data.title_clinch_scenario.challenger_points} pts)</span>
              </div>
            </div>

            <div>
              <span className="text-[11px] uppercase font-semibold text-muted-foreground">Current Points Gap</span>
              <div className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                +{data.title_clinch_scenario.current_gap} pts
              </div>
            </div>

            <div>
              <span className="text-[11px] uppercase font-semibold text-muted-foreground">Max Remaining Points</span>
              <div className="text-lg font-bold font-mono text-amber-600 dark:text-amber-400">
                {data.title_clinch_scenario.max_points_available} pts
              </div>
            </div>
          </div>

          {/* Clinch Assumptions */}
          <div className="mt-4 pt-3 border-t border-amber-200/40 dark:border-amber-800/40 text-xs text-muted-foreground">
            <span className="font-bold uppercase text-[10px] text-amber-800 dark:text-amber-400 block mb-1">
              Documented Methodology & Assumptions:
            </span>
            <ul className="list-disc list-inside space-y-0.5">
              {data.title_clinch_scenario.assumptions.map((assump, idx) => (
                <li key={idx}>{assump}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Standings Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border">
        <button
          onClick={() => setActiveTab('DRIVERS')}
          className={`flex items-center gap-2 pb-3 px-4 font-semibold text-sm transition cursor-pointer border-b-2 ${
            activeTab === 'DRIVERS'
              ? 'border-red-600 text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Users className="w-4 h-4" />
          Drivers' World Championship
        </button>
        <button
          onClick={() => setActiveTab('CONSTRUCTORS')}
          className={`flex items-center gap-2 pb-3 px-4 font-semibold text-sm transition cursor-pointer border-b-2 ${
            activeTab === 'CONSTRUCTORS'
              ? 'border-red-600 text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Shield className="w-4 h-4" />
          Constructors' World Championship
        </button>
      </div>

      {/* Standings Table Card */}
      <div className="rounded-xl border border-border bg-card text-card-foreground shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/30">
          <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
            Scoring Rules: {data?.applicable_points_rule || 'Modern Era (2019–2024)'}
          </span>
          <span className="text-xs font-mono text-muted-foreground">
            {data?.completed_races || 0} of {data?.total_calendar_races || 0} rounds completed
          </span>
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'DRIVERS' ? (
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[11px] font-semibold tracking-wider font-mono">
                <tr>
                  <th className="py-3 px-4 text-center">Pos</th>
                  <th className="py-3 px-4">Driver</th>
                  <th className="py-3 px-4">Constructor</th>
                  <th className="py-3 px-4 text-center">Wins</th>
                  <th className="py-3 px-4 text-center">Podiums</th>
                  <th className="py-3 px-4 text-right">Points</th>
                  <th className="py-3 px-4 text-center">Provenance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono">
                {data?.driver_standings.map((driver) => {
                  const isLeader = driver.position === 1;
                  return (
                    <tr key={driver.driver_id} className="hover:bg-muted/40 transition">
                      {/* Position */}
                      <td className="py-3 px-4 text-center font-bold">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                            isLeader
                              ? 'bg-amber-400 text-amber-950 font-black'
                              : driver.position <= 3
                              ? 'bg-muted text-foreground border border-amber-300 dark:border-amber-700'
                              : 'text-foreground'
                          }`}
                        >
                          {driver.position}
                        </span>
                      </td>

                      {/* Driver */}
                      <td className="py-3 px-4 font-sans font-bold text-foreground">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-1 h-4 rounded-full shrink-0"
                            style={{ backgroundColor: getConstructorLivery(driver.constructor_id).hex }}
                          />
                          <span
                            className="font-mono"
                            style={{ color: getConstructorLivery(driver.constructor_id).hex }}
                          >
                            #{driver.driver_code}
                          </span>
                          <span>{driver.given_name} {driver.family_name}</span>
                        </div>
                      </td>

                      {/* Constructor */}
                      <td className="py-3 px-4 font-sans text-muted-foreground font-medium">
                        {driver.constructor_name}
                      </td>

                      {/* Wins */}
                      <td className="py-3 px-4 text-center font-bold text-foreground">
                        {driver.wins}
                      </td>

                      {/* Podiums */}
                      <td className="py-3 px-4 text-center text-foreground">
                        {driver.podiums}
                      </td>

                      {/* Points */}
                      <td className="py-3 px-4 text-right font-black text-sm text-foreground">
                        {driver.points} <span className="text-[10px] text-muted-foreground font-normal">pts</span>
                      </td>

                      {/* Provenance */}
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800">
                          {driver.data_provenance}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[11px] font-semibold tracking-wider font-mono">
                <tr>
                  <th className="py-3 px-4 text-center">Pos</th>
                  <th className="py-3 px-4">Constructor</th>
                  <th className="py-3 px-4">Nationality</th>
                  <th className="py-3 px-4 text-center">Wins</th>
                  <th className="py-3 px-4 text-right">Points</th>
                  <th className="py-3 px-4 text-center">Provenance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono">
                {data?.constructor_standings.map((c) => {
                  const isLeader = c.position === 1;
                  return (
                    <tr key={c.constructor_id} className="hover:bg-muted/40 transition">
                      {/* Position */}
                      <td className="py-3 px-4 text-center font-bold">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                            isLeader
                              ? 'bg-amber-400 text-amber-950 font-black'
                              : c.position <= 3
                              ? 'bg-muted text-foreground border border-amber-300 dark:border-amber-700'
                              : 'text-foreground'
                          }`}
                        >
                          {c.position}
                        </span>
                      </td>

                      {/* Name */}
                      <td className="py-3 px-4 font-sans font-bold text-foreground">
                        {c.name}
                      </td>

                      {/* Nationality */}
                      <td className="py-3 px-4 font-sans text-muted-foreground">
                        {c.nationality}
                      </td>

                      {/* Wins */}
                      <td className="py-3 px-4 text-center font-bold text-foreground">
                        {c.wins}
                      </td>

                      {/* Points */}
                      <td className="py-3 px-4 text-right font-black text-sm text-foreground">
                        {c.points} <span className="text-[10px] text-muted-foreground font-normal">pts</span>
                      </td>

                      {/* Provenance */}
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800">
                          {c.data_provenance}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

