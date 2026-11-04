package jolpica_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"

	"github.com/f1-race-intelligence/backend/internal/infrastructure/adapters/jolpica"
)

func TestFetchSeasons(t *testing.T) {
	mockResponse := `{
		"MRData": {
			"total": "2",
			"SeasonTable": {
				"Seasons": [
					{"season": "1950", "url": "https://en.wikipedia.org/wiki/1950_Formula_One_season"},
					{"season": "2024", "url": "https://en.wikipedia.org/wiki/2024_Formula_One_season"}
				]
			}
		}
	}`

	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		assert.Equal(t, "/seasons.json?limit=10&offset=0", r.URL.String())
		assert.Equal(t, "F1-Race-Intelligence/1.0", r.Header.Get("User-Agent"))
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(mockResponse))
	}))
	defer server.Close()

	client := jolpica.NewClient(server.URL, 1*time.Millisecond)
	seasons, total, err := client.FetchSeasons(context.Background(), 10, 0)

	assert.NoError(t, err)
	assert.Equal(t, 2, total)
	assert.Len(t, seasons, 2)
	assert.Equal(t, 1950, seasons[0].Year)
	assert.Equal(t, 2024, seasons[1].Year)
}

func TestFetchCircuits(t *testing.T) {
	mockResponse := `{
		"MRData": {
			"total": "1",
			"CircuitTable": {
				"Circuits": [
					{
						"circuitId": "monza",
						"circuitName": "Autodromo Nazionale di Monza",
						"url": "https://en.wikipedia.org/wiki/Autodromo_Nazionale_Monza",
						"Location": {
							"lat": "45.6156",
							"long": "9.28111",
							"locality": "Monza",
							"country": "Italy"
						}
					}
				]
			}
		}
	}`

	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(mockResponse))
	}))
	defer server.Close()

	client := jolpica.NewClient(server.URL, 1*time.Millisecond)
	circuits, total, err := client.FetchCircuits(context.Background(), 10, 0)

	assert.NoError(t, err)
	assert.Equal(t, 1, total)
	assert.Len(t, circuits, 1)
	assert.Equal(t, "monza", circuits[0].CircuitID)
	assert.Equal(t, "Autodromo Nazionale di Monza", circuits[0].Name)
	assert.NotNil(t, circuits[0].Lat)
	assert.Equal(t, 45.6156, *circuits[0].Lat)
}

