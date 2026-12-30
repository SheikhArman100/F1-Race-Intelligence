package replay

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/interfaces/http/response"
)

// Handler exposes HTTP API routes for the Replay Engine.
type Handler struct {
	engine *ReplayEngine
}

// NewHandler creates a new handler instance.
func NewHandler(engine *ReplayEngine) *Handler {
	return &Handler{engine: engine}
}

// GetSessions lists all recorded replay sessions.
// GET /api/v1/replay/sessions
func (h *Handler) GetSessions(c *gin.Context) {
	sessions, err := h.engine.GetSessions(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to list replay sessions: "+err.Error())
		return
	}
	response.Success(c, http.StatusOK, sessions)
}

// GetState returns current playback cursor and driver positions.
// GET /api/v1/replay/state
func (h *Handler) GetState(c *gin.Context) {
	snap, err := h.engine.Status(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to query replay state: "+err.Error())
		return
	}
	response.Success(c, http.StatusOK, snap)
}

// Seek moves playback to a specific elapsed second.
// POST /api/v1/replay/seek?seconds=300
func (h *Handler) Seek(c *gin.Context) {
	secondsParam := c.Query("seconds")
	if secondsParam == "" {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "missing required query parameter: seconds")
		return
	}

	seconds, err := strconv.Atoi(secondsParam)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "seconds must be an integer")
		return
	}

	snap, err := h.engine.Seek(c.Request.Context(), seconds)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to seek replay: "+err.Error())
		return
	}
	response.Success(c, http.StatusOK, snap)
}

// ControlRequest body for Play / Speed.
type ControlRequest struct {
	Speed float64 `json:"speed"` // 0.5, 1, 2, 5, 10
}

// Play starts or resumes the replay clock.
// POST /api/v1/replay/play
func (h *Handler) Play(c *gin.Context) {
	var req ControlRequest
	_ = c.ShouldBindJSON(&req)
	if req.Speed <= 0 {
		req.Speed = 1.0
	}

	if err := h.engine.Play(req.Speed); err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to start replay: "+err.Error())
		return
	}

	snap, _ := h.engine.Status(c.Request.Context())
	response.Success(c, http.StatusOK, snap)
}

// Pause stops replay progression while preserving current position.
// POST /api/v1/replay/pause
func (h *Handler) Pause(c *gin.Context) {
	h.engine.Pause()
	snap, _ := h.engine.Status(c.Request.Context())
	response.Success(c, http.StatusOK, snap)
}

// Reset rewinds the replay to 0.
// POST /api/v1/replay/reset
func (h *Handler) Reset(c *gin.Context) {
	snap, err := h.engine.Reset(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to reset replay: "+err.Error())
		return
	}
	response.Success(c, http.StatusOK, snap)
}

// SetSpeed updates clock speed multiplier.
// POST /api/v1/replay/speed?multiplier=2.0
func (h *Handler) SetSpeed(c *gin.Context) {
	multParam := c.Query("multiplier")
	if multParam == "" {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "missing required query parameter: multiplier")
		return
	}

	mult, err := strconv.ParseFloat(multParam, 64)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_PARAM", "multiplier must be a float")
		return
	}

	h.engine.SetSpeed(mult)
	snap, _ := h.engine.Status(c.Request.Context())
	response.Success(c, http.StatusOK, snap)
}

