package streaming

import (
	"github.com/gin-gonic/gin"

	pkgKafka "github.com/f1-race-intelligence/backend/internal/platform/kafka"
)

// Module encapsulates Kafka streaming infrastructure and endpoints.
type Module struct {
	Producer *pkgKafka.Producer
	Handler  *Handler
}

// NewModule initializes the streaming module components.
func NewModule(brokers string) *Module {
	producer := pkgKafka.NewProducer(brokers)
	handler := NewHandler(brokers, producer)

	return &Module{
		Producer: producer,
		Handler:  handler,
	}
}

// RegisterRoutes registers streaming routes.
func (m *Module) RegisterRoutes(rg *gin.RouterGroup) {
	m.Handler.RegisterRoutes(rg)
}

