export interface Season {
  year: number;
  url: string;
  created_at?: string;
}

export interface Circuit {
  circuit_id: string;
  name: string;
  locality: string;
  country: string;
  lat?: number;
  lng?: number;
  url: string;
}

export interface Driver {
  driver_id: string;
  permanent_number?: string;
  code?: string;
  given_name: string;
  family_name: string;
  date_of_birth?: string;
  nationality: string;
  url: string;
}

export interface Constructor {
  constructor_id: string;
  name: string;
  nationality: string;
  url: string;
}

export interface Race {
  race_id: string;
  season_year: number;
  round: number;
  name: string;
  circuit_id: string;
  race_date: string;
  race_time?: string;
  url: string;
  circuit?: Circuit;
}

export interface RaceResult {
  id?: number;
  race_id: string;
  driver_id: string;
  constructor_id: string;
  number?: number;
  grid: number;
  position?: number;
  position_text: string;
  points: number;
  laps: number;
  status: string;
  time_millis?: number;
  time_text?: string;
  fastest_lap?: number;
  fastest_lap_rank?: number;
  fastest_lap_time?: string;
  fastest_lap_avg_speed?: number;
  classification: string;
  driver?: Driver;
  constructor?: Constructor;
}

export interface CircuitPoint {
  id?: number;
  layout_id: string;
  point_type: 'CORNER' | 'SECTOR_SPLIT' | 'DRS_ACTIVATION' | 'START_FINISH' | 'SPEED_TRAP';
  number?: number;
  name: string;
  sector?: number;
  x: number;
  y: number;
  metadata?: Record<string, any>;
}

export interface CircuitLayout {
  layout_id: string;
  circuit_id: string;
  version_name: string;
  first_year?: number;
  last_year?: number;
  track_length_meters: number;
  corners_count: number;
  drs_zones_count: number;
  svg_viewbox: string;
  track_path_svg: string;
  pit_lane_path_svg?: string;
  provenance: string;
  source_attribution: string;
  points?: CircuitPoint[];
}

export interface Lap {
  id?: number;
  session_key: number;
  race_id: string;
  driver_number: number;
  lap_number: number;
  lap_duration?: number;
  date_start?: string;
  duration_sector_1?: number;
  duration_sector_2?: number;
  duration_sector_3?: number;
  is_pit_out_lap: boolean;
  stint: number;
  provenance: string;
}

export interface TelemetryPoint {
  id?: number;
  session_key: number;
  driver_number: number;
  lap_number?: number;
  recorded_at: string;
  speed: number;
  rpm: number;
  gear: number;
  throttle: number;
  brake: number;
  drs: number;
  distance_meters?: number;
  provenance: string;
}

export interface TelemetryComparison {
  session_key: number;
  lap_number: number;
  driver1_number: number;
  driver2_number: number;
  driver1_telemetry: TelemetryPoint[];
  driver2_telemetry: TelemetryPoint[];
  max_speed_driver1: number;
  max_speed_driver2: number;
  delta_speed_avg: number;
}

export interface PitStop {
  id?: number;
  session_key: number;
  race_id: string;
  driver_number: number;
  lap_number: number;
  stop_number: number;
  pit_lane_duration_seconds?: number;
  stop_duration_seconds?: number;
  recorded_at?: string;
  provenance: string;
}

export interface DriverStint {
  id?: number;
  session_key: number;
  race_id: string;
  driver_number: number;
  stint_number: number;
  compound: 'SOFT' | 'MEDIUM' | 'HARD' | 'INTERMEDIATE' | 'WET';
  is_new_set: boolean;
  start_lap: number;
  end_lap?: number;
  total_laps?: number;
  avg_lap_time_seconds?: number;
  degradation_slope?: number;
  provenance: string;
}

export interface StrategyOverview {
  session_key: number;
  race_id: string;
  stints: DriverStint[];
  pit_stops: PitStop[];
}

export interface StreamingTopic {
  name: string;
  partitions: number;
  status: string;
}

export interface ReplaySession {
  id: string;
  session_key: number;
  race_id: string;
  name: string;
  circuit_id: string;
  total_laps: number;
  start_time: string;
  end_time: string;
  duration_seconds: number;
  provenance: string;
}

export interface ReplayDriverState {
  id: number;
  session_key: number;
  elapsed_seconds: number;
  event_timestamp: string;
  event_type: string;
  driver_number: number;
  driver_code: string;
  position: number;
  lap_number: number;
  gap_to_leader_seconds: number;
  interval_seconds: number;
  speed_kmh: number;
  compound: string;
  flag: string;
  provenance: string;
}

export interface ReplaySnapshot {
  session_key: number;
  elapsed_seconds: number;
  timestamp: string;
  state: 'STOPPED' | 'PLAYING' | 'PAUSED';
  speed: number;
  flag: string;
  drivers: ReplayDriverState[];
  provenance: string;
}

export interface LiveSessionProjection {
  session_key: number;
  elapsed_seconds: number;
  race_timestamp: string;
  state: string;
  speed: number;
  flag: string;
  tracked_cars: number;
  updated_at: string;
  is_stale: boolean;
}

export interface LiveDriverProjection {
  session_key: number;
  driver_number: number;
  driver_code: string;
  position: number;
  lap_number: number;
  gap_to_leader_seconds: number;
  interval_seconds: number;
  speed_kmh: number;
  compound: string;
  flag: string;
  last_event_type: string;
  updated_at: string;
  is_stale: boolean;
}

export interface LiveStateResponse {
  session: LiveSessionProjection;
  drivers: LiveDriverProjection[];
  cached: boolean;
  is_stale: boolean;
}

export interface CacheMetrics {
  status: string;
  hits: number;
  misses: number;
  total_keys: number;
  memory_bytes: number;
}

export interface EventEnvelope<T = any> {
  event_id: string;
  event_type: string;
  version: string;
  session_key: number;
  timestamp: string;
  partition_key: string;
  data_provenance: string;
  payload: T;
}

export interface PaginationMeta {
  total: number;
  limit: number;
  offset: number;
}

export interface ApiResponse<T> {
  data: T;
  pagination?: PaginationMeta;
}

export type WSMessageType =
  | 'SUBSCRIBE'
  | 'UNSUBSCRIBE'
  | 'PING'
  | 'PONG'
  | 'REPLAY_TICK'
  | 'CONTROL'
  | 'ERROR';

export interface WSMessage<T = any> {
  type: WSMessageType;
  session_key?: number;
  payload?: T;
  timestamp: string;
}

export interface WSTickDriver {
  driver_number: number;
  driver_code: string;
  position: number;
  gap_to_leader: number;
  interval: number;
  lap: number;
  speed: number;
  compound: string;
  s1_seconds?: number;
  s2_seconds?: number;
  s3_seconds?: number;
  in_pit?: boolean;
}

export interface WSTickSnapshot {
  session_key: number;
  elapsed_seconds: number;
  utc_time: string;
  flag: string;
  lap_number: number;
  drivers: WSTickDriver[];
}

export interface ProviderStatus {
  provider_name: string;
  is_healthy: boolean;
  latency_ms: number;
  last_checked_at: string;
  terms: string;
  rate_limit_tier: string;
  error_message?: string;
}

export interface LiveRaceControlMessage {
  meeting_key: number;
  session_key: number;
  date: string;
  driver_number?: number | null;
  lap_number: number;
  category: string;
  flag?: string | null;
  scope?: string | null;
  message: string;
}

export interface StintPlan {
  compound: string;
  laps: number;
}

export interface SimulationRequest {
  session_key: number;
  driver_number: number;
  total_race_laps: number;
  baseline_lap_seconds: number;
  pit_lane_loss_seconds: number;
  safety_car_lap?: number;
  safety_car_duration?: number;
  stints: StintPlan[];
}

export interface SimLapResult {
  lap_number: number;
  stint_number: number;
  compound: string;
  tyre_age: number;
  lap_time_seconds: number;
  total_elapsed_seconds: number;
  is_pit_lap: boolean;
  pit_loss_seconds?: number;
  is_safety_car: boolean;
}

export interface SimulationSummary {
  strategy_name: string;
  total_race_time_seconds: number;
  total_pit_stops: number;
  total_pit_loss_seconds: number;
  avg_lap_time_seconds: number;
  delta_to_baseline_seconds: number;
  assumptions: string[];
  data_provenance: string;
  laps: SimLapResult[];
}

export interface SimulationComparison {
  session_key: number;
  driver_number: number;
  baseline: SimulationSummary;
  hypothetical: SimulationSummary;
  verdict: string;
  delta_seconds: number;
}

export interface DriverStandingItem {
  position: number;
  driver_id: string;
  driver_code: string;
  given_name: string;
  family_name: string;
  constructor_id: string;
  constructor_name: string;
  points: number;
  wins: number;
  podiums: number;
  data_provenance: string;
}

export interface ConstructorStandingItem {
  position: number;
  constructor_id: string;
  name: string;
  nationality: string;
  points: number;
  wins: number;
  data_provenance: string;
}

export interface TitleClinchScenario {
  leader_driver_code: string;
  leader_points: number;
  challenger_code: string;
  challenger_points: number;
  current_gap: number;
  remaining_races: number;
  remaining_sprints: number;
  max_points_available: number;
  is_clenched: boolean;
  earliest_clinch_round?: number;
  clinch_condition: string;
  assumptions: string[];
  data_provenance: string;
}

export interface SeasonChampionshipResponse {
  season_year: number;
  applicable_points_rule: string;
  completed_races: number;
  total_calendar_races: number;
  driver_standings: DriverStandingItem[];
  constructor_standings: ConstructorStandingItem[];
  title_clinch_scenario?: TitleClinchScenario;
}

