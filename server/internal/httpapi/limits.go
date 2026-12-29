package httpapi

import "time"

type limits struct {
	headers  time.Duration
	body     time.Duration
	answer   time.Duration
	idle     time.Duration
	bodySize int64
}

const headerSize = 16 << 10

var defaultLimits = limits{
	headers:  5 * time.Second,
	body:     15 * time.Second,
	answer:   30 * time.Second,
	idle:     60 * time.Second,
	bodySize: 64 << 10,
}
