package telemetry

import (
	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/platform/database"
)

// Module encapsulates telemetry and lap analytics functionality.
type Module struct {
	Repo    *Repository
	Service *Service
	Handler *Handler
}

// NewModule initializes the telemetry module components.
func NewModule(db *database.Pool) *Module {
	repo := NewRepository(db)
	svc := NewService(repo)
	handler := NewHandler(svc)

	return &Module{
		Repo:    repo,
		Service: svc,
		Handler: handler,
	}
}

// RegisterRoutes mounts all telemetry endpoints to the router group.
func (m *Module) RegisterRoutes(rg *gin.RouterGroup) {
	m.Handler.RegisterRoutes(rg)
}

