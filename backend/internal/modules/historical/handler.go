package historical

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/interfaces/http/response"
)

// Handler serves HTTP endpoints for the Historical module.
type Handler struct {
	svc *Service
}

// NewHandler creates a new historical HTTP handler.
func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

// RegisterRoutes mounts all historical routes to the provided router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	rg.GET("/seasons", h.ListSeasons)
	rg.GET("/circuits", h.ListCircuits)
	rg.GET("/circuits/:circuitId", h.GetCircuit)
	rg.GET("/circuits/:circuitId/layouts", h.ListCircuitLayouts)
	rg.GET("/layouts/:layoutId", h.GetCircuitLayout)
	rg.GET("/drivers", h.ListDrivers)
	rg.GET("/drivers/:driverId", h.GetDriver)
	rg.GET("/constructors", h.ListConstructors)
	rg.GET("/seasons/:season/races", h.ListSeasonRaces)
	rg.GET("/seasons/:season/races/:round/results", h.GetRaceResults)
}

// ListCircuitLayouts handles GET /circuits/:circuitId/layouts.
func (h *Handler) ListCircuitLayouts(c *gin.Context) {
	circuitID := c.Param("circuitId")
	if circuitID == "" {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAMETER", "circuitId is required")
		return
	}

	layouts, err := h.svc.GetCircuitLayouts(c.Request.Context(), circuitID)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed retrieving layouts")
		return
	}

	response.Success(c, http.StatusOK, layouts)
}

// GetCircuitLayout handles GET /layouts/:layoutId.
func (h *Handler) GetCircuitLayout(c *gin.Context) {
	layoutID := c.Param("layoutId")
	if layoutID == "" {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAMETER", "layoutId is required")
		return
	}

	layout, err := h.svc.GetCircuitLayoutByID(c.Request.Context(), layoutID)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed retrieving layout")
		return
	}
	if layout == nil {
		response.Error(c, http.StatusNotFound, "NOT_FOUND", "circuit layout not found")
		return
	}

	response.Success(c, http.StatusOK, layout)
}


// ListSeasons handles GET /seasons.
func (h *Handler) ListSeasons(c *gin.Context) {
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "50"))
	offset, _ := strconv.Atoi(c.DefaultQuery("offset", "0"))

	seasons, total, err := h.svc.GetSeasons(c.Request.Context(), limit, offset)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed retrieving seasons")
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": seasons,
		"pagination": gin.H{
			"total":  total,
			"limit":  limit,
			"offset": offset,
		},
	})
}

// ListCircuits handles GET /circuits.
func (h *Handler) ListCircuits(c *gin.Context) {
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "50"))
	offset, _ := strconv.Atoi(c.DefaultQuery("offset", "0"))

	circuits, total, err := h.svc.GetCircuits(c.Request.Context(), limit, offset)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed retrieving circuits")
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": circuits,
		"pagination": gin.H{
			"total":  total,
			"limit":  limit,
			"offset": offset,
		},
	})
}

// GetCircuit handles GET /circuits/:circuitId.
func (h *Handler) GetCircuit(c *gin.Context) {
	circuitID := c.Param("circuitId")
	if circuitID == "" {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAMETER", "circuitId is required")
		return
	}

	circuit, err := h.svc.GetCircuitByID(c.Request.Context(), circuitID)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed retrieving circuit")
		return
	}
	if circuit == nil {
		response.Error(c, http.StatusNotFound, "NOT_FOUND", "circuit not found")
		return
	}

	response.Success(c, http.StatusOK, circuit)
}

// ListDrivers handles GET /drivers.
func (h *Handler) ListDrivers(c *gin.Context) {
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "50"))
	offset, _ := strconv.Atoi(c.DefaultQuery("offset", "0"))

	drivers, total, err := h.svc.GetDrivers(c.Request.Context(), limit, offset)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed retrieving drivers")
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": drivers,
		"pagination": gin.H{
			"total":  total,
			"limit":  limit,
			"offset": offset,
		},
	})
}

// GetDriver handles GET /drivers/:driverId.
func (h *Handler) GetDriver(c *gin.Context) {
	driverID := c.Param("driverId")
	if driverID == "" {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAMETER", "driverId is required")
		return
	}

	driver, err := h.svc.GetDriverByID(c.Request.Context(), driverID)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed retrieving driver")
		return
	}
	if driver == nil {
		response.Error(c, http.StatusNotFound, "NOT_FOUND", "driver not found")
		return
	}

	response.Success(c, http.StatusOK, driver)
}

// ListConstructors handles GET /constructors.
func (h *Handler) ListConstructors(c *gin.Context) {
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "50"))
	offset, _ := strconv.Atoi(c.DefaultQuery("offset", "0"))

	constructors, total, err := h.svc.GetConstructors(c.Request.Context(), limit, offset)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed retrieving constructors")
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": constructors,
		"pagination": gin.H{
			"total":  total,
			"limit":  limit,
			"offset": offset,
		},
	})
}

// ListSeasonRaces handles GET /seasons/:season/races.
func (h *Handler) ListSeasonRaces(c *gin.Context) {
	seasonYear, err := strconv.Atoi(c.Param("season"))
	if err != nil || seasonYear < 1950 {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAMETER", "invalid season year")
		return
	}

	races, err := h.svc.GetRacesBySeason(c.Request.Context(), seasonYear)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed retrieving races for season")
		return
	}

	response.Success(c, http.StatusOK, races)
}

// GetRaceResults handles GET /seasons/:season/races/:round/results.
func (h *Handler) GetRaceResults(c *gin.Context) {
	seasonYear, err := strconv.Atoi(c.Param("season"))
	if err != nil || seasonYear < 1950 {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAMETER", "invalid season year")
		return
	}

	round, err := strconv.Atoi(c.Param("round"))
	if err != nil || round < 1 {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAMETER", "invalid round number")
		return
	}

	results, err := h.svc.GetRaceResults(c.Request.Context(), seasonYear, round)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed retrieving race results")
		return
	}

	response.Success(c, http.StatusOK, results)
}

