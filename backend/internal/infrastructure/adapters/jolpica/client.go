package jolpica

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/f1-race-intelligence/backend/internal/domain"
)

const (
	DefaultBaseURL   = "https://api.jolpi.ca/ergast/f1"
	DefaultUserAgent = "F1-Race-Intelligence/1.0"
)

// Client handles interaction with the Jolpica-F1 REST API with rate-limiting.
type Client struct {
	baseURL    string
	userAgent  string
	httpClient *http.Client
	rateLimit  time.Duration
	lastCall   time.Time
}

// NewClient creates a new Jolpica API client.
func NewClient(baseURL string, rateLimitDelay time.Duration) *Client {
	if baseURL == "" {
		baseURL = DefaultBaseURL
	}
	if rateLimitDelay <= 0 {
		rateLimitDelay = 250 * time.Millisecond // ~4 req/s polite cap
	}

	return &Client{
		baseURL:    strings.TrimSuffix(baseURL, "/"),
		userAgent:  DefaultUserAgent,
		httpClient: &http.Client{Timeout: 15 * time.Second},
		rateLimit:  rateLimitDelay,
	}
}

func (c *Client) get(ctx context.Context, endpoint string) (*http.Response, error) {
	// Respect polite client-side rate limit delay
	now := time.Now()
	elapsed := now.Sub(c.lastCall)
	if elapsed < c.rateLimit {
		time.Sleep(c.rateLimit - elapsed)
	}
	c.lastCall = time.Now()

	url := fmt.Sprintf("%s/%s", c.baseURL, strings.TrimPrefix(endpoint, "/"))
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("User-Agent", c.userAgent)
	req.Header.Set("Accept", "application/json")

	res, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("http request failed: %w", err)
	}

	if res.StatusCode != http.StatusOK {
		_ = res.Body.Close()
		return nil, fmt.Errorf("unexpected http status %d from %s", res.StatusCode, url)
	}

	return res, nil
}

// FetchSeasons retrieves all seasons with pagination.
func (c *Client) FetchSeasons(ctx context.Context, limit, offset int) ([]domain.Season, int, error) {
	endpoint := fmt.Sprintf("seasons.json?limit=%d&offset=%d", limit, offset)
	res, err := c.get(ctx, endpoint)
	if err != nil {
		return nil, 0, err
	}
	defer res.Body.Close()

	var payload struct {
		MRData struct {
			Total       string `json:"total"`
			SeasonTable struct {
				Seasons []struct {
					Season string `json:"season"`
					URL    string `json:"url"`
				} `json:"Seasons"`
			} `json:"SeasonTable"`
		} `json:"MRData"`
	}

	if err := json.NewDecoder(res.Body).Decode(&payload); err != nil {
		return nil, 0, fmt.Errorf("failed to decode seasons response: %w", err)
	}

	total, _ := strconv.Atoi(payload.MRData.Total)
	seasons := make([]domain.Season, 0, len(payload.MRData.SeasonTable.Seasons))
	for _, s := range payload.MRData.SeasonTable.Seasons {
		yr, _ := strconv.Atoi(s.Season)
		if yr > 0 {
			seasons = append(seasons, domain.Season{
				Year: yr,
				URL:  s.URL,
			})
		}
	}

	return seasons, total, nil
}

// FetchCircuits retrieves circuits with pagination.
func (c *Client) FetchCircuits(ctx context.Context, limit, offset int) ([]domain.Circuit, int, error) {
	endpoint := fmt.Sprintf("circuits.json?limit=%d&offset=%d", limit, offset)
	res, err := c.get(ctx, endpoint)
	if err != nil {
		return nil, 0, err
	}
	defer res.Body.Close()

	var payload struct {
		MRData struct {
			Total        string `json:"total"`
			CircuitTable struct {
				Circuits []struct {
					CircuitID   string `json:"circuitId"`
					CircuitName string `json:"circuitName"`
					URL         string `json:"url"`
					Location    struct {
						Lat      string `json:"lat"`
						Long     string `json:"long"`
						Locality string `json:"locality"`
						Country  string `json:"country"`
					} `json:"Location"`
				} `json:"Circuits"`
			} `json:"CircuitTable"`
		} `json:"MRData"`
	}

	if err := json.NewDecoder(res.Body).Decode(&payload); err != nil {
		return nil, 0, fmt.Errorf("failed to decode circuits response: %w", err)
	}

	total, _ := strconv.Atoi(payload.MRData.Total)
	circuits := make([]domain.Circuit, 0, len(payload.MRData.CircuitTable.Circuits))
	for _, item := range payload.MRData.CircuitTable.Circuits {
		circuit := domain.Circuit{
			CircuitID: item.CircuitID,
			Name:      item.CircuitName,
			Locality:  item.Location.Locality,
			Country:   item.Location.Country,
			URL:       item.URL,
		}
		if lat, err := strconv.ParseFloat(item.Location.Lat, 64); err == nil {
			circuit.Lat = &lat
		}
		if lng, err := strconv.ParseFloat(item.Location.Long, 64); err == nil {
			circuit.Lng = &lng
		}
		circuits = append(circuits, circuit)
	}

	return circuits, total, nil
}

// FetchAllRaces retrieves all historical races with pagination.
func (c *Client) FetchAllRaces(ctx context.Context, limit, offset int) ([]domain.Race, []domain.Circuit, int, error) {
	endpoint := fmt.Sprintf("races.json?limit=%d&offset=%d", limit, offset)
	res, err := c.get(ctx, endpoint)
	if err != nil {
		return nil, nil, 0, err
	}
	defer res.Body.Close()

	var payload struct {
		MRData struct {
			Total     string `json:"total"`
			RaceTable struct {
				Races []struct {
					Season   string `json:"season"`
					Round    string `json:"round"`
					RaceName string `json:"raceName"`
					URL      string `json:"url"`
					Date     string `json:"date"`
					Time     string `json:"time"`
					Circuit  struct {
						CircuitID   string `json:"circuitId"`
						CircuitName string `json:"circuitName"`
						URL         string `json:"url"`
						Location    struct {
							Lat      string `json:"lat"`
							Long     string `json:"long"`
							Locality string `json:"locality"`
							Country  string `json:"country"`
						} `json:"Location"`
					} `json:"Circuit"`
				} `json:"Races"`
			} `json:"RaceTable"`
		} `json:"MRData"`
	}

	if err := json.NewDecoder(res.Body).Decode(&payload); err != nil {
		return nil, nil, 0, fmt.Errorf("failed to decode all races response: %w", err)
	}

	total, _ := strconv.Atoi(payload.MRData.Total)
	races := make([]domain.Race, 0, len(payload.MRData.RaceTable.Races))
	circuits := make([]domain.Circuit, 0, len(payload.MRData.RaceTable.Races))

	for _, r := range payload.MRData.RaceTable.Races {
		seasonYear, _ := strconv.Atoi(r.Season)
		rnd, _ := strconv.Atoi(r.Round)
		raceID := fmt.Sprintf("%d-%d", seasonYear, rnd)

		var timeVal *string
		if r.Time != "" {
			t := strings.TrimSuffix(r.Time, "Z")
			timeVal = &t
		}

		race := domain.Race{
			RaceID:     raceID,
			SeasonYear: seasonYear,
			Round:      rnd,
			Name:       r.RaceName,
			CircuitID:  r.Circuit.CircuitID,
			RaceDate:   r.Date,
			RaceTime:   timeVal,
			URL:        r.URL,
		}
		races = append(races, race)

		circuit := domain.Circuit{
			CircuitID: r.Circuit.CircuitID,
			Name:      r.Circuit.CircuitName,
			Locality:  r.Circuit.Location.Locality,
			Country:   r.Circuit.Location.Country,
			URL:       r.Circuit.URL,
		}
		if lat, err := strconv.ParseFloat(r.Circuit.Location.Lat, 64); err == nil {
			circuit.Lat = &lat
		}
		if lng, err := strconv.ParseFloat(r.Circuit.Location.Long, 64); err == nil {
			circuit.Lng = &lng
		}
		circuits = append(circuits, circuit)
	}

	return races, circuits, total, nil
}

// FetchSchedule retrieves race calendar for a season.
func (c *Client) FetchSchedule(ctx context.Context, seasonYear int) ([]domain.Race, []domain.Circuit, error) {
	endpoint := fmt.Sprintf("%d.json?limit=100", seasonYear)
	res, err := c.get(ctx, endpoint)
	if err != nil {
		return nil, nil, err
	}
	defer res.Body.Close()

	var payload struct {
		MRData struct {
			RaceTable struct {
				Races []struct {
					Season   string `json:"season"`
					Round    string `json:"round"`
					RaceName string `json:"raceName"`
					URL      string `json:"url"`
					Date     string `json:"date"`
					Time     string `json:"time"`
					Circuit  struct {
						CircuitID   string `json:"circuitId"`
						CircuitName string `json:"circuitName"`
						URL         string `json:"url"`
						Location    struct {
							Lat      string `json:"lat"`
							Long     string `json:"long"`
							Locality string `json:"locality"`
							Country  string `json:"country"`
						} `json:"Location"`
					} `json:"Circuit"`
				} `json:"Races"`
			} `json:"RaceTable"`
		} `json:"MRData"`
	}

	if err := json.NewDecoder(res.Body).Decode(&payload); err != nil {
		return nil, nil, fmt.Errorf("failed to decode schedule response: %w", err)
	}

	races := make([]domain.Race, 0, len(payload.MRData.RaceTable.Races))
	circuits := make([]domain.Circuit, 0, len(payload.MRData.RaceTable.Races))

	for _, r := range payload.MRData.RaceTable.Races {
		rnd, _ := strconv.Atoi(r.Round)
		raceID := fmt.Sprintf("%d-%d", seasonYear, rnd)

		var timeVal *string
		if r.Time != "" {
			t := strings.TrimSuffix(r.Time, "Z")
			timeVal = &t
		}

		race := domain.Race{
			RaceID:     raceID,
			SeasonYear: seasonYear,
			Round:      rnd,
			Name:       r.RaceName,
			CircuitID:  r.Circuit.CircuitID,
			RaceDate:   r.Date,
			RaceTime:   timeVal,
			URL:        r.URL,
		}
		races = append(races, race)

		circuit := domain.Circuit{
			CircuitID: r.Circuit.CircuitID,
			Name:      r.Circuit.CircuitName,
			Locality:  r.Circuit.Location.Locality,
			Country:   r.Circuit.Location.Country,
			URL:       r.Circuit.URL,
		}
		if lat, err := strconv.ParseFloat(r.Circuit.Location.Lat, 64); err == nil {
			circuit.Lat = &lat
		}
		if lng, err := strconv.ParseFloat(r.Circuit.Location.Long, 64); err == nil {
			circuit.Lng = &lng
		}
		circuits = append(circuits, circuit)
	}

	return races, circuits, nil
}

// FetchRaceResults retrieves classification results for a round.
func (c *Client) FetchRaceResults(ctx context.Context, seasonYear, round int) ([]domain.RaceResult, []domain.Driver, []domain.Constructor, error) {
	endpoint := fmt.Sprintf("%d/%d/results.json?limit=100", seasonYear, round)
	res, err := c.get(ctx, endpoint)
	if err != nil {
		return nil, nil, nil, err
	}
	defer res.Body.Close()

	var payload struct {
		MRData struct {
			RaceTable struct {
				Races []struct {
					Results []struct {
						Number       string `json:"number"`
						Position     string `json:"position"`
						PositionText string `json:"positionText"`
						Points       string `json:"points"`
						Grid         string `json:"grid"`
						Laps         string `json:"laps"`
						Status       string `json:"status"`
						Time         struct {
							Millis string `json:"millis"`
							Time   string `json:"time"`
						} `json:"Time"`
						FastestLap struct {
							Rank string `json:"rank"`
							Lap  string `json:"lap"`
							Time struct {
								Time string `json:"time"`
							} `json:"Time"`
							AverageSpeed struct {
								Speed string `json:"speed"`
							} `json:"AverageSpeed"`
						} `json:"FastestLap"`
						Driver struct {
							DriverID        string `json:"driverId"`
							PermanentNumber string `json:"permanentNumber"`
							Code            string `json:"code"`
							URL             string `json:"url"`
							GivenName       string `json:"givenName"`
							FamilyName      string `json:"familyName"`
							DateOfBirth     string `json:"dateOfBirth"`
							Nationality     string `json:"nationality"`
						} `json:"Driver"`
						Constructor struct {
							ConstructorID string `json:"constructorId"`
							URL           string `json:"url"`
							Name          string `json:"name"`
							Nationality   string `json:"nationality"`
						} `json:"Constructor"`
					} `json:"Results"`
				} `json:"Races"`
			} `json:"RaceTable"`
		} `json:"MRData"`
	}

	if err := json.NewDecoder(res.Body).Decode(&payload); err != nil {
		return nil, nil, nil, fmt.Errorf("failed to decode results response: %w", err)
	}

	if len(payload.MRData.RaceTable.Races) == 0 {
		return nil, nil, nil, nil
	}

	raceID := fmt.Sprintf("%d-%d", seasonYear, round)
	rawResults := payload.MRData.RaceTable.Races[0].Results

	results := make([]domain.RaceResult, 0, len(rawResults))
	drivers := make([]domain.Driver, 0, len(rawResults))
	constructors := make([]domain.Constructor, 0, len(rawResults))

	for _, item := range rawResults {
		pts, _ := strconv.ParseFloat(item.Points, 64)
		grid, _ := strconv.Atoi(item.Grid)
		laps, _ := strconv.Atoi(item.Laps)

		var pos *int
		if p, err := strconv.Atoi(item.Position); err == nil {
			pos = &p
		}

		var num *int
		if n, err := strconv.Atoi(item.Number); err == nil {
			num = &n
		}

		var millis *int64
		if m, err := strconv.ParseInt(item.Time.Millis, 10, 64); err == nil {
			millis = &m
		}

		var fastestLap *int
		if fl, err := strconv.Atoi(item.FastestLap.Lap); err == nil {
			fastestLap = &fl
		}

		var fastestLapRank *int
		if flr, err := strconv.Atoi(item.FastestLap.Rank); err == nil {
			fastestLapRank = &flr
		}

		var fastestLapAvgSpeed *float64
		if spd, err := strconv.ParseFloat(item.FastestLap.AverageSpeed.Speed, 64); err == nil {
			fastestLapAvgSpeed = &spd
		}

		result := domain.RaceResult{
			RaceID:             raceID,
			DriverID:           item.Driver.DriverID,
			ConstructorID:      item.Constructor.ConstructorID,
			Number:             num,
			Grid:               grid,
			Position:           pos,
			PositionText:       item.PositionText,
			Points:             pts,
			Laps:               laps,
			Status:             item.Status,
			TimeMillis:         millis,
			TimeText:           item.Time.Time,
			FastestLap:         fastestLap,
			FastestLapRank:     fastestLapRank,
			FastestLapTime:     item.FastestLap.Time.Time,
			FastestLapAvgSpeed: fastestLapAvgSpeed,
			Classification:     domain.ClassificationRecorded,
		}
		results = append(results, result)

		var dob *string
		if item.Driver.DateOfBirth != "" {
			d := item.Driver.DateOfBirth
			dob = &d
		}

		drivers = append(drivers, domain.Driver{
			DriverID:        item.Driver.DriverID,
			PermanentNumber: item.Driver.PermanentNumber,
			Code:            item.Driver.Code,
			GivenName:       item.Driver.GivenName,
			FamilyName:      item.Driver.FamilyName,
			DateOfBirth:     dob,
			Nationality:     item.Driver.Nationality,
			URL:             item.Driver.URL,
		})

		constructors = append(constructors, domain.Constructor{
			ConstructorID: item.Constructor.ConstructorID,
			Name:          item.Constructor.Name,
			Nationality:   item.Constructor.Nationality,
			URL:           item.Constructor.URL,
		})
	}

	return results, drivers, constructors, nil
}

