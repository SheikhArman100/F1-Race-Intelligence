package http_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/stretchr/testify/assert"

	httpInterface "github.com/f1-race-intelligence/backend/internal/interfaces/http"
	"github.com/f1-race-intelligence/backend/internal/platform/config"
)

func TestLivezEndpoint(t *testing.T) {
	cfg := &config.Config{Environment: "test"}
	router := httpInterface.SetupRouter(cfg, nil)

	w := httptest.NewRecorder()
	req, _ := http.NewRequest(http.MethodGet, "/livez", nil)
	router.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)
	assert.NotEmpty(t, w.Header().Get("X-Request-ID"))

	var body map[string]any
	err := json.Unmarshal(w.Body.Bytes(), &body)
	assert.NoError(t, err)

	data := body["data"].(map[string]any)
	assert.Equal(t, "UP", data["status"])
}

func TestAPIInfoEndpoint(t *testing.T) {
	cfg := &config.Config{Environment: "development"}
	router := httpInterface.SetupRouter(cfg, nil)

	w := httptest.NewRecorder()
	req, _ := http.NewRequest(http.MethodGet, "/api/v1/info", nil)
	router.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)
	assert.NotEmpty(t, w.Header().Get("X-Request-ID"))

	var body map[string]any
	err := json.Unmarshal(w.Body.Bytes(), &body)
	assert.NoError(t, err)

	data := body["data"].(map[string]any)
	assert.Equal(t, "f1-race-intelligence", data["app"])
	assert.Equal(t, "1.0.0", data["version"])
}

func TestNotFoundEndpoint(t *testing.T) {
	cfg := &config.Config{Environment: "test"}
	router := httpInterface.SetupRouter(cfg, nil)

	w := httptest.NewRecorder()
	req, _ := http.NewRequest(http.MethodGet, "/api/v1/non-existent", nil)
	router.ServeHTTP(w, req)

	assert.Equal(t, http.StatusNotFound, w.Code)
	assert.NotEmpty(t, w.Header().Get("X-Request-ID"))

	var body map[string]any
	err := json.Unmarshal(w.Body.Bytes(), &body)
	assert.NoError(t, err)

	errMap := body["error"].(map[string]any)
	assert.Equal(t, "NOT_FOUND", errMap["code"])
}

