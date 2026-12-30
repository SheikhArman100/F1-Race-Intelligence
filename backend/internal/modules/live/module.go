package live

import (
	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/platform/cache"
)

// Module registers routes for live race projection and Redis cache inspection.
type Module struct {
	Handler *Handler
}

// NewModule initializes the Live state module.
func NewModule(rc *cache.RedisClient) *Module {
	return &Module{
		Handler: NewHandler(rc),
	}
}

// RegisterRoutes registers endpoints under /api/v1/live.
func (m *Module) RegisterRoutes(r *gin.RouterGroup) {
	live := r.Group("/live")
	{
		live.GET("/provider/status", m.Handler.GetProviderStatus)
		live.GET("/sessions/:sessionKey/state", m.Handler.GetSessionLiveState)
		live.GET("/sessions/:sessionKey/race-control", m.Handler.GetLiveRaceControlEvents)
		live.POST("/sessions/:sessionKey/invalidate", m.Handler.InvalidateSession)
		live.GET("/metrics", m.Handler.GetCacheMetrics)
	}
}

