package ws

import (
	"encoding/json"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
)

func TestWSMessageContracts(t *testing.T) {
	msg := WSMessage{
		Type:       TypePing,
		SessionKey: 9159,
		Timestamp:  time.Now().UTC(),
	}

	bytes, err := json.Marshal(msg)
	assert.NoError(t, err)

	var decoded WSMessage
	err = json.Unmarshal(bytes, &decoded)
	assert.NoError(t, err)
	assert.Equal(t, TypePing, decoded.Type)
	assert.Equal(t, 9159, decoded.SessionKey)
}

func TestHubClientManagement(t *testing.T) {
	hub := NewHub()
	assert.Equal(t, 0, hub.ClientCount())

	// Test control wire function registration
	called := false
	hub.SetControlHandler(func(sessionKey int, action string, seconds int, speed float64) error {
		called = true
		assert.Equal(t, 9159, sessionKey)
		assert.Equal(t, "PLAY", action)
		assert.Equal(t, 2.0, speed)
		return nil
	})

	assert.NotNil(t, hub.controlFn)
	_ = hub.controlFn(9159, "PLAY", 0, 2.0)
	assert.True(t, called)
}

