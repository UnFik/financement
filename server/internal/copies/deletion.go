package copies

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"errors"
	"fmt"

	"financement/server/internal/account"
	"financement/server/internal/removals"
	"financement/server/internal/store/db"
)

func (s *Service) Delete(ctx context.Context, session account.Session, permission string) error {
	var email string
	now := s.now()
	err := s.store.Write(ctx, func(q *db.Queries) error {
		session, err := s.accounts.ConfirmSession(ctx, q, session)
		if err != nil {
			return err
		}
		copy, err := q.GetCopy(ctx, session.AccountID())
		if errors.Is(err, sql.ErrNoRows) {
			return nil
		}
		if err != nil {
			return fmt.Errorf("read the copy: %w", err)
		}
		if _, err := s.accounts.UsePermission(ctx, q, session, account.DeleteCopy, permission); err != nil {
			return err
		}
		row, err := q.GetAccount(ctx, session.AccountID())
		if err != nil {
			return fmt.Errorf("read the account: %w", err)
		}
		if err := s.removals.Add(ctx, removals.Entry{Kind: removals.Copy, Hash: copyHash(copy.CopyID), At: now}); err != nil {
			return err
		}
		email = row.Email
		return deleteCopy(ctx, q, copy.AccountID)
	})
	if err != nil || email == "" {
		return err
	}
	s.accounts.TellCopyDeleted(ctx, email, now)
	return nil
}

func deleteCopy(ctx context.Context, q *db.Queries, accountID []byte) error {
	if err := q.DisconnectSessions(ctx, accountID); err != nil {
		return fmt.Errorf("disconnect the sessions: %w", err)
	}
	if err := q.DeleteCopy(ctx, accountID); err != nil {
		return fmt.Errorf("delete the copy: %w", err)
	}
	return nil
}

func (s *Service) FinishRemovals(ctx context.Context) error {
	var ahead []removals.PhoneList
	err := s.store.Write(ctx, func(q *db.Queries) error {
		rows, err := q.ListCopies(ctx)
		if err != nil {
			return fmt.Errorf("read the copies: %w", err)
		}
		for _, row := range rows {
			_, removed, err := s.removals.Find(ctx, removals.Copy, copyHash(row.CopyID))
			if err != nil {
				return err
			}
			if removed {
				if err := deleteCopy(ctx, q, row.AccountID); err != nil {
					return err
				}
				continue
			}
			isAhead, err := s.comparePlace(ctx, q, row)
			if err != nil {
				return err
			}
			if isAhead {
				ahead = append(ahead, removals.PhoneList{Copy: copyHash(row.CopyID), Number: row.ListNumber, Entry: row.EntryHash, At: s.now()})
			}
		}
		return nil
	})
	if err != nil {
		return err
	}
	return s.removals.KeepPhoneLists(ctx, ahead...)
}

func copyHash(id []byte) []byte {
	hash := sha256.Sum256(id)
	return hash[:]
}
