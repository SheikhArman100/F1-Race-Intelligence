package metrics

import (
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promauto"
)

// Prometheus metric collectors for F1 Race Intelligence platform.
var (
	// HTTP Requests
	HTTPRequestsTotal = promauto.NewCounterVec(
		prometheus.CounterOpts{
			Namespace: "f1",
			Subsystem: "http",
			Name:      "requests_total",
			Help:      "Total number of HTTP requests processed by endpoint and status.",
		},
		[]string{"method", "path", "status"},
	)

	HTTPRequestDurationSeconds = promauto.NewHistogramVec(
		prometheus.HistogramOpts{
			Namespace: "f1",
			Subsystem: "http",
			Name:      "request_duration_seconds",
			Help:      "Histogram of HTTP request latencies in seconds.",
			Buckets:   []float64{0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5},
		},
		[]string{"method", "path"},
	)

	// WebSocket Hub Metrics
	WSActiveConnections = promauto.NewGauge(
		prometheus.GaugeOpts{
			Namespace: "f1",
			Subsystem: "ws",
			Name:      "active_connections",
			Help:      "Current number of connected WebSocket clients.",
		},
	)

	WSMessagesBroadcastTotal = promauto.NewCounterVec(
		prometheus.CounterOpts{
			Namespace: "f1",
			Subsystem: "ws",
			Name:      "messages_broadcast_total",
			Help:      "Total messages broadcast across WebSocket hub by message type.",
		},
		[]string{"type"},
	)

	// Replay Engine Metrics
	ReplayTicksTotal = promauto.NewCounter(
		prometheus.CounterOpts{
			Namespace: "f1",
			Subsystem: "replay",
			Name:      "ticks_total",
			Help:      "Total clock ticks executed by historical race replay engine.",
		},
	)

	ReplayCurrentElapsedSeconds = promauto.NewGauge(
		prometheus.GaugeOpts{
			Namespace: "f1",
			Subsystem: "replay",
			Name:      "current_elapsed_seconds",
			Help:      "Current simulated race elapsed seconds in replay clock.",
		},
	)

	// Ingestion & Event Pipeline
	KafkaEventsPublishedTotal = promauto.NewCounterVec(
		prometheus.CounterOpts{
			Namespace: "f1",
			Subsystem: "kafka",
			Name:      "events_published_total",
			Help:      "Total events dispatched to Kafka topics.",
		},
		[]string{"topic"},
	)

	RedisCacheOperationsTotal = promauto.NewCounterVec(
		prometheus.CounterOpts{
			Namespace: "f1",
			Subsystem: "redis",
			Name:      "cache_operations_total",
			Help:      "Total Redis cache operations by operation and result status.",
		},
		[]string{"operation", "status"},
	)
)

