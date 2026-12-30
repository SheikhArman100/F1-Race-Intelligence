package kafka_test

import (
	"encoding/json"
	"testing"

	"github.com/f1-race-intelligence/backend/internal/platform/kafka"
)

func TestEventEnvelopeSerialization(t *testing.T) {
	type LapEventPayload struct {
		DriverNumber int     `json:"driver_number"`
		LapNumber    int     `json:"lap_number"`
		LapDuration  float64 `json:"lap_duration"`
	}

	payload := LapEventPayload{
		DriverNumber: 16,
		LapNumber:    12,
		LapDuration:  81.842,
	}

	env, err := kafka.NewEnvelope(
		"lap.completed",
		9159,
		"16",
		"RECORDED",
		payload,
	)
	if err != nil {
		t.Fatalf("failed to create envelope: %v", err)
	}

	if env.EventID == "" {
		t.Errorf("expected non-empty EventID")
	}
	if env.Version != "1.0.0" {
		t.Errorf("expected version 1.0.0, got %s", env.Version)
	}
	if env.SessionKey != 9159 {
		t.Errorf("expected session key 9159, got %d", env.SessionKey)
	}
	if env.DataProvenance != "RECORDED" {
		t.Errorf("expected RECORDED provenance, got %s", env.DataProvenance)
	}

	// Verify payload round-trip unmarshaling
	var out LapEventPayload
	if err := json.Unmarshal(env.Payload, &out); err != nil {
		t.Fatalf("failed to unmarshal payload: %v", err)
	}

	if out.DriverNumber != 16 || out.LapDuration != 81.842 {
		t.Errorf("payload mismatch: %+v", out)
	}
}

func TestTopicConstants(t *testing.T) {
	expectedTopics := []string{
		kafka.TopicSessionEvents,
		kafka.TopicTelemetryRaw,
		kafka.TopicDriverPositions,
		kafka.TopicLapEvents,
		kafka.TopicPitStopEvents,
		kafka.TopicRaceControl,
		kafka.TopicReplayEvents,
	}

	for _, topic := range expectedTopics {
		if topic == "" {
			t.Errorf("topic name cannot be empty")
		}
	}
}

