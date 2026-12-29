package httpapi

import (
	"errors"
	"math"
	"net/http"
	"time"
)

type problem struct {
	status int
	code   string
	wait   time.Duration
}

type problemBody struct {
	Code              string `json:"code"`
	RetryAfterSeconds int64  `json:"retry_after_seconds,omitempty"`
}

var (
	errNotFound       = problem{status: http.StatusNotFound, code: "not_found"}
	errServer         = problem{status: http.StatusInternalServerError, code: "server_error"}
	errBodyTooLarge   = problem{status: http.StatusRequestEntityTooLarge, code: "body_too_large"}
	errBodyTooSlow    = problem{status: http.StatusRequestTimeout, code: "body_too_slow"}
	errBodyNotJSON    = problem{status: http.StatusUnsupportedMediaType, code: "body_not_json"}
	errBodyNotCorrect = problem{status: http.StatusBadRequest, code: "body_not_correct"}
)

func (p problem) Error() string {
	return p.code
}

func (p problem) body() problemBody {
	return problemBody{Code: p.code, RetryAfterSeconds: int64(math.Ceil(p.wait.Seconds()))}
}

func problemOf(err error) (problem, bool) {
	var known problem
	if errors.As(err, &known) {
		return known, true
	}
	return errServer, false
}
