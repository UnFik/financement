package account

import (
	"bytes"
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"errors"
	"fmt"
	"slices"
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
	EndedPhoneRemoved        = "phone_removed"
	endedSignedOutHere       = "session_ended"
)

type SessionEndedError struct {
	Reason string
}

func (e SessionEndedError) Error() string {
	return e.Reason
}

type Session struct {
	hash       []byte
	accountID  []byte
	phoneID    []byte
	signedHash [sha256.Size]byte
}

func (s Session) AccountID() []byte {
	return s.accountID
}

func (s Session) PhoneID() []byte {
	return s.phoneID
}

func (s Session) SignedHash() [sha256.Size]byte {
	return s.signedHash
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
	plain, err := base64.RawURLEncoding.DecodeString(token)
	if err != nil {
		return Session{}, fmt.Errorf("decode the token: %w", err)
	}
	return Session{hash: hash, accountID: row.AccountID, phoneID: row.PhoneID, signedHash: sha256.Sum256(plain)}, nil
}

func (s *Service) ConfirmSession(ctx context.Context, q *db.Queries, session Session) (Session, error) {
	row, err := q.GetSession(ctx, session.hash)
	if errors.Is(err, sql.ErrNoRows) {
		return Session{}, s.whyEnded(ctx, session.hash, session.accountID)
	}
	if err != nil {
		return Session{}, fmt.Errorf("find the session: %w", err)
	}
	session.phoneID = row.PhoneID
	return session, nil
}

func (s *Service) ConnectSession(ctx context.Context, q *db.Queries, session Session, phoneID []byte) error {
	if err := s.endPhoneSessions(ctx, q, session.accountID, phoneID, endedSignedOutHere, session.hash); err != nil {
		return err
	}
	if err := q.ConnectSession(ctx, db.ConnectSessionParams{PhoneID: phoneID, TokenHash: session.hash, AccountID: session.accountID}); err != nil {
		return fmt.Errorf("connect the session: %w", err)
	}
	return nil
}

func (s *Service) RemovePhone(ctx context.Context, q *db.Queries, accountID, phoneID []byte) error {
	return s.endPhoneSessions(ctx, q, accountID, phoneID, EndedPhoneRemoved, nil)
}

func (s *Service) LeavePhone(ctx context.Context, q *db.Queries, accountID, phoneID []byte) error {
	return s.endPhoneSessions(ctx, q, accountID, phoneID, endedSignedOutHere, nil)
}

func (s *Service) endPhoneSessions(ctx context.Context, q *db.Queries, accountID, phoneID []byte, reason string, kept []byte) error {
	hashes, err := q.ListPhoneSessions(ctx, db.ListPhoneSessionsParams{AccountID: accountID, PhoneID: phoneID})
	if err != nil {
		return fmt.Errorf("read the sessions of the phone: %w", err)
	}
	hashes = slices.DeleteFunc(hashes, func(hash []byte) bool { return bytes.Equal(hash, kept) })
	if len(hashes) == 0 {
		return nil
	}
	if err := s.removals.Add(ctx, s.endedSessions(hashes, reason)...); err != nil {
		return err
	}
	for _, hash := range hashes {
		if err := q.EndSession(ctx, db.EndSessionParams{TokenHash: hash, AccountID: accountID}); err != nil {
			return fmt.Errorf("end the session of the phone: %w", err)
		}
	}
	return nil
}

func (s *Service) endedSessions(hashes [][]byte, reason string) []removals.Entry {
	entries := make([]removals.Entry, len(hashes))
	for index, hash := range hashes {
		entries[index] = removals.Entry{Kind: removals.Session, Hash: hash, Reason: reason, At: s.now()}
	}
	return entries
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
	if err := s.removals.Add(ctx, append(more, s.endedSessions(hashes, reason)...)...); err != nil {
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
