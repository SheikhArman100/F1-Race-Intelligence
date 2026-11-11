package middleware

import (
	"strconv"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/platform/metrics"
)

// PrometheusMetrics returns Gin middleware recording request count and latency histograms.
func PrometheusMetrics() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		c.Next()

		duration := time.Since(start).Seconds()
		status := strconv.Itoa(c.Writer.Status())
		path := c.FullPath()
		if path == "" {
			path = c.Request.URL.Path
		}

		metrics.HTTPRequestsTotal.WithLabelValues(c.Request.Method, path, status).Inc()
		metrics.HTTPRequestDurationSeconds.WithLabelValues(c.Request.Method, path).Observe(duration)
	}
}

