package analytics

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/interfaces/http/response"
)

// Handler handles HTTP requests for championship standings and clinching analytics.
type Handler struct {
	service *StandingsService
}

// NewHandler initializes a new analytics handler.
func NewHandler(service *StandingsService) *Handler {
	return &Handler{service: service}
}

// RegisterRoutes mounts analytics endpoints to the router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	analytics := rg.Group("/analytics")
	{
		analytics.GET("/seasons/:year/standings", h.GetSeasonStandings)
		analytics.GET("/points-rules", h.GetPointsRules)
	}
}

// GetSeasonStandings returns driver and constructor standings with clinching projections.
// GET /api/v1/analytics/seasons/:year/standings
func (h *Handler) GetSeasonStandings(c *gin.Context) {
	yearParam := c.Param("year")
	year, err := strconv.Atoi(yearParam)
	if err != nil {
		year = 2024
	}

	res := h.service.GetSeasonStandings(c.Request.Context(), year)
	response.Success(c, http.StatusOK, res)
}

// GetPointsRules returns the historical list of points systems.
// GET /api/v1/analytics/points-rules
func (h *Handler) GetPointsRules(c *gin.Context) {
	response.Success(c, http.StatusOK, PointsRuleRegistry)
}

