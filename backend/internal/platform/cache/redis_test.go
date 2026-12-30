package cache

import (
	"context"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
)

func TestRedisGracefulDegradationWhenNil(t *testing.T) {
	client := &RedisClient{client: nil}

	ctx := context.Background()

	// Operations on uninitialized/offline client must degrade gracefully without panics
	assert.Error(t, client.Ping(ctx))

	err := client.SetSessionProjection(ctx, &SessionProjection{SessionKey: 9159})
	assert.NoError(t, err) // No-op fallback

	_, err = client.GetSessionProjection(ctx, 9159)
	assert.Error(t, err)

	drivers, err := client.GetDriverProjections(ctx, 9159)
	assert.Error(t, err)
	assert.Nil(t, drivers)

	metrics, err := client.GetMetrics(ctx)
	assert.NoError(t, err)
	assert.Equal(t, "DEGRADED", metrics.Status)

	assert.NoError(t, client.Close())
}

func TestStalenessDetection(t *testing.T) {
	past := time.Now().UTC().Add(-20 * time.Second)
	recent := time.Now().UTC().Add(-2 * time.Second)

	spStale := SessionProjection{
		SessionKey: 9159,
		UpdatedAt:  past,
	}
	if time.Since(spStale.UpdatedAt) > StaleThresholdSecs*time.Second {
		spStale.IsStale = true
	}
	assert.True(t, spStale.IsStale)

	spFresh := SessionProjection{
		SessionKey: 9159,
		UpdatedAt:  recent,
	}
	if time.Since(spFresh.UpdatedAt) > StaleThresholdSecs*time.Second {
		spFresh.IsStale = true
	}
	assert.False(t, spFresh.IsStale)
}

