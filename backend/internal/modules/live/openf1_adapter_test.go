package live

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestOpenF1Client_CheckHealth(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`[{"session_key": 9590, "session_name": "Race"}]`))
	}))
	defer ts.Close()

	client := NewOpenF1Client(ts.URL, 2*time.Second)
	status := client.CheckHealth(context.Background())

	if !status.IsHealthy {
		t.Fatalf("expected healthy status, got unhealthy: %s", status.ErrorMessage)
	}
	if status.ProviderName != "OpenF1 (Free Open Data)" {
		t.Errorf("unexpected provider name: %s", status.ProviderName)
	}
}

func TestOpenF1Client_FetchRaceControlEvents(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`[
			{"meeting_key": 1244, "session_key": 9590, "date": "2024-09-01T13:03:34Z", "lap_number": 1, "category": "Flag", "flag": "GREEN", "message": "GREEN LIGHT - PIT EXIT OPEN"}
		]`))
	}))
	defer ts.Close()

	client := NewOpenF1Client(ts.URL, 2*time.Second)
	events, err := client.FetchRaceControlEvents(context.Background(), 9590)
	if err != nil {
		t.Fatalf("failed to fetch race control events: %v", err)
	}

	if len(events) != 1 {
		t.Fatalf("expected 1 event, got %d", len(events))
	}
	if *events[0].Flag != "GREEN" {
		t.Errorf("expected GREEN flag, got %v", *events[0].Flag)
	}
}

