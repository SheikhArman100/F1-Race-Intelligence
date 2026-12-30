package main

import (
	"context"
	"flag"
	"fmt"
	"log/slog"
	"os"
	"time"

	"github.com/f1-race-intelligence/backend/internal/application/service"
	"github.com/f1-race-intelligence/backend/internal/infrastructure/adapters/jolpica"
	"github.com/f1-race-intelligence/backend/internal/infrastructure/persistence/postgres"
	"github.com/f1-race-intelligence/backend/internal/platform/config"
	"github.com/f1-race-intelligence/backend/internal/platform/database"
	"github.com/f1-race-intelligence/backend/internal/platform/logger"
)

func main() {
	seasonFlag := flag.Int("season", 0, "Season year to ingest (e.g. 2024). If omitted, only seasons and circuits are ingested.")
	allFlag := flag.Bool("base", false, "Ingest base entities: all seasons and circuits.")
	racesFlag := flag.Bool("races", false, "Ingest all historical races across all seasons (1950-present).")
	reportFlag := flag.Bool("report", false, "Print database coverage report.")
	flag.Parse()

	cfg, err := config.Load()
	if err != nil {
		fmt.Fprintf(os.Stderr, "FATAL: config error: %v\n", err)
		os.Exit(1)
	}

	logger.Setup(cfg.LogLevel)

	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Minute)
	defer cancel()

	pool, err := database.ConnectPool(ctx, cfg.DatabaseURL, cfg.DBMaxConns, cfg.DBMinConns, cfg.DBConnLifetime)
	if err != nil {
		slog.Error("failed connecting to database", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	// Ensure migrations are up to date
	if err := pool.RunMigrations(ctx, "migrations"); err != nil {
		slog.Error("failed running migrations", "error", err)
		os.Exit(1)
	}

	jolpicaClient := jolpica.NewClient("", 250*time.Millisecond)
	repo := postgres.NewRepository(pool)
	ingestionSvc := service.NewIngestionService(jolpicaClient, repo)

	if *reportFlag {
		printReport(ctx, ingestionSvc)
		return
	}

	if *racesFlag {
		slog.Info("executing all historical races ingestion (1950-present)")
		if count, err := ingestionSvc.IngestAllRaces(ctx); err != nil {
			slog.Error("all races ingestion failed", "error", err)
		} else {
			slog.Info("successfully ingested all historical races", "count", count)
		}
	}

	if *allFlag || (*seasonFlag == 0 && !*reportFlag && !*racesFlag) {
		slog.Info("executing baseline metadata ingestion (seasons & circuits)")
		if _, err := ingestionSvc.IngestSeasons(ctx); err != nil {
			slog.Error("seasons ingestion failed", "error", err)
		}
		if _, err := ingestionSvc.IngestCircuits(ctx); err != nil {
			slog.Error("circuits ingestion failed", "error", err)
		}
	}

	if *seasonFlag > 0 {
		slog.Info("executing season race data ingestion", "season", *seasonFlag)
		if err := ingestionSvc.IngestSeasonRaceData(ctx, *seasonFlag); err != nil {
			slog.Error("season ingestion failed", "season", *seasonFlag, "error", err)
		}
	}

	printReport(ctx, ingestionSvc)
}

func printReport(ctx context.Context, svc *service.IngestionService) {
	summary, err := svc.GetCoverageReport(ctx)
	if err != nil {
		slog.Error("failed getting coverage report", "error", err)
		return
	}

	fmt.Println("\n==========================================")
	fmt.Println("   F1 HISTORICAL DATA COVERAGE REPORT     ")
	fmt.Println("==========================================")
	for entity, count := range summary {
		fmt.Printf(" - %-15s: %d records\n", entity, count)
	}
	fmt.Println("==========================================")
}
