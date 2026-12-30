package analytics

import (
	"github.com/gin-gonic/gin"
)

// Module encapsulates championship analytics and prediction scenarios.
type Module struct {
	Service *StandingsService
	Handler *Handler
}

// NewModule initializes the analytics module.
func NewModule() *Module {
	svc := NewStandingsService()
	handler := NewHandler(svc)
	return &Module{
		Service: svc,
		Handler: handler,
	}
}

// RegisterRoutes registers endpoints under /api/v1/analytics.
func (m *Module) RegisterRoutes(rg *gin.RouterGroup) {
	m.Handler.RegisterRoutes(rg)
}

