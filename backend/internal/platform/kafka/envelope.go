package kafka

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// Standard Topic Names for F1 Streaming Architecture
const (
	TopicSessionEvents    = "f1.session.events"
	TopicTelemetryRaw     = "f1.telemetry.raw"
	TopicDriverPositions  = "f1.driver.positions"
	TopicLapEvents        = "f1.lap.events"
	TopicPitStopEvents    = "f1.pitstop.events"
	TopicRaceControl      = "f1.racecontrol.events"
	TopicReplayEvents     = "f1.replay.events"
)

// EventEnvelope is the immutable, versioned wrapper for all messages published to Kafka.
type EventEnvelope struct {
	EventID        string          `json:"event_id"`
	EventType      string          `json:"event_type"`
	Version        string          `json:"version"` // Semver e.g., "1.0.0"
	SessionKey     int             `json:"session_key"`
	Timestamp      time.Time       `json:"timestamp"`
	PartitionKey   string          `json:"partition_key"`
	DataProvenance string          `json:"data_provenance"` // RECORDED, DERIVED, ESTIMATED
	Payload        json.RawMessage `json:"payload"`
}

// NewEnvelope creates a new standard event envelope.
func NewEnvelope(eventType string, sessionKey int, partitionKey, provenance string, payload any) (*EventEnvelope, error) {
	bytes, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}

	return &EventEnvelope{
		EventID:        uuid.New().String(),
		EventType:      eventType,
		Version:        "1.0.0",
		SessionKey:     sessionKey,
		Timestamp:      time.Now().UTC(),
		PartitionKey:   partitionKey,
		DataProvenance: provenance,
		Payload:        bytes,
	}, nil
}

