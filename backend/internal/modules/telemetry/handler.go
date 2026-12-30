package telemetry

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/interfaces/http/response"
)

// Handler exposes telemetry and lap endpoints.
type Handler struct {
	service *Service
}

// NewHandler creates a new telemetry handler.
func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

// RegisterRoutes mounts telemetry endpoints on the given router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	sessions := rg.Group("/sessions/:sessionKey")
	{
		sessions.GET("/drivers/:driverNumber/laps", h.GetDriverLaps)
		sessions.GET("/drivers/:driverNumber/laps/:lap/telemetry", h.GetDriverLapTelemetry)
		sessions.GET("/laps/:lap/compare", h.CompareLapTelemetry)
	}
}

// GetDriverLaps returns all recorded laps for a driver in a session.
// GET /api/v1/sessions/:sessionKey/drivers/:driverNumber/laps
func (h *Handler) GetDriverLaps(c *gin.Context) {
	sessionKey, err := strconv.Atoi(c.Param("sessionKey"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "sessionKey must be an integer")
		return
	}

	driverNumber, err := strconv.Atoi(c.Param("driverNumber"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "driverNumber must be an integer")
		return
	}

	laps, err := h.service.GetLaps(c.Request.Context(), sessionKey, driverNumber)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	if laps == nil {
		laps = []Lap{}
	}

	response.Success(c, http.StatusOK, laps)
}

// GetDriverLapTelemetry returns bounded high-frequency telemetry samples for a driver on a lap.
// GET /api/v1/sessions/:sessionKey/drivers/:driverNumber/laps/:lap/telemetry
func (h *Handler) GetDriverLapTelemetry(c *gin.Context) {
	sessionKey, err := strconv.Atoi(c.Param("sessionKey"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "sessionKey must be an integer")
		return
	}

	driverNumber, err := strconv.Atoi(c.Param("driverNumber"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "driverNumber must be an integer")
		return
	}

	lapNumber, err := strconv.Atoi(c.Param("lap"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "lap must be an integer")
		return
	}

	points, err := h.service.GetTelemetry(c.Request.Context(), sessionKey, driverNumber, lapNumber)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	if points == nil {
		points = []TelemetryPoint{}
	}

	response.Success(c, http.StatusOK, points)
}

// CompareLapTelemetry returns side-by-side telemetry for two drivers on the same lap.
// GET /api/v1/sessions/:sessionKey/laps/:lap/compare?driver1=55&driver2=1
func (h *Handler) CompareLapTelemetry(c *gin.Context) {
	sessionKey, err := strconv.Atoi(c.Param("sessionKey"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "sessionKey must be an integer")
		return
	}

	lapNumber, err := strconv.Atoi(c.Param("lap"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "lap must be an integer")
		return
	}

	driver1Str := c.Query("driver1")
	driver2Str := c.Query("driver2")
	if driver1Str == "" || driver2Str == "" {
		response.Error(c, http.StatusBadRequest, "INVALID_QUERY", "driver1 and driver2 query params are required")
		return
	}

	driver1, err := strconv.Atoi(driver1Str)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "driver1 must be an integer")
		return
	}

	driver2, err := strconv.Atoi(driver2Str)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "driver2 must be an integer")
		return
	}

	comp, err := h.service.CompareTelemetry(c.Request.Context(), sessionKey, lapNumber, driver1, driver2)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	response.Success(c, http.StatusOK, comp)
}

