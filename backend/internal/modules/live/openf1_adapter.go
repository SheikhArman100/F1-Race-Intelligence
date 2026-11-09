package live

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// OpenF1Client handles fetching live or recent race data from openf1.org.
type OpenF1Client struct {
	baseURL    string
	httpClient *http.Client
}

// NewOpenF1Client initializes an OpenF1 live provider adapter.
func NewOpenF1Client(baseURL string, timeout time.Duration) *OpenF1Client {
	if baseURL == "" {
		baseURL = "https://api.openf1.org/v1"
	}
	if timeout <= 0 {
		timeout = 8 * time.Second
	}
	return &OpenF1Client{
		baseURL: baseURL,
		httpClient: &http.Client{
			Timeout: timeout,
		},
	}
}

// ProviderStatus represents health and telemetry coverage of the free live provider.
type ProviderStatus struct {
	ProviderName  string    `json:"provider_name"`
	IsHealthy     bool      `json:"is_healthy"`
	LatencyMs     int64     `json:"latency_ms"`
	LastCheckedAt time.Time `json:"last_checked_at"`
	Terms         string    `json:"terms"`
	RateLimitTier string    `json:"rate_limit_tier"`
	ErrorMessage  string    `json:"error_message,omitempty"`
}

// LiveRaceControlEvent represents a raw race-control message from OpenF1.
type LiveRaceControlEvent struct {
	MeetingKey      int       `json:"meeting_key"`
	SessionKey      int       `json:"session_key"`
	Date            time.Time `json:"date"`
	DriverNumber    *int      `json:"driver_number"`
	LapNumber       int       `json:"lap_number"`
	Category        string    `json:"category"`
	Flag            *string   `json:"flag"`
	Scope           *string   `json:"scope"`
	Message         string    `json:"message"`
}

// LiveInterval represents driver gaps and intervals.
type LiveInterval struct {
	SessionKey   int         `json:"session_key"`
	Date         time.Time   `json:"date"`
	DriverNumber int         `json:"driver_number"`
	Interval     interface{} `json:"interval"`
	GapToLeader  interface{} `json:"gap_to_leader"`
}

// CheckHealth probes the provider endpoint and measures response latency.
func (c *OpenF1Client) CheckHealth(ctx context.Context) ProviderStatus {
	start := time.Now()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.baseURL+"/sessions?year=2024&country_code=ITA", nil)
	if err != nil {
		return ProviderStatus{
			ProviderName:  "OpenF1 (Free Open Data)",
			IsHealthy:     false,
			LastCheckedAt: time.Now(),
			Terms:         "Open Community Data (No Authentication, Free Access)",
			RateLimitTier: "Free Public / Non-commercial",
			ErrorMessage:  err.Error(),
		}
	}

	resp, err := c.httpClient.Do(req)
	latency := time.Since(start).Milliseconds()

	if err != nil {
		return ProviderStatus{
			ProviderName:  "OpenF1 (Free Open Data)",
			IsHealthy:     false,
			LatencyMs:     latency,
			LastCheckedAt: time.Now(),
			Terms:         "Open Community Data (No Authentication, Free Access)",
			RateLimitTier: "Free Public / Non-commercial",
			ErrorMessage:  "Failed to reach OpenF1 API: " + err.Error(),
		}
	}
	defer resp.Body.Close()

	isHealthy := resp.StatusCode >= 200 && resp.StatusCode < 300
	var errMsg string
	if !isHealthy {
		errMsg = fmt.Sprintf("HTTP status %d returned from OpenF1", resp.StatusCode)
	}

	return ProviderStatus{
		ProviderName:  "OpenF1 (Free Open Data)",
		IsHealthy:     isHealthy,
		LatencyMs:     latency,
		LastCheckedAt: time.Now(),
		Terms:         "Open Community Data (No Authentication, Free Access)",
		RateLimitTier: "Free Public / Non-commercial",
		ErrorMessage:  errMsg,
	}
}

// FetchRaceControlEvents retrieves live race control events for a session.
func (c *OpenF1Client) FetchRaceControlEvents(ctx context.Context, sessionKey int) ([]LiveRaceControlEvent, error) {
	url := fmt.Sprintf("%s/race_control?session_key=%d", c.baseURL, sessionKey)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("unexpected status from OpenF1: %d", resp.StatusCode)
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	var events []LiveRaceControlEvent
	if err := json.Unmarshal(body, &events); err != nil {
		return nil, err
	}

	return events, nil
}

