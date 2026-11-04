package historical

import (
	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/platform/database"
)

// Module encapsulates all dependencies for the Historical F1 bounded context.
type Module struct {
	Repo    *Repository
	Service *Service
	Handler *Handler
}

// NewModule initializes the repository, service, and HTTP handler for the Historical module.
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

// RegisterRoutes mounts all module routes to the given Gin RouterGroup.
func (m *Module) RegisterRoutes(rg *gin.RouterGroup) {
	m.Handler.RegisterRoutes(rg)
}

