package account

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"financement/server/internal/removals"
	"financement/server/internal/store/db"
)

const (
	sessionUnused   = 180 * 24 * time.Hour
	sessionUseWrite = 24 * time.Hour
)

const (
	EndedPasswordChanged     = "password_changed"
	EndedSignedOutEverywhere = "signed_out_everywhere"
	EndedAccountDeleted      = "account_deleted"
	endedSignedOutHere       = "session_ended"
)

type SessionEndedError struct {
	Reason string
}

func (e SessionEndedError) Error() string {
	return e.Reason
}

type Session struct {
	hash      []byte
	accountID []byte
}

func (s *Service) FindSession(ctx context.Context, token string, accountID []byte) (Session, error) {
	hash := hashOf(token)
	row, err := s.store.GetSession(ctx, hash)
	if errors.Is(err, sql.ErrNoRows) {
		return Session{}, s.whyEnded(ctx, hash, accountID)
	}
	if err != nil {
		return Session{}, fmt.Errorf("find the session: %w", err)
	}
	now, lastUsed := s.now(), time.UnixMilli(row.LastUsedAt)
	if !now.Before(lastUsed.Add(sessionUnused)) {
		return Session{}, SessionEndedError{Reason: endedSignedOutHere}
	}
	if !now.Before(lastUsed.Add(sessionUseWrite)) {
		err := s.store.Write(ctx, func(q *db.Queries) error {
			return q.UseSession(ctx, db.UseSessionParams{
				Now: now.UnixMilli(), TokenHash: hash, AccountID: row.AccountID, WrittenUntil: now.Add(-sessionUseWrite).UnixMilli(),
			})
		})
		if err != nil {
			return Session{}, fmt.Errorf("write the use of the session: %w", err)
		}
	}
	return Session{hash: hash, accountID: row.AccountID}, nil
}

func (s *Service) whyEnded(ctx context.Context, sessionHash, accountID []byte) error {
	entry, found, err := s.removals.Find(ctx, removals.Session, sessionHash)
	if err != nil {
		return err
	}
	if found {
		return SessionEndedError{Reason: entry.Reason}
	}
	_, found, err = s.removals.Find(ctx, removals.Account, idHash(accountID))
	if err != nil {
		return err
	}
	if found {
		return SessionEndedError{Reason: EndedAccountDeleted}
	}
	return SessionEndedError{Reason: endedSignedOutHere}
}

func (s *Service) Account(ctx context.Context, session Session) (Account, error) {
	row, err := s.accountRow(ctx, session)
	if err != nil {
		return Account{}, err
	}
	return s.accountOf(ctx, row)
}

func (s *Service) accountRow(ctx context.Context, session Session) (db.Account, error) {
	row, err := s.store.GetAccount(ctx, session.accountID)
	if errors.Is(err, sql.ErrNoRows) {
		return db.Account{}, s.whyEnded(ctx, session.hash, session.accountID)
	}
	if err != nil {
		return db.Account{}, fmt.Errorf("read the account: %w", err)
	}
	return row, nil
}

func (s *Service) SignOutHere(ctx context.Context, session Session) error {
	return s.store.Write(ctx, func(q *db.Queries) error {
		err := s.removals.Add(ctx, removals.Entry{Kind: removals.Session, Hash: session.hash, Reason: endedSignedOutHere, At: s.now()})
		if err != nil {
			return err
		}
		if err := q.EndSession(ctx, db.EndSessionParams{TokenHash: session.hash, AccountID: session.accountID}); err != nil {
			return fmt.Errorf("end the session: %w", err)
		}
		return nil
	})
}

func (s *Service) SignOutEverywhere(ctx context.Context, session Session) error {
	return s.store.Write(ctx, func(q *db.Queries) error {
		return s.endSessions(ctx, q, session.accountID, EndedSignedOutEverywhere)
	})
}

func (s *Service) endSessions(ctx context.Context, q *db.Queries, accountID []byte, reason string, more ...removals.Entry) error {
	hashes, err := q.ListSessions(ctx, accountID)
	if err != nil {
		return fmt.Errorf("read the sessions: %w", err)
	}
	entries := more
	for _, hash := range hashes {
		entries = append(entries, removals.Entry{Kind: removals.Session, Hash: hash, Reason: reason, At: s.now()})
	}
	if err := s.removals.Add(ctx, entries...); err != nil {
		return err
	}
	if err := q.EndSessions(ctx, accountID); err != nil {
		return fmt.Errorf("end the sessions: %w", err)
	}
	return nil
}

func idHash(id []byte) []byte {
	hash := sha256.Sum256(id)
	return hash[:]
}
