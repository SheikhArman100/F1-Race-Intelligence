package config

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

// Config holds runtime configuration loaded and validated from environment variables.
type Config struct {
	Environment    string
	Port           string
	LogLevel       string
	DatabaseURL    string
	DBMaxConns     int32
	DBMinConns     int32
	DBConnLifetime time.Duration
	ServerTimeout  time.Duration
	FrontendURL    string
	KafkaBrokers   string
	RedisAddr      string
	RedisPassword  string
	RedisDB        int
}

// Load loads and validates configuration from environment variables with sensible defaults.
func Load() (*Config, error) {
	env := getEnv("APP_ENV", "development")
	port := getEnv("PORT", "8080")
	logLevel := getEnv("LOG_LEVEL", "info")
	frontendURL := getEnv("FRONTEND_URL", "http://localhost:3000,http://localhost:3010")
	kafkaBrokers := getEnv("KAFKA_BROKERS", "localhost:9092")
	redisAddr := getEnv("REDIS_ADDR", "localhost:6379")
	redisPassword := getEnv("REDIS_PASSWORD", "")
	redisDB, _ := strconv.Atoi(getEnv("REDIS_DB", "0"))

	dbHost := getEnv("DB_HOST", "localhost")
	dbPort := getEnv("DB_PORT", "5432")
	dbUser := getEnv("DB_USER", "postgres")
	dbPass := getEnv("DB_PASSWORD", "postgres")
	dbName := getEnv("DB_NAME", "f1_race_intelligence")
	dbSSLMode := getEnv("DB_SSLMODE", "disable")

	dbURL := getEnv("DATABASE_URL", "")
	if dbURL == "" {
		dbURL = fmt.Sprintf("postgres://%s:%s@%s:%s/%s?sslmode=%s", dbUser, dbPass, dbHost, dbPort, dbName, dbSSLMode)
	}

	maxConns, err := strconv.ParseInt(getEnv("DB_MAX_CONNS", "25"), 10, 32)
	if err != nil || maxConns <= 0 {
		return nil, fmt.Errorf("invalid DB_MAX_CONNS: %s", getEnv("DB_MAX_CONNS", "25"))
	}

	minConns, err := strconv.ParseInt(getEnv("DB_MIN_CONNS", "5"), 10, 32)
	if err != nil || minConns < 0 {
		return nil, fmt.Errorf("invalid DB_MIN_CONNS: %s", getEnv("DB_MIN_CONNS", "5"))
	}

	cfg := &Config{
		Environment:    env,
		Port:           port,
		LogLevel:       logLevel,
		DatabaseURL:    dbURL,
		DBMaxConns:     int32(maxConns),
		DBMinConns:     int32(minConns),
		DBConnLifetime: 30 * time.Minute,
		ServerTimeout:  15 * time.Second,
		FrontendURL:    frontendURL,
		KafkaBrokers:   kafkaBrokers,
		RedisAddr:      redisAddr,
		RedisPassword:  redisPassword,
		RedisDB:        redisDB,
	}

	return cfg, nil
}

func getEnv(key, defaultVal string) string {
	if val, ok := os.LookupEnv(key); ok && val != "" {
		return val
	}
	return defaultVal
}

