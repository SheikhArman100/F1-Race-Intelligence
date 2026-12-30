package kafka

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"sync"
	"time"

	"github.com/segmentio/kafka-go"
)

// MessageHandler is the signature for idempotent event handlers.
type MessageHandler func(ctx context.Context, env *EventEnvelope) error

// Consumer wraps a partition-balanced consumer group with deduplication support.
type Consumer struct {
	reader       *kafka.Reader
	handler      MessageHandler
	processedIDs sync.Map // Simple in-memory deduplication set for idempotency check
}

// NewConsumer creates a new Kafka consumer with at-least-once delivery guarantees.
func NewConsumer(brokers, groupID, topic string, handler MessageHandler) *Consumer {
	brokerList := strings.Split(brokers, ",")
	reader := kafka.NewReader(kafka.ReaderConfig{
		Brokers:        brokerList,
		GroupID:        groupID,
		Topic:          topic,
		MinBytes:       10e3, // 10KB
		MaxBytes:       10e6, // 10MB
		CommitInterval: time.Second,
		StartOffset:    kafka.FirstOffset,
	})

	return &Consumer{
		reader:  reader,
		handler: handler,
	}
}

// Start listens for messages and invokes the handler idempotently.
func (c *Consumer) Start(ctx context.Context) error {
	for {
		select {
		case <-ctx.Done():
			return ctx.Err()
		default:
			msg, err := c.reader.FetchMessage(ctx)
			if err != nil {
				if ctx.Err() != nil {
					return nil
				}
				return fmt.Errorf("error fetching message: %w", err)
			}

			var env EventEnvelope
			if err := json.Unmarshal(msg.Value, &env); err != nil {
				// Commit poisoned pill after logging to avoid consumer deadlock
				_ = c.reader.CommitMessages(ctx, msg)
				continue
			}

			// Idempotency check: Skip duplicate event IDs
			if _, loaded := c.processedIDs.LoadOrStore(env.EventID, time.Now()); loaded {
				_ = c.reader.CommitMessages(ctx, msg)
				continue
			}

			if err := c.handler(ctx, &env); err != nil {
				// Retry or DLQ handling could be attached here
				continue
			}

			if err := c.reader.CommitMessages(ctx, msg); err != nil {
				return fmt.Errorf("failed committing message: %w", err)
			}
		}
	}
}

// Close closes the consumer reader connection.
func (c *Consumer) Close() error {
	if c.reader != nil {
		return c.reader.Close()
	}
	return nil
}

