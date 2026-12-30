package kafka

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/segmentio/kafka-go"
)

// Producer manages publishing event envelopes to Kafka topics.
type Producer struct {
	writer *kafka.Writer
}

// NewProducer initializes a new Kafka writer with retry and batching configurations.
func NewProducer(brokers string) *Producer {
	brokerList := strings.Split(brokers, ",")
	writer := &kafka.Writer{
		Addr:         kafka.TCP(brokerList...),
		Balancer:     &kafka.Hash{},
		MaxAttempts:  3,
		BatchTimeout: 10 * time.Millisecond,
		Async:        false, // Synchronous delivery for reliable pipeline
	}

	return &Producer{writer: writer}
}

// Publish serializes and sends an EventEnvelope to the specified Kafka topic.
func (p *Producer) Publish(ctx context.Context, topic string, env *EventEnvelope) error {
	data, err := json.Marshal(env)
	if err != nil {
		return fmt.Errorf("failed to marshal event envelope: %w", err)
	}

	msg := kafka.Message{
		Topic: topic,
		Key:   []byte(env.PartitionKey),
		Value: data,
		Time:  env.Timestamp,
	}

	if err := p.writer.WriteMessages(ctx, msg); err != nil {
		return fmt.Errorf("failed to write message to topic %s: %w", topic, err)
	}

	return nil
}

// Close gracefully flushes and closes the Kafka writer.
func (p *Producer) Close() error {
	if p.writer != nil {
		return p.writer.Close()
	}
	return nil
}

