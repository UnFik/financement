package account

import (
	"context"
	"fmt"
	"time"

	"financement/server/internal/removals"
	"financement/server/internal/store/db"
)

const (
	removalKept   = 180 * 24 * time.Hour
	upkeepPeriods = time.Hour
)

func (s *Service) FinishRemovals(ctx context.Context) error {
	entries, err := s.removals.All(ctx)
	if err != nil {
		return err
	}
	return s.store.Write(ctx, func(q *db.Queries) error {
		for _, entry := range entries {
			if entry.Kind != removals.Session {
				continue
			}
			if err := q.EndRemovedSession(ctx, entry.Hash); err != nil {
				return fmt.Errorf("end a removed session: %w", err)
			}
		}
		return nil
	})
}

func (s *Service) DeleteOld(ctx context.Context) error {
	now := s.now()
	err := s.store.Write(ctx, func(q *db.Queries) error {
		if err := q.EndUnusedSessions(ctx, now.Add(-sessionUnused).UnixMilli()); err != nil {
			return fmt.Errorf("end the unused sessions: %w", err)
		}
		if err := q.DeleteOldPasswordLimits(ctx, now.Add(-passwordWait).UnixMilli()); err != nil {
			return fmt.Errorf("delete the old counts of wrong passwords: %w", err)
		}
		return nil
	})
	if err != nil {
		return err
	}
	return s.removals.DeleteOld(ctx, now.Add(-removalKept))
}

func (s *Service) Work(ctx context.Context) {
	ticker := time.NewTicker(upkeepPeriods)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if err := s.DeleteOld(ctx); err != nil && ctx.Err() == nil {
				s.failed(err)
			}
		}
	}
}
