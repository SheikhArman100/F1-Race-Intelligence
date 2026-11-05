package historical

// CircuitPoint represents a track milestone (corner, DRS zone, sector split, start/finish).
type CircuitPoint struct {
	ID        int64              `json:"id,omitempty"`
	LayoutID  string             `json:"layout_id"`
	PointType string             `json:"point_type"` // CORNER, SECTOR_SPLIT, DRS_ACTIVATION, START_FINISH
	Number    *int               `json:"number,omitempty"`
	Name      string             `json:"name"`
	Sector    *int               `json:"sector,omitempty"`
	X         float64            `json:"x"`
	Y         float64            `json:"y"`
	Metadata  map[string]any     `json:"metadata,omitempty"`
}

// CircuitLayout represents a versioned, vector-rendered track configuration.
type CircuitLayout struct {
	LayoutID           string             `json:"layout_id"`
	CircuitID          string             `json:"circuit_id"`
	VersionName        string             `json:"version_name"`
	FirstYear          *int               `json:"first_year,omitempty"`
	LastYear           *int               `json:"last_year,omitempty"`
	TrackLengthMeters  int                `json:"track_length_meters"`
	CornersCount       int                `json:"corners_count"`
	DRSZonesCount      int                `json:"drs_zones_count"`
	SVGViewbox         string             `json:"svg_viewbox"`
	TrackPathSVG       string             `json:"track_path_svg"`
	PitLanePathSVG     *string            `json:"pit_lane_path_svg,omitempty"`
	Provenance         DataClassification `json:"provenance"`
	SourceAttribution  string             `json:"source_attribution"`
	Points             []CircuitPoint     `json:"points,omitempty"`
}

