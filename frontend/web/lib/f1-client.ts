import api from '@/lib/axios';
import { ApiResponse, Season, Circuit, Driver, Constructor, Race, RaceResult, CircuitLayout, Lap, TelemetryPoint, TelemetryComparison, StrategyOverview, StreamingTopic, EventEnvelope, ReplaySession, ReplaySnapshot, LiveStateResponse, CacheMetrics } from '@/types/f1';

export const f1Api = {
  getSeasons: async (limit = 50, offset = 0) => {
    const res = await api.get<ApiResponse<Season[]>>(`/seasons?limit=${limit}&offset=${offset}`);
    return res.data;
  },

  getCircuits: async (limit = 50, offset = 0) => {
    const res = await api.get<ApiResponse<Circuit[]>>(`/circuits?limit=${limit}&offset=${offset}`);
    return res.data;
  },

  getCircuitById: async (circuitId: string) => {
    const res = await api.get<{ data: Circuit }>(`/circuits/${circuitId}`);
    return res.data.data;
  },

  getCircuitLayouts: async (circuitId: string) => {
    const res = await api.get<{ data: CircuitLayout[] }>(`/circuits/${circuitId}/layouts`);
    return res.data.data;
  },

  getCircuitLayoutById: async (layoutId: string) => {
    const res = await api.get<{ data: CircuitLayout }>(`/layouts/${layoutId}`);
    return res.data.data;
  },

  getDrivers: async (limit = 50, offset = 0) => {
    const res = await api.get<ApiResponse<Driver[]>>(`/drivers?limit=${limit}&offset=${offset}`);
    return res.data;
  },

  getConstructors: async (limit = 50, offset = 0) => {
    const res = await api.get<ApiResponse<Constructor[]>>(`/constructors?limit=${limit}&offset=${offset}`);
    return res.data;
  },

  getSeasonRaces: async (seasonYear: number) => {
    const res = await api.get<{ data: Race[] }>(`/seasons/${seasonYear}/races`);
    return res.data.data;
  },

  getRaceResults: async (seasonYear: number, round: number) => {
    const res = await api.get<{ data: RaceResult[] }>(`/seasons/${seasonYear}/races/${round}/results`);
    return res.data.data;
  },

  getDriverLaps: async (sessionKey: number, driverNumber: number) => {
    const res = await api.get<{ data: Lap[] }>(`/sessions/${sessionKey}/drivers/${driverNumber}/laps`);
    return res.data.data;
  },

  getDriverLapTelemetry: async (sessionKey: number, driverNumber: number, lapNumber: number) => {
    const res = await api.get<{ data: TelemetryPoint[] }>(`/sessions/${sessionKey}/drivers/${driverNumber}/laps/${lapNumber}/telemetry`);
    return res.data.data;
  },

  compareLapTelemetry: async (sessionKey: number, lapNumber: number, driver1: number, driver2: number) => {
    const res = await api.get<{ data: TelemetryComparison }>(`/sessions/${sessionKey}/laps/${lapNumber}/compare?driver1=${driver1}&driver2=${driver2}`);
    return res.data.data;
  },

  getSessionStrategy: async (sessionKey: number) => {
    const res = await api.get<{ data: StrategyOverview }>(`/sessions/${sessionKey}/strategy`);
    return res.data.data;
  },

  getStreamingTopics: async () => {
    const res = await api.get<{ data: StreamingTopic[] }>(`/streaming/topics`);
    return res.data.data;
  },

  publishTestEvent: async () => {
    const res = await api.post<{ data: EventEnvelope }>(`/streaming/test-event`, {});
    return res.data.data;
  },

  getReplaySessions: async () => {
    const res = await api.get<{ data: ReplaySession[] }>(`/replay/sessions`);
    return res.data.data;
  },

  getReplayState: async () => {
    const res = await api.get<{ data: ReplaySnapshot }>(`/replay/state`);
    return res.data.data;
  },

  playReplay: async (speed = 1.0) => {
    const res = await api.post<{ data: ReplaySnapshot }>(`/replay/play`, { speed });
    return res.data.data;
  },

  pauseReplay: async () => {
    const res = await api.post<{ data: ReplaySnapshot }>(`/replay/pause`, {});
    return res.data.data;
  },

  seekReplay: async (seconds: number) => {
    const res = await api.post<{ data: ReplaySnapshot }>(`/replay/seek?seconds=${seconds}`, {});
    return res.data.data;
  },

  resetReplay: async () => {
    const res = await api.post<{ data: ReplaySnapshot }>(`/replay/reset`, {});
    return res.data.data;
  },

  setReplaySpeed: async (multiplier: number) => {
    const res = await api.post<{ data: ReplaySnapshot }>(`/replay/speed?multiplier=${multiplier}`, {});
    return res.data.data;
  },

  getLiveState: async (sessionKey: number) => {
    const res = await api.get<{ data: LiveStateResponse }>(`/live/sessions/${sessionKey}/state`);
    return res.data.data;
  },

  getCacheMetrics: async () => {
    const res = await api.get<{ data: CacheMetrics }>(`/live/metrics`);
    return res.data.data;
  },

  invalidateLiveCache: async (sessionKey: number) => {
    const res = await api.post<{ data: { session_key: number; invalidated: boolean } }>(`/live/sessions/${sessionKey}/invalidate`, {});
    return res.data.data;
  },

  getLiveProviderStatus: async () => {
    const res = await api.get<{ data: any }>(`/live/provider/status`);
    return res.data.data;
  },

  getLiveRaceControl: async (sessionKey: number) => {
    const res = await api.get<{ data: any }>(`/live/sessions/${sessionKey}/race-control`);
    return res.data.data;
  },

  simulateStrategy: async (sessionKey: number, req: any) => {
    const res = await api.post<{ data: any }>(`/sessions/${sessionKey}/strategy/simulate`, req);
    return res.data.data;
  },

  compareStrategy: async (sessionKey: number, baseline: any, hypothetical: any) => {
    const res = await api.post<{ data: any }>(`/sessions/${sessionKey}/strategy/compare`, {
      baseline,
      hypothetical,
    });
    return res.data.data;
  },

  getSeasonStandings: async (year: number) => {
    const res = await api.get<{ data: any }>(`/analytics/seasons/${year}/standings`);
    return res.data.data;
  },
};

