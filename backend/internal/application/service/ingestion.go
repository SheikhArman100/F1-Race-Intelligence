package service

import (
	"context"
	"fmt"
	"log/slog"

	"github.com/f1-race-intelligence/backend/internal/infrastructure/adapters/jolpica"
	"github.com/f1-race-intelligence/backend/internal/infrastructure/persistence/postgres"
)

// IngestionService coordinates fetching from external adapters and storing into repository.
type IngestionService struct {
	jolpicaClient *jolpica.Client
	repo          *postgres.Repository
}

// NewIngestionService creates a new IngestionService.
func NewIngestionService(client *jolpica.Client, repo *postgres.Repository) *IngestionService {
	return &IngestionService{
		jolpicaClient: client,
		repo:          repo,
	}
}

// IngestSeasons imports all historical seasons.
func (s *IngestionService) IngestSeasons(ctx context.Context) (int, error) {
	slog.Info("starting seasons ingestion from Jolpica")
	limit := 100
	offset := 0
	totalIngested := 0

	for {
		seasons, total, err := s.jolpicaClient.FetchSeasons(ctx, limit, offset)
		if err != nil {
			_, _ = s.repo.RecordIngestionRun(ctx, "jolpica", "seasons", 0, 0, totalIngested, "FAILED", err.Error())
			return totalIngested, fmt.Errorf("failed fetching seasons at offset %d: %w", offset, err)
		}

		if len(seasons) == 0 {
			break
		}

		if err := s.repo.SaveSeasons(ctx, seasons); err != nil {
			_, _ = s.repo.RecordIngestionRun(ctx, "jolpica", "seasons", 0, 0, totalIngested, "FAILED", err.Error())
			return totalIngested, fmt.Errorf("failed saving seasons: %w", err)
		}

		totalIngested += len(seasons)
		offset += limit
		if offset >= total {
			break
		}
	}

	_, _ = s.repo.RecordIngestionRun(ctx, "jolpica", "seasons", 0, 0, totalIngested, "SUCCESS", "")
	slog.Info("completed seasons ingestion", "count", totalIngested)
	return totalIngested, nil
}

// IngestCircuits imports all racing circuits.
func (s *IngestionService) IngestCircuits(ctx context.Context) (int, error) {
	slog.Info("starting circuits ingestion from Jolpica")
	limit := 100
	offset := 0
	totalIngested := 0

	for {
		circuits, total, err := s.jolpicaClient.FetchCircuits(ctx, limit, offset)
		if err != nil {
			_, _ = s.repo.RecordIngestionRun(ctx, "jolpica", "circuits", 0, 0, totalIngested, "FAILED", err.Error())
			return totalIngested, fmt.Errorf("failed fetching circuits at offset %d: %w", offset, err)
		}

		if len(circuits) == 0 {
			break
		}

		if err := s.repo.SaveCircuits(ctx, circuits); err != nil {
			_, _ = s.repo.RecordIngestionRun(ctx, "jolpica", "circuits", 0, 0, totalIngested, "FAILED", err.Error())
			return totalIngested, fmt.Errorf("failed saving circuits: %w", err)
		}

		totalIngested += len(circuits)
		offset += limit
		if offset >= total {
			break
		}
	}

	_, _ = s.repo.RecordIngestionRun(ctx, "jolpica", "circuits", 0, 0, totalIngested, "SUCCESS", "")
	slog.Info("completed circuits ingestion", "count", totalIngested)
	return totalIngested, nil
}

// IngestAllRaces imports the complete historical race calendar across all 77+ seasons.
func (s *IngestionService) IngestAllRaces(ctx context.Context) (int, error) {
	slog.Info("starting complete historical races ingestion from Jolpica")
	limit := 100
	offset := 0
	totalIngested := 0

	for {
		races, circuits, total, err := s.jolpicaClient.FetchAllRaces(ctx, limit, offset)
		if err != nil {
			_, _ = s.repo.RecordIngestionRun(ctx, "jolpica", "all_races", 0, 0, totalIngested, "FAILED", err.Error())
			return totalIngested, fmt.Errorf("failed fetching races at offset %d: %w", offset, err)
		}

		if len(races) == 0 {
			break
		}

		if err := s.repo.SaveCircuits(ctx, circuits); err != nil {
			return totalIngested, fmt.Errorf("failed saving circuits during race ingestion: %w", err)
		}

		if err := s.repo.SaveRaces(ctx, races); err != nil {
			return totalIngested, fmt.Errorf("failed saving races: %w", err)
		}

		totalIngested += len(races)
		slog.Info("ingested historical race chunk", "chunk", len(races), "total_so_far", totalIngested, "api_total", total)

		offset += limit
		if offset >= total {
			break
		}
	}

	_, _ = s.repo.RecordIngestionRun(ctx, "jolpica", "all_races", 0, 0, totalIngested, "SUCCESS", "")
	slog.Info("completed all historical races ingestion", "count", totalIngested)
	return totalIngested, nil
}

// IngestSeasonRaceData imports the schedule and race results for a given season.
func (s *IngestionService) IngestSeasonRaceData(ctx context.Context, seasonYear int) error {
	slog.Info("starting season race data ingestion", "season", seasonYear)

	// 1. Ingest schedule
	races, circuits, err := s.jolpicaClient.FetchSchedule(ctx, seasonYear)
	if err != nil {
		_, _ = s.repo.RecordIngestionRun(ctx, "jolpica", "schedule", seasonYear, 0, 0, "FAILED", err.Error())
		return fmt.Errorf("failed fetching schedule for season %d: %w", seasonYear, err)
	}

	if err := s.repo.SaveCircuits(ctx, circuits); err != nil {
		return fmt.Errorf("failed saving circuits for season %d: %w", seasonYear, err)
	}

	if err := s.repo.SaveRaces(ctx, races); err != nil {
		return fmt.Errorf("failed saving races for season %d: %w", seasonYear, err)
	}

	// 2. Ingest results for each round
	for _, race := range races {
		slog.Info("fetching race results", "season", seasonYear, "round", race.Round, "race", race.Name)
		results, drivers, constructors, err := s.jolpicaClient.FetchRaceResults(ctx, seasonYear, race.Round)
		if err != nil {
			slog.Warn("could not fetch results for round", "season", seasonYear, "round", race.Round, "error", err)
			continue
		}

		if err := s.repo.SaveDrivers(ctx, drivers); err != nil {
			return fmt.Errorf("failed saving drivers for round %d: %w", race.Round, err)
		}

		if err := s.repo.SaveConstructors(ctx, constructors); err != nil {
			return fmt.Errorf("failed saving constructors for round %d: %w", race.Round, err)
		}

		if err := s.repo.SaveRaceResults(ctx, results); err != nil {
			return fmt.Errorf("failed saving results for round %d: %w", race.Round, err)
		}

		_, _ = s.repo.RecordIngestionRun(ctx, "jolpica", "results", seasonYear, race.Round, len(results), "SUCCESS", "")
	}

	slog.Info("successfully completed season ingestion", "season", seasonYear, "rounds", len(races))
	return nil
}

// GetCoverageReport returns summary counts of all entities currently stored.
func (s *IngestionService) GetCoverageReport(ctx context.Context) (map[string]int, error) {
	return s.repo.GetCoverageSummary(ctx)
}

