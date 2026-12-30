package ws

import (
	"encoding/json"
	"time"
)

// MessageType indicates WebSocket payload structure.
type MessageType string

const (
	TypeSubscribe   MessageType = "SUBSCRIBE"   // Client -> Server: join session feed
	TypeUnsubscribe MessageType = "UNSUBSCRIBE" // Client -> Server: leave feed
	TypePing        MessageType = "PING"        // Heartbeat probe
	TypePong        MessageType = "PONG"        // Heartbeat response
	TypeReplayTick  MessageType = "REPLAY_TICK" // Server -> Client: broadcast snapshot
	TypeControlCmd  MessageType = "CONTROL"     // Client -> Server: play/pause/seek from WS
	TypeErrorMsg    MessageType = "ERROR"
)

// WSMessage is the standardized framing contract for all WebSocket packets.
type WSMessage struct {
	Type       MessageType     `json:"type"`
	SessionKey int             `json:"session_key,omitempty"`
	Timestamp  time.Time       `json:"timestamp"`
	Payload    json.RawMessage `json:"payload,omitempty"`
}

// SubscriptionPayload contains topic/session details.
type SubscriptionPayload struct {
	SessionKey int    `json:"session_key"`
	Topic      string `json:"topic,omitempty"` // e.g. "replay", "telemetry"
}

// ControlPayload allows client to control replay clock directly via socket.
type ControlPayload struct {
	Action  string  `json:"action"` // PLAY, PAUSE, SEEK, RESET
	Seconds int     `json:"seconds,omitempty"`
	Speed   float64 `json:"speed,omitempty"`
}

