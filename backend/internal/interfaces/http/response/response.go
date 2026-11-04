package response

import (
	"github.com/gin-gonic/gin"
)

// Success writes a standard success payload.
func Success(c *gin.Context, statusCode int, data any) {
	c.JSON(statusCode, gin.H{
		"data": data,
	})
}

// Error writes a standardized error payload with request ID.
func Error(c *gin.Context, statusCode int, code string, message string) {
	reqID, _ := c.Get("X-Request-ID")
	c.JSON(statusCode, gin.H{
		"error": gin.H{
			"code":       code,
			"message":    message,
			"request_id": reqID,
		},
	})
}

