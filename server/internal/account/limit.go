package account

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"financement/server/internal/store/db"
)

const (
	permittedFailures = 5
	passwordWait      = 15 * time.Minute
)

func (s *Service) emailLimit(emailKey string) []byte {
	return s.limitOf("email", []byte(emailKey))
}

func (s *Service) sessionLimit(sessionHash []byte) []byte {
	return s.limitOf("session", sessionHash)
}

func (s *Service) limitOf(kind string, value []byte) []byte {
	code := hmac.New(sha256.New, s.limitKey)
	code.Write([]byte(kind + "\x00"))
	code.Write(value)
	return code.Sum(nil)
}

func (s *Service) checkPassword(ctx context.Context, limit []byte, stored, passwordText string) (bool, error) {
	if err := s.addAttempt(ctx, limit); err != nil {
		return false, err
	}
	correct, err := s.hasher.Verify(ctx, stored, passwordText)
	if err != nil {
		return false, fmt.Errorf("examine the password: %w", err)
	}
	if !correct {
		return false, nil
	}
	err = s.store.Write(ctx, func(q *db.Queries) error { return q.DeletePasswordLimit(ctx, limit) })
	if err != nil {
		return false, fmt.Errorf("end the count of wrong passwords: %w", err)
	}
	return true, nil
}

func (s *Service) addAttempt(ctx context.Context, limit []byte) error {
	return s.store.Write(ctx, func(q *db.Queries) error {
		now := s.now()
		row, err := q.GetPasswordLimit(ctx, limit)
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			return fmt.Errorf("read the count of wrong passwords: %w", err)
		}
		if row.BlockedUntil != nil {
			if wait := time.UnixMilli(*row.BlockedUntil).Sub(now); wait > 0 {
				return WaitError{Code: WaitPassword, Wait: wait}
			}
		}
		failures := row.Failures + 1
		if row.BlockedUntil != nil || !now.Before(time.UnixMilli(row.LastFailureAt).Add(passwordWait)) {
			failures = 1
		}
		var blockedUntil *int64
		if failures >= permittedFailures {
			until := now.Add(passwordWait).UnixMilli()
			blockedUntil = &until
		}
		err = q.SetPasswordLimit(ctx, db.SetPasswordLimitParams{
			LimitKey: limit, Failures: failures, LastFailureAt: now.UnixMilli(), BlockedUntil: blockedUntil,
		})
		if err != nil {
			return fmt.Errorf("add the attempt: %w", err)
		}
		return nil
	})
}
