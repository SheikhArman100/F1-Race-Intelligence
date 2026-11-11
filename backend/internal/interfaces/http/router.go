package http

import (
	"time"

	"github.com/gin-gonic/gin"

	"github.com/f1-race-intelligence/backend/internal/interfaces/http/handler"
	"github.com/f1-race-intelligence/backend/internal/interfaces/http/middleware"
	"github.com/f1-race-intelligence/backend/internal/interfaces/http/response"
	"github.com/f1-race-intelligence/backend/internal/modules/analytics"
	"github.com/f1-race-intelligence/backend/internal/modules/historical"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"github.com/f1-race-intelligence/backend/internal/modules/live"
	"github.com/f1-race-intelligence/backend/internal/modules/replay"
	"github.com/f1-race-intelligence/backend/internal/modules/strategy"
	"github.com/f1-race-intelligence/backend/internal/modules/streaming"
	"github.com/f1-race-intelligence/backend/internal/modules/telemetry"
	"github.com/f1-race-intelligence/backend/internal/platform/cache"
	"github.com/f1-race-intelligence/backend/internal/platform/config"
	"github.com/f1-race-intelligence/backend/internal/platform/database"
	"github.com/f1-race-intelligence/backend/internal/platform/kafka"
	"github.com/f1-race-intelligence/backend/internal/platform/ws"
)

// SetupRouter configures the Gin router with standard middlewares, routes, and modules.
func SetupRouter(cfg *config.Config, db *database.Pool) *gin.Engine {
	if cfg.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	} else {
		gin.SetMode(gin.TestMode)
	}

	router := gin.New()

	// Global Middlewares
	router.Use(middleware.CORS(cfg.FrontendURL))
	router.Use(middleware.RequestID())
	router.Use(middleware.StructuredLogger())
	router.Use(middleware.PrometheusMetrics())
	router.Use(middleware.Recovery())

	// Health Probes & Metrics Exporter
	healthHandler := handler.NewHealthHandler(db)
	router.GET("/livez", healthHandler.Live)
	router.GET("/readyz", healthHandler.Ready)
	router.GET("/metrics", gin.WrapH(promhttp.Handler()))

	// API v1 Group
	v1 := router.Group("/api/v1")
	{
		v1.GET("/info", func(c *gin.Context) {
			response.Success(c, 200, gin.H{
				"app":         "f1-race-intelligence",
				"version":     "1.0.0",
				"environment": cfg.Environment,
				"timestamp":   time.Now().UTC().Format(time.RFC3339),
			})
		})

		// Register Feature Modules
		if db != nil {
			historicalMod := historical.NewModule(db)
			historicalMod.RegisterRoutes(v1)

			telemetryMod := telemetry.NewModule(db)
			telemetryMod.RegisterRoutes(v1)

			strategyMod := strategy.NewModule(db)
			strategyMod.RegisterRoutes(v1)

			streamingMod := streaming.NewModule(cfg.KafkaBrokers)
			streamingMod.RegisterRoutes(v1)

			var kp *kafka.Producer
			if cfg.KafkaBrokers != "" {
				kp = kafka.NewProducer(cfg.KafkaBrokers)
			}

			var rc *cache.RedisClient
			if cfg.RedisAddr != "" {
				rc = cache.NewRedisClient(cfg.RedisAddr, cfg.RedisPassword, cfg.RedisDB)
			}

			// Initialize WebSocket Hub
			wsHub := ws.NewHub()
			go wsHub.Run()

			replayMod := replay.NewModule(db.Pool, kp, rc, wsHub)
			replayMod.RegisterRoutes(v1)

			liveMod := live.NewModule(rc)
			liveMod.RegisterRoutes(v1)

			analyticsMod := analytics.NewModule()
			analyticsMod.RegisterRoutes(v1)

			// WebSocket Route for live replay & telemetry streaming
			v1.GET("/ws/live", func(c *gin.Context) {
				wsHub.HandleWS(c.Writer, c.Request)
			})
		}
	}

	// 404 Handler
	router.NoRoute(func(c *gin.Context) {
		response.Error(c, 404, "NOT_FOUND", "requested resource was not found")
	})

	return router
}
