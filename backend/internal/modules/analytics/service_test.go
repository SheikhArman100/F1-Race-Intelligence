package analytics

import (
	"context"
	"testing"
)

func TestPointsSystemForYear(t *testing.T) {
	sys2024 := GetPointsSystemForYear(2024)
	if sys2024.PositionPoints[1] != 25 {
		t.Errorf("expected 25 points for P1 in 2024, got %v", sys2024.PositionPoints[1])
	}
	if !sys2024.FastestLapPoint {
		t.Errorf("expected fastest lap point true in 2024")
	}

	sys2005 := GetPointsSystemForYear(2005)
	if sys2005.PositionPoints[1] != 10 {
		t.Errorf("expected 10 points for P1 in 2005, got %v", sys2005.PositionPoints[1])
	}
}

func TestStandingsService_GetSeasonStandings(t *testing.T) {
	svc := NewStandingsService()
	res := svc.GetSeasonStandings(context.Background(), 2024)

	if len(res.DriverStandings) == 0 {
		t.Fatalf("expected drivers in standings, got 0")
	}
	if res.DriverStandings[0].DriverCode != "VER" {
		t.Errorf("expected VER as championship leader, got %s", res.DriverStandings[0].DriverCode)
	}
	if res.TitleClinchScenario == nil {
		t.Fatalf("expected title clinch scenario calculation")
	}
	if res.TitleClinchScenario.CurrentGap <= 0 {
		t.Errorf("expected positive leader gap, got %f", res.TitleClinchScenario.CurrentGap)
	}
}

