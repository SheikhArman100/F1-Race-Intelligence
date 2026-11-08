package replay

import (
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/f1-race-intelligence/backend/internal/platform/cache"
	"github.com/f1-race-intelligence/backend/internal/platform/kafka"
	"github.com/f1-race-intelligence/backend/internal/platform/ws"
)

// Module encapsulates the Replay routes and engine.
type Module struct {
	Engine  *ReplayEngine
	Handler *Handler
}

// NewModule initializes the replay engine and handler.
func NewModule(db *pgxpool.Pool, kp *kafka.Producer, rc *cache.RedisClient, hub *ws.Hub) *Module {
	engine := NewReplayEngine(db, kp, rc, hub)
	handler := NewHandler(engine)
	return &Module{
		Engine:  engine,
		Handler: handler,
	}
}

// RegisterRoutes registers the replay endpoints on the Gin router group.
func (m *Module) RegisterRoutes(r *gin.RouterGroup) {
	replay := r.Group("/replay")
	{
		replay.GET("/sessions", m.Handler.GetSessions)
		replay.GET("/state", m.Handler.GetState)
		replay.POST("/play", m.Handler.Play)
		replay.POST("/pause", m.Handler.Pause)
		replay.POST("/seek", m.Handler.Seek)
		replay.POST("/reset", m.Handler.Reset)
		replay.POST("/speed", m.Handler.SetSpeed)
	}
}

