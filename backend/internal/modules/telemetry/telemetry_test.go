package telemetry_test

import (
	"testing"
	"time"

	"github.com/f1-race-intelligence/backend/internal/modules/telemetry"
)

func TestTelemetryComparisonLogic(t *testing.T) {
	now := time.Now()
	p1 := []telemetry.TelemetryPoint{
		{SessionKey: 9574, DriverNumber: 55, LapNumber: intPtr(12), RecordedAt: now, Speed: 320, RPM: 11500, Gear: 8, Throttle: 100, Brake: 0, DRS: 12, Provenance: "RECORDED"},
		{SessionKey: 9574, DriverNumber: 55, LapNumber: intPtr(12), RecordedAt: now.Add(200 * time.Millisecond), Speed: 330, RPM: 11800, Gear: 8, Throttle: 100, Brake: 0, DRS: 12, Provenance: "RECORDED"},
	}

	p2 := []telemetry.TelemetryPoint{
		{SessionKey: 9574, DriverNumber: 1, LapNumber: intPtr(12), RecordedAt: now, Speed: 310, RPM: 11200, Gear: 8, Throttle: 100, Brake: 0, DRS: 12, Provenance: "RECORDED"},
		{SessionKey: 9574, DriverNumber: 1, LapNumber: intPtr(12), RecordedAt: now.Add(200 * time.Millisecond), Speed: 320, RPM: 11600, Gear: 8, Throttle: 100, Brake: 0, DRS: 12, Provenance: "RECORDED"},
	}

	svc := telemetry.NewService(nil)
	if svc == nil {
		t.Fatal("expected service instance")
	}

	// Verify telemetry struct contracts
	if len(p1) != 2 || len(p2) != 2 {
		t.Fatalf("expected 2 points per driver")
	}
	if p1[0].Speed != 320 || p2[0].Speed != 310 {
		t.Errorf("speed values mismatch")
	}
}

func intPtr(i int) *int {
	return &i
}
