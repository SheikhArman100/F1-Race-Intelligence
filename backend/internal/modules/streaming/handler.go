package streaming

import (
	"context"
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/segmentio/kafka-go"

	"github.com/f1-race-intelligence/backend/internal/interfaces/http/response"
	pkgKafka "github.com/f1-race-intelligence/backend/internal/platform/kafka"
)

// TopicSummary represents partition and metadata details for a Kafka topic.
type TopicSummary struct {
	Name       string `json:"name"`
	Partitions int    `json:"partitions"`
	Status     string `json:"status"`
}

// Handler provides streaming endpoints and health/metadata visibility.
type Handler struct {
	brokers  string
	producer *pkgKafka.Producer
}

// NewHandler initializes a new streaming handler.
func NewHandler(brokers string, producer *pkgKafka.Producer) *Handler {
	return &Handler{
		brokers:  brokers,
		producer: producer,
	}
}

// RegisterRoutes registers streaming routes with the router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	streaming := rg.Group("/streaming")
	{
		streaming.GET("/topics", h.GetTopics)
		streaming.POST("/test-event", h.PublishTestEvent)
	}
}

// GetTopics inspects the Kafka broker and returns configured topic metadata.
// GET /api/v1/streaming/topics
func (h *Handler) GetTopics(c *gin.Context) {
	conn, err := kafka.Dial("tcp", h.brokers)
	if err != nil {
		response.Error(c, http.StatusServiceUnavailable, "KAFKA_UNAVAILABLE", fmt.Sprintf("cannot dial kafka: %v", err))
		return
	}
	defer conn.Close()

	partitions, err := conn.ReadPartitions()
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "KAFKA_ERROR", fmt.Sprintf("cannot read partitions: %v", err))
		return
	}

	topicPartitionCounts := make(map[string]int)
	for _, p := range partitions {
		topicPartitionCounts[p.Topic]++
	}

	standardTopics := []string{
		pkgKafka.TopicSessionEvents,
		pkgKafka.TopicTelemetryRaw,
		pkgKafka.TopicDriverPositions,
		pkgKafka.TopicLapEvents,
		pkgKafka.TopicPitStopEvents,
		pkgKafka.TopicRaceControl,
		pkgKafka.TopicReplayEvents,
	}

	summaries := make([]TopicSummary, 0, len(standardTopics))
	for _, name := range standardTopics {
		count := topicPartitionCounts[name]
		status := "READY"
		if count == 0 {
			status = "NOT_FOUND"
		}
		summaries = append(summaries, TopicSummary{
			Name:       name,
			Partitions: count,
			Status:     status,
		})
	}

	response.Success(c, http.StatusOK, summaries)
}

// PublishTestEvent publishes a diagnostic test event envelope to verify pipeline health.
// POST /api/v1/streaming/test-event
func (h *Handler) PublishTestEvent(c *gin.Context) {
	if h.producer == nil {
		response.Error(c, http.StatusServiceUnavailable, "PRODUCER_NOT_CONFIGURED", "kafka producer is not initialized")
		return
	}

	envelope, err := pkgKafka.NewEnvelope(
		"diagnostic.ping",
		9159,
		"system",
		"SIMULATED",
		gin.H{"status": "ok", "message": "Phase 8 Kafka event pipeline operational"},
	)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "ENVELOPE_ERROR", err.Error())
		return
	}

	if err := h.producer.Publish(context.Background(), pkgKafka.TopicReplayEvents, envelope); err != nil {
		response.Error(c, http.StatusInternalServerError, "PUBLISH_ERROR", err.Error())
		return
	}

	response.Success(c, http.StatusOK, envelope)
}

