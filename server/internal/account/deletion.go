package account

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"financement/server/internal/removals"
	"financement/server/internal/store/db"
)

func (s *Service) Delete(ctx context.Context, session Session, permission string) error {
	var email string
	now := s.now()
	err := s.store.Write(ctx, func(q *db.Queries) error {
		row, err := q.GetAccount(ctx, session.accountID)
		if errors.Is(err, sql.ErrNoRows) {
			return s.whyEnded(ctx, session.hash, session.accountID)
		}
		if err != nil {
			return fmt.Errorf("read the account: %w", err)
		}
		if _, err := s.UsePermission(ctx, q, session, DeleteAccount, permission); err != nil {
			return err
		}
		err = s.removals.Add(ctx, removals.Entry{Kind: removals.Account, Hash: idHash(row.ID), Reason: EndedAccountDeleted, At: now})
		if err != nil {
			return err
		}
		email = row.Email
		return s.deleteAccount(ctx, q, row.ID, row.EmailKey)
	})
	if err != nil {
		return err
	}
	s.report(s.mail.Send(context.WithoutCancel(ctx), deletedMessage(email, now)))
	return nil
}

func (s *Service) TellCopyDeleted(ctx context.Context, email string, at time.Time) {
	s.report(s.mail.Send(context.WithoutCancel(ctx), copyDeletedMessage(email, at)))
}

func (s *Service) deleteAccount(ctx context.Context, q *db.Queries, id []byte, emailKey string) error {
	if err := q.DeletePasswordLimit(ctx, s.emailLimit(emailKey)); err != nil {
		return fmt.Errorf("delete the count of wrong passwords: %w", err)
	}
	if err := q.DeleteAccount(ctx, id); err != nil {
		return fmt.Errorf("delete the account: %w", err)
	}
	return nil
}
