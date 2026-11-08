package strategy

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/interfaces/http/response"
)

// Handler handles HTTP requests for tyre and pit stop intelligence.
type Handler struct {
	service *Service
}

// NewHandler initializes a new strategy handler.
func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

// RegisterRoutes mounts strategy endpoints to the router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	sessions := rg.Group("/sessions/:sessionKey")
	{
		sessions.GET("/strategy", h.GetSessionStrategy)
	}
}

// GetSessionStrategy returns tyre stints and pit stops for a session.
// GET /api/v1/sessions/:sessionKey/strategy
func (h *Handler) GetSessionStrategy(c *gin.Context) {
	sessionKey, err := strconv.Atoi(c.Param("sessionKey"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "sessionKey must be an integer")
		return
	}

	overview, err := h.service.GetSessionStrategy(c.Request.Context(), sessionKey)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	response.Success(c, http.StatusOK, overview)
}

