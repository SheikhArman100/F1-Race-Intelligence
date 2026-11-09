package strategy

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/interfaces/http/response"
)

// Handler handles HTTP requests for tyre and pit stop intelligence.
type Handler struct {
	service   *Service
	simulator *StrategySimulator
}

// NewHandler initializes a new strategy handler.
func NewHandler(service *Service) *Handler {
	return &Handler{
		service:   service,
		simulator: NewStrategySimulator(),
	}
}

// RegisterRoutes mounts strategy endpoints to the router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	sessions := rg.Group("/sessions/:sessionKey")
	{
		sessions.GET("/strategy", h.GetSessionStrategy)
		sessions.POST("/strategy/simulate", h.SimulateStrategy)
		sessions.POST("/strategy/compare", h.CompareStrategy)
	}
}

// SimulateStrategy runs a single hypothetical stint plan simulation.
// POST /api/v1/sessions/:sessionKey/strategy/simulate
func (h *Handler) SimulateStrategy(c *gin.Context) {
	var req SimulationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_BODY", err.Error())
		return
	}

	sessionKey, _ := strconv.Atoi(c.Param("sessionKey"))
	req.SessionKey = sessionKey

	res := h.simulator.Simulate(req, "Hypothetical Scenario Plan")
	response.Success(c, http.StatusOK, res)
}

// CompareStrategy evaluates a baseline strategy against a hypothetical alternative.
// POST /api/v1/sessions/:sessionKey/strategy/compare
func (h *Handler) CompareStrategy(c *gin.Context) {
	var req struct {
		Baseline     SimulationRequest `json:"baseline"`
		Hypothetical SimulationRequest `json:"hypothetical"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_BODY", err.Error())
		return
	}

	sessionKey, _ := strconv.Atoi(c.Param("sessionKey"))
	req.Baseline.SessionKey = sessionKey
	req.Hypothetical.SessionKey = sessionKey

	comparison := h.simulator.CompareEvaluations(req.Baseline, req.Hypothetical)
	response.Success(c, http.StatusOK, comparison)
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

