package live

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/interfaces/http/response"
	"github.com/f1-race-intelligence/backend/internal/platform/cache"
)

// Handler handles HTTP queries for Redis-backed fast live state projections.
type Handler struct {
	redisClient *cache.RedisClient
}

// NewHandler initializes live state HTTP handler.
func NewHandler(rc *cache.RedisClient) *Handler {
	return &Handler{redisClient: rc}
}

// GetSessionLiveState retrieves current cached session projection and driver states.
// GET /api/v1/live/sessions/:sessionKey/state
func (h *Handler) GetSessionLiveState(c *gin.Context) {
	keyParam := c.Param("sessionKey")
	sessionKey, err := strconv.Atoi(keyParam)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "sessionKey must be an integer")
		return
	}

	ctx := c.Request.Context()
	sessProj, err := h.redisClient.GetSessionProjection(ctx, sessionKey)
	if err != nil {
		response.Error(c, http.StatusNotFound, "NOT_FOUND", "no live projection found in cache for session: "+keyParam)
		return
	}

	drivers, _ := h.redisClient.GetDriverProjections(ctx, sessionKey)

	response.Success(c, http.StatusOK, gin.H{
		"session": sessProj,
		"drivers": drivers,
		"cached":  true,
		"is_stale": sessProj.IsStale,
	})
}

// InvalidateSession clears Redis cache for a given session.
// POST /api/v1/live/sessions/:sessionKey/invalidate
func (h *Handler) InvalidateSession(c *gin.Context) {
	keyParam := c.Param("sessionKey")
	sessionKey, err := strconv.Atoi(keyParam)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "sessionKey must be an integer")
		return
	}

	if err := h.redisClient.InvalidateSession(c.Request.Context(), sessionKey); err != nil {
		response.Error(c, http.StatusInternalServerError, "CACHE_ERROR", "failed to invalidate session cache: "+err.Error())
		return
	}

	response.Success(c, http.StatusOK, gin.H{
		"session_key": sessionKey,
		"invalidated": true,
	})
}

// GetCacheMetrics returns Redis connection health and key metrics.
// GET /api/v1/live/metrics
func (h *Handler) GetCacheMetrics(c *gin.Context) {
	metrics, err := h.redisClient.GetMetrics(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "CACHE_ERROR", "failed to read cache metrics: "+err.Error())
		return
	}
	response.Success(c, http.StatusOK, metrics)
}
