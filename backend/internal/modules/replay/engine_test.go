package replay

import (
	"context"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
)

func TestReplayEngineControls(t *testing.T) {
	engine := NewReplayEngine(nil, nil, nil, nil)

	assert.Equal(t, StateStopped, engine.state)
	assert.Equal(t, 1.0, engine.playbackSpeed)
	assert.Equal(t, 0, engine.elapsedSeconds)

	// Test Speed Controls
	engine.SetSpeed(2.0)
	assert.Equal(t, 2.0, engine.playbackSpeed)

	engine.SetSpeed(10.0)
	assert.Equal(t, 10.0, engine.playbackSpeed)

	// Clamp boundaries
	engine.SetSpeed(15.0)
	assert.Equal(t, 10.0, engine.playbackSpeed)

	engine.SetSpeed(0.1)
	assert.Equal(t, 0.5, engine.playbackSpeed)

	// Deterministic seek bounds
	snap, err := engine.Seek(context.Background(), 1200)
	assert.NoError(t, err)
	assert.Equal(t, 1200, engine.elapsedSeconds)
	assert.Equal(t, 1200, snap.ElapsedSeconds)

	_, _ = engine.Seek(context.Background(), -50)
	assert.Equal(t, 0, engine.elapsedSeconds)

	_, _ = engine.Seek(context.Background(), 999999)
	assert.Equal(t, engine.maxSeconds, engine.elapsedSeconds)
	_ = snap
}

func TestReplayTimestampConsistency(t *testing.T) {
	baseTime := time.Date(2024, 9, 1, 13, 3, 0, 0, time.UTC)
	elapsed := 300 // 5 minutes
	calcTime := baseTime.Add(time.Duration(elapsed) * time.Second)

	assert.Equal(t, "2024-09-01T13:08:00Z", calcTime.Format(time.RFC3339))
}
