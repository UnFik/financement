package copies

import (
	"bytes"
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/store/db"
)

const (
	joinValid    = 5 * time.Minute
	approvalKept = 24 * time.Hour
)

type Join struct {
	Expires    time.Time
	Accepted   bool
	ListNumber int64
	Approval   []byte
}

func (s *Service) AddJoin(ctx context.Context, session account.Session, id locked.ID, phone locked.Phone) (Join, error) {
	expires := s.now().Add(joinValid)
	err := s.store.Write(ctx, func(q *db.Queries) error {
		session, err := s.accounts.ConfirmSession(ctx, q, session)
		if err != nil {
			return err
		}
		if _, _, err := s.load(ctx, q, session.AccountID()); err != nil {
			return err
		}
		known, err := q.GetJoin(ctx, db.GetJoinParams{AccountID: session.AccountID(), ID: id[:]})
		if err == nil {
			if joinPhone(known) != phone {
				return ErrJoinExists
			}
			expires = time.UnixMilli(known.ExpiresAt)
			return nil
		}
		if !errors.Is(err, sql.ErrNoRows) {
			return fmt.Errorf("find the join: %w", err)
		}
		err = q.AddJoin(ctx, db.AddJoinParams{
			AccountID: session.AccountID(), ID: id[:], PhoneID: phone.ID[:], SignKey: phone.SignKey[:], BoxKey: phone.BoxKey[:],
			ExpiresAt: expires.UnixMilli(),
		})
		if err != nil {
			return fmt.Errorf("add the join: %w", err)
		}
		return nil
	})
	return Join{Expires: expires}, err
}

func (s *Service) Join(ctx context.Context, session account.Session, id locked.ID) (Join, error) {
	row, err := s.store.GetJoin(ctx, db.GetJoinParams{AccountID: session.AccountID(), ID: id[:]})
	if errors.Is(err, sql.ErrNoRows) {
		return Join{}, ErrJoinNotValid
	}
	if err != nil {
		return Join{}, fmt.Errorf("find the join: %w", err)
	}
	join := Join{Expires: time.UnixMilli(row.ExpiresAt), Accepted: row.UsedAt != nil, Approval: row.Approval}
	end := join.Expires
	if join.Accepted {
		join.ListNumber = *row.ListNumber
		end = time.UnixMilli(*row.UsedAt).Add(approvalKept)
	}
	if !s.now().Before(end) {
		return Join{}, ErrJoinNotValid
	}
	return join, nil
}

func (s *Service) useJoin(ctx context.Context, c change) error {
	row, err := c.q.GetJoin(ctx, db.GetJoinParams{AccountID: c.entry.Account[:], ID: c.step.Join[:]})
	if errors.Is(err, sql.ErrNoRows) {
		return ErrJoinNotValid
	}
	if err != nil {
		return fmt.Errorf("find the join: %w", err)
	}
	now, number := s.now(), int64(c.entry.Number)
	added := c.entry.Phones[len(c.entry.Phones)-1]
	if row.UsedAt != nil || !now.Before(time.UnixMilli(row.ExpiresAt)) || joinPhone(row) != added || len(c.step.Approval) != locked.ApprovalSize {
		return ErrJoinNotValid
	}
	used := now.UnixMilli()
	err = c.q.UseJoin(ctx, db.UseJoinParams{
		UsedAt: &used, ListNumber: &number, Approval: bytes.Clone(c.step.Approval), AccountID: row.AccountID, ID: row.ID,
	})
	if err != nil {
		return fmt.Errorf("use the join: %w", err)
	}
	return nil
}

func joinPhone(row db.Join) locked.Phone {
	return locked.Phone{ID: locked.ID(row.PhoneID), SignKey: locked.Hash(row.SignKey), BoxKey: locked.Hash(row.BoxKey)}
}
