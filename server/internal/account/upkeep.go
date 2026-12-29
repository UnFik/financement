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
	joinKept      = 24 * time.Hour
)

func (s *Service) FinishRemovals(ctx context.Context) error {
	entries, err := s.removals.All(ctx)
	if err != nil {
		return err
	}
	deleted, newPasswords := map[string]bool{}, map[string]removals.Entry{}
	for _, entry := range entries {
		switch entry.Kind {
		case removals.Account:
			deleted[string(entry.Hash)] = true
		case removals.Password:
			newPasswords[string(entry.Hash)] = entry
		}
	}
	return s.store.Write(ctx, func(q *db.Queries) error {
		accounts, err := q.ListAccounts(ctx)
		if err != nil {
			return fmt.Errorf("read the accounts: %w", err)
		}
		for _, account := range accounts {
			hash := string(idHash(account.ID))
			if deleted[hash] {
				if err := s.deleteAccount(ctx, q, account.ID, account.EmailKey); err != nil {
					return err
				}
				continue
			}
			entry, changed := newPasswords[hash]
			if !changed || entry.At.UnixMilli() <= account.PasswordSetAt {
				continue
			}
			if err := s.endOldPassword(ctx, q, account.ID, entry); err != nil {
				return err
			}
		}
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

func (s *Service) endOldPassword(ctx context.Context, q *db.Queries, accountID []byte, entry removals.Entry) error {
	if err := s.endSessions(ctx, q, accountID, EndedPasswordChanged); err != nil {
		return err
	}
	if err := q.SetPassword(ctx, db.SetPasswordParams{PasswordHash: "", PasswordSetAt: entry.At.UnixMilli(), ID: accountID}); err != nil {
		return fmt.Errorf("end the old password: %w", err)
	}
	return nil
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
		if err := q.DeleteOldEmailLinks(ctx, now.UnixMilli()); err != nil {
			return fmt.Errorf("delete the old links: %w", err)
		}
		if err := q.DeleteOldPermissions(ctx, now.UnixMilli()); err != nil {
			return fmt.Errorf("delete the old permissions: %w", err)
		}
		if err := q.DeleteOldJoins(ctx, now.Add(-joinKept).UnixMilli()); err != nil {
			return fmt.Errorf("delete the old joins: %w", err)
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
			s.finishRequests(context.WithoutCancel(ctx))
			return
		case emailKey := <-s.resetRequests:
			s.report(s.sendResetLink(context.WithoutCancel(ctx), emailKey))
		case <-ticker.C:
			s.report(s.DeleteOld(context.WithoutCancel(ctx)))
		}
	}
}

func (s *Service) finishRequests(ctx context.Context) {
	for {
		select {
		case emailKey := <-s.resetRequests:
			s.report(s.sendResetLink(ctx, emailKey))
		default:
			return
		}
	}
}

func (s *Service) report(err error) {
	if err != nil {
		s.failed(err)
	}
}
