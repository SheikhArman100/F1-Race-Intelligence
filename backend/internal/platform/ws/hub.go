package ws

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

const (
	writeWait      = 10 * time.Second
	pongWait       = 60 * time.Second
	pingPeriod     = (pongWait * 9) / 10
	maxMessageSize = 65536
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true // Origin filtering managed at reverse proxy/CORS layer
	},
}

// Client represents a single active WebSocket connection.
type Client struct {
	hub        *Hub
	conn       *websocket.Conn
	send       chan []byte
	sessionKey int
}

// Hub manages active clients, topic subscriptions, and broadcast channels.
type Hub struct {
	mu         sync.RWMutex
	clients    map[*Client]bool
	broadcast  chan []byte
	register   chan *Client
	unregister chan *Client
	controlFn  func(sessionKey int, action string, seconds int, speed float64) error
}

// NewHub initializes a new WebSocket Hub.
func NewHub() *Hub {
	return &Hub{
		clients:    make(map[*Client]bool),
		broadcast:  make(chan []byte, 256),
		register:   make(chan *Client),
		unregister: make(chan *Client),
	}
}

// SetControlHandler wires control messages received from socket to engine.
func (h *Hub) SetControlHandler(fn func(sessionKey int, action string, seconds int, speed float64) error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.controlFn = fn
}

// Run starts the event dispatch loop.
func (h *Hub) Run() {
	for {
		select {
		case client := <-h.register:
			h.mu.Lock()
			h.clients[client] = true
			h.mu.Unlock()
			slog.Debug("ws client connected", "clients", len(h.clients))

		case client := <-h.unregister:
			h.mu.Lock()
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client.send)
			}
			h.mu.Unlock()
			slog.Debug("ws client disconnected", "clients", len(h.clients))

		case message := <-h.broadcast:
			h.mu.RLock()
			for client := range h.clients {
				select {
				case client.send <- message:
				default:
					// Slow consumer / blocked buffer: drop client gracefully to prevent head-of-line blocking
					close(client.send)
					delete(h.clients, client)
				}
			}
			h.mu.RUnlock()
		}
	}
}

// BroadcastTick serializes and pushes a live replay snapshot to all subscribed clients.
func (h *Hub) BroadcastTick(sessionKey int, snapshot any) {
	payloadBytes, err := json.Marshal(snapshot)
	if err != nil {
		return
	}

	msg := WSMessage{
		Type:       TypeReplayTick,
		SessionKey: sessionKey,
		Timestamp:  time.Now().UTC(),
		Payload:    payloadBytes,
	}

	data, err := json.Marshal(msg)
	if err != nil {
		return
	}

	select {
	case h.broadcast <- data:
	default:
		slog.Warn("ws broadcast channel saturated, frame dropped")
	}
}

// ClientCount returns the number of active connected clients.
func (h *Hub) ClientCount() int {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return len(h.clients)
}

// HandleWS upgrades HTTP connection to WebSocket and attaches to Hub.
func (h *Hub) HandleWS(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		slog.Error("failed to upgrade websocket", "error", err)
		return
	}

	client := &Client{
		hub:        h,
		conn:       conn,
		send:       make(chan []byte, 64),
		sessionKey: 9159, // default Monza
	}

	h.register <- client

	go client.writePump()
	go client.readPump()
}

func (c *Client) readPump() {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()

	c.conn.SetReadLimit(maxMessageSize)
	_ = c.conn.SetReadDeadline(time.Now().Add(pongWait))
	c.conn.SetPongHandler(func(string) error {
		_ = c.conn.SetReadDeadline(time.Now().Add(pongWait))
		return nil
	})

	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			break
		}

		var wsMsg WSMessage
		if err := json.Unmarshal(message, &wsMsg); err != nil {
			continue
		}

		switch wsMsg.Type {
		case TypePing:
			pong := WSMessage{Type: TypePong, Timestamp: time.Now().UTC()}
			bytes, _ := json.Marshal(pong)
			select {
			case c.send <- bytes:
			default:
			}

		case TypeSubscribe:
			var sub SubscriptionPayload
			if err := json.Unmarshal(wsMsg.Payload, &sub); err == nil && sub.SessionKey > 0 {
				c.sessionKey = sub.SessionKey
			}

		case TypeControlCmd:
			var ctrl ControlPayload
			if err := json.Unmarshal(wsMsg.Payload, &ctrl); err == nil {
				c.hub.mu.RLock()
				handler := c.hub.controlFn
				c.hub.mu.RUnlock()
				if handler != nil {
					_ = handler(c.sessionKey, ctrl.Action, ctrl.Seconds, ctrl.Speed)
				}
			}
		}
	}
}

func (c *Client) writePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		c.conn.Close()
	}()

	for {
		select {
		case message, ok := <-c.send:
			_ = c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if !ok {
				_ = c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			w, err := c.conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			_, _ = w.Write(message)

			// Drain any queued frames into current packet to reduce syscalls
			n := len(c.send)
			for i := 0; i < n; i++ {
				_, _ = w.Write([]byte{'\n'})
				_, _ = w.Write(<-c.send)
			}

			if err := w.Close(); err != nil {
				return
			}

		case <-ticker.C:
			_ = c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

