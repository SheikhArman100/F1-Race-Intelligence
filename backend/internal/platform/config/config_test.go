package config_test

import (
	"os"
	"testing"

	"github.com/stretchr/testify/assert"

	"github.com/f1-race-intelligence/backend/internal/platform/config"
)

func TestConfigLoadDefaults(t *testing.T) {
	os.Clearenv()

	cfg, err := config.Load()
	assert.NoError(t, err)
	assert.Equal(t, "development", cfg.Environment)
	assert.Equal(t, "8080", cfg.Port)
	assert.Equal(t, "info", cfg.LogLevel)
	assert.Equal(t, int32(25), cfg.DBMaxConns)
	assert.Equal(t, int32(5), cfg.DBMinConns)
	assert.Contains(t, cfg.DatabaseURL, "postgres://postgres:postgres@localhost:5432/f1_race_intelligence")
}

func TestConfigCustomValues(t *testing.T) {
	os.Setenv("PORT", "9090")
	os.Setenv("APP_ENV", "production")
	os.Setenv("LOG_LEVEL", "debug")
	os.Setenv("DB_MAX_CONNS", "50")
	os.Setenv("DB_MIN_CONNS", "10")
	defer os.Clearenv()

	cfg, err := config.Load()
	assert.NoError(t, err)
	assert.Equal(t, "production", cfg.Environment)
	assert.Equal(t, "9090", cfg.Port)
	assert.Equal(t, "debug", cfg.LogLevel)
	assert.Equal(t, int32(50), cfg.DBMaxConns)
	assert.Equal(t, int32(10), cfg.DBMinConns)
}

