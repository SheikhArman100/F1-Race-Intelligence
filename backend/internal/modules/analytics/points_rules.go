package analytics

// PointsSystem represents scoring rules for a specific Formula 1 era.
type PointsSystem struct {
	EraName          string
	StartYear        int
	EndYear          int
	PositionPoints   map[int]float64
	FastestLapPoint  bool
	SprintRacePoints map[int]float64
}

// PointsRuleRegistry contains official points schemes across Formula 1 history.
var PointsRuleRegistry = []PointsSystem{
	{
		EraName:   "Modern Era (2019-2024)",
		StartYear: 2019,
		EndYear:   2024,
		PositionPoints: map[int]float64{
			1: 25, 2: 18, 3: 15, 4: 12, 5: 10,
			6: 8, 7: 6, 8: 4, 9: 2, 10: 1,
		},
		FastestLapPoint: true, // 1 point for top 10 finisher
		SprintRacePoints: map[int]float64{
			1: 8, 2: 7, 3: 6, 4: 5, 5: 4, 6: 3, 7: 2, 8: 1,
		},
	},
	{
		EraName:   "25-Points System (2010-2018)",
		StartYear: 2010,
		EndYear:   2018,
		PositionPoints: map[int]float64{
			1: 25, 2: 18, 3: 15, 4: 12, 5: 10,
			6: 8, 7: 6, 8: 4, 9: 2, 10: 1,
		},
		FastestLapPoint: false,
	},
	{
		EraName:   "Top 8 System (2003-2009)",
		StartYear: 2003,
		EndYear:   2009,
		PositionPoints: map[int]float64{
			1: 10, 2: 8, 3: 6, 4: 5, 5: 4, 6: 3, 7: 2, 8: 1,
		},
		FastestLapPoint: false,
	},
	{
		EraName:   "Classic Top 6 System (1991-2002)",
		StartYear: 1991,
		EndYear:   2002,
		PositionPoints: map[int]float64{
			1: 10, 2: 6, 3: 4, 4: 3, 5: 2, 6: 1,
		},
		FastestLapPoint: false,
	},
	{
		EraName:   "9-6-4-3-2-1 Era (1961-1990)",
		StartYear: 1961,
		EndYear:   1990,
		PositionPoints: map[int]float64{
			1: 9, 2: 6, 3: 4, 4: 3, 5: 2, 6: 1,
		},
		FastestLapPoint: false,
	},
	{
		EraName:   "8-6-4-3-2 Era (1950-1960)",
		StartYear: 1950,
		EndYear:   1960,
		PositionPoints: map[int]float64{
			1: 8, 2: 6, 3: 4, 4: 3, 5: 2,
		},
		FastestLapPoint: true, // 1 point for fastest lap in 1950-1959
	},
}

// GetPointsSystemForYear returns the applicable points scheme for a given season.
func GetPointsSystemForYear(year int) PointsSystem {
	for _, sys := range PointsRuleRegistry {
		if year >= sys.StartYear && year <= sys.EndYear {
			return sys
		}
	}
	// Fallback to modern if future or unlisted
	return PointsRuleRegistry[0]
}

