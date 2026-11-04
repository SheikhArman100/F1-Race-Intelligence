package handler

import (
	"context"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/interfaces/http/response"
	"github.com/f1-race-intelligence/backend/internal/platform/database"
)

// HealthHandler manages liveness and readiness health checks.
type HealthHandler struct {
	db *database.Pool
}

// NewHealthHandler creates a new HealthHandler.
func NewHealthHandler(db *database.Pool) *HealthHandler {
	return &HealthHandler{db: db}
}

// Live handles liveness probe (returns 200 if process is up).
func (h *HealthHandler) Live(c *gin.Context) {
	response.Success(c, http.StatusOK, gin.H{
		"status":    "UP",
		"timestamp": time.Now().UTC().Format(time.RFC3339),
	})
}

// Ready handles readiness probe (verifies database pool ping).
func (h *HealthHandler) Ready(c *gin.Context) {
	if h.db != nil {
		ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
		defer cancel()

		if err := h.db.Ping(ctx); err != nil {
			response.Error(c, http.StatusServiceUnavailable, "DATABASE_UNAVAILABLE", "database connection pool unhealthy")
			return
		}
	}

	response.Success(c, http.StatusOK, gin.H{
		"status":    "READY",
		"database":  "CONNECTED",
		"timestamp": time.Now().UTC().Format(time.RFC3339),
	})
}

