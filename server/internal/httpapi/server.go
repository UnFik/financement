package httpapi

import (
	"context"
	"errors"
	"fmt"
	"log"
	"log/slog"
	"net"
	"net/http"
	"slices"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/copies"
)

const stopMargin = 5 * time.Second

type Server struct {
	http   *http.Server
	limits limits
}

func New(service *account.Service, copies *copies.Service, logger *slog.Logger) *Server {
	return newServer(service, allRoutes(service, copies), defaultLimits, logger)
}

func allRoutes(service *account.Service, copies *copies.Service) []route {
	return slices.Concat(
		accountRoutes{service: service}.table(), linkRoutes{service: service}.table(), permissionRoutes{service: service}.table(),
		copyRoutes{service: copies}.table(), pageRoutes(),
	)
}

func newServer(service *account.Service, routes []route, limits limits, logger *slog.Logger) *Server {
	return &Server{
		limits: limits,
		http: &http.Server{
			Handler:           newHandler(service, routes, limits, requestLog{log: logger}),
			ReadHeaderTimeout: limits.headers,
			WriteTimeout:      limits.body + limits.answer,
			IdleTimeout:       limits.idle,
			MaxHeaderBytes:    headerSize,
			ErrorLog:          log.New(connectionLog{log: logger}, "", 0),
		},
	}
}

func (s *Server) Serve(ctx context.Context, listener net.Listener) error {
	failed := make(chan error, 1)
	go func() { failed <- s.http.Serve(listener) }()
	select {
	case err := <-failed:
		return fmt.Errorf("serve the requests: %w", err)
	case <-ctx.Done():
	}
	limit, cancel := context.WithTimeout(context.WithoutCancel(ctx), s.limits.body+s.limits.answer+stopMargin)
	defer cancel()
	if err := s.http.Shutdown(limit); err != nil {
		return fmt.Errorf("complete the open requests: %w", err)
	}
	if err := <-failed; !errors.Is(err, http.ErrServerClosed) {
		return fmt.Errorf("serve the requests: %w", err)
	}
	return nil
}
