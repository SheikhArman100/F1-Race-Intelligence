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

export interface PaginationMeta {
  total: number;
  limit: number;
  offset: number;
}

export interface ApiResponse<T> {
  data: T;
  pagination?: PaginationMeta;
}

