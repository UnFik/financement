package httpapi

import (
	"crypto/rand"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/ncruces/go-sqlite3"
)

type requestLog struct {
	log *slog.Logger
}

type logEntry struct {
	log     *slog.Logger
	started time.Time
}

func (l requestLog) start(pattern string) logEntry {
	return logEntry{log: l.log.With("request", rand.Text(), "route", pattern), started: time.Now()}
}

func (e logEntry) end(status, size int) {
	e.log.Info("request", "status", status, "duration_ms", time.Since(e.started).Milliseconds(), "size", size)
}

func (e logEntry) failed(value any) {
	kind, code := failureKind(value)
	e.log.Error("failure", "kind", kind, "code", code)
}

func failureKind(value any) (string, int) {
	err, isError := value.(error)
	if !isError {
		return fmt.Sprintf("%T", value), 0
	}
	var database sqlite3.ExtendedErrorCode
	if errors.As(err, &database) {
		return "database", int(database)
	}
	for {
		next := errors.Unwrap(err)
		if next == nil {
			return fmt.Sprintf("%T", err), 0
		}
		err = next
	}
}

type connectionLog struct {
	log *slog.Logger
}

func (c connectionLog) Write(line []byte) (int, error) {
	c.log.Error("connection")
	return len(line), nil
}

type recorder struct {
	http.ResponseWriter
	status int
	size   int
}

func (r *recorder) WriteHeader(status int) {
	if r.status == 0 {
		r.status = status
	}
	r.ResponseWriter.WriteHeader(status)
}

func (r *recorder) Write(content []byte) (int, error) {
	if r.status == 0 {
		r.status = http.StatusOK
	}
	size, err := r.ResponseWriter.Write(content)
	r.size += size
	return size, err
}

func (r *recorder) Unwrap() http.ResponseWriter {
	return r.ResponseWriter
}
