package strategy

import (
	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/platform/database"
)

// Module encapsulates tyre and pit strategy functionality.
type Module struct {
	Repo    *Repository
	Service *Service
	Handler *Handler
}

// NewModule initializes the strategy module components.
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

// RegisterRoutes mounts strategy routes to the router group.
func (m *Module) RegisterRoutes(rg *gin.RouterGroup) {
	m.Handler.RegisterRoutes(rg)
}

