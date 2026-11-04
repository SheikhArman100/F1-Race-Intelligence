package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	httpInterface "github.com/f1-race-intelligence/backend/internal/interfaces/http"
	"github.com/f1-race-intelligence/backend/internal/platform/config"
	"github.com/f1-race-intelligence/backend/internal/platform/database"
	"github.com/f1-race-intelligence/backend/internal/platform/logger"
)

func main() {
	// 1. Load validated configuration
	cfg, err := config.Load()
	if err != nil {
		fmt.Fprintf(os.Stderr, "FATAL: configuration failure: %v\n", err)
		os.Exit(1)
	}

	// 2. Initialize structured logging
	logger.Setup(cfg.LogLevel)
	slog.Info("starting F1 Race Intelligence API", "env", cfg.Environment, "port", cfg.Port)

	// 3. Connect Database Pool (attempt connection, allow startup if DB is down but mark readyz unhealthy)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var dbPool *database.Pool
	dbPool, err = database.ConnectPool(ctx, cfg.DatabaseURL, cfg.DBMaxConns, cfg.DBMinConns, cfg.DBConnLifetime)
	if err != nil {
		slog.Warn("database connection failed at startup; readyz will report unavailable", "error", err)
	} else {
		defer dbPool.Close()

		// Run pending migrations
		migrationsPath := "migrations"
		if _, statErr := os.Stat(migrationsPath); statErr == nil {
			migCtx, migCancel := context.WithTimeout(context.Background(), 15*time.Second)
			defer migCancel()
			if migErr := dbPool.RunMigrations(migCtx, migrationsPath); migErr != nil {
				slog.Error("failed applying migrations", "error", migErr)
				os.Exit(1)
			}
		}
	}

	// 4. Setup Router & Server
	router := httpInterface.SetupRouter(cfg, dbPool)

	srv := &http.Server{
		Addr:         ":" + cfg.Port,
		Handler:      router,
		ReadTimeout:  cfg.ServerTimeout,
		WriteTimeout: cfg.ServerTimeout,
		IdleTimeout:  60 * time.Second,
	}

	// 5. Start Server in goroutine
	go func() {
		slog.Info("server listening", "addr", srv.Addr)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			slog.Error("server listener encountered error", "error", err)
			os.Exit(1)
		}
	}()

	// 6. Graceful Shutdown on SIGINT / SIGTERM
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	slog.Info("shutdown signal received; commencing graceful teardown")

	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		slog.Error("server forced to shutdown", "error", err)
	}

	slog.Info("server gracefully stopped")
}

