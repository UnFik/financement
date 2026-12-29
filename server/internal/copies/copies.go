package copies

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/store"
	"financement/server/internal/store/db"
)

var (
	ErrEmailNotProved = errors.New("the email is not proved")
	ErrMissing        = errors.New("the server has no copy")
	ErrExists         = errors.New("the server has a different copy")
	ErrDeleted        = errors.New("the user deleted this copy")
	ErrKeyBoxes       = errors.New("the key boxes do not agree with the entry")
	ErrJoinExists     = errors.New("the join has other values")
	ErrJoinNotValid   = errors.New("the join is not valid")
	ErrCheckpointOld  = errors.New("a checkpoint is lower than the last change of the phone")
	ErrStepWrong      = errors.New("the step has the wrong number of entries")
)

type Options struct {
	Store    *store.Store
	Accounts *account.Service
	Now      func() time.Time
}

type Service struct {
	store    *store.Store
	accounts *account.Service
	now      func() time.Time
}

func New(options Options) *Service {
	return &Service{store: options.Store, accounts: options.Accounts, now: options.Now}
}

func (s *Service) load(ctx context.Context, q *db.Queries, accountID []byte) (*locked.History, []db.ListEntriesRow, error) {
	copy, err := q.GetCopy(ctx, accountID)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil, ErrMissing
	}
	if err != nil {
		return nil, nil, fmt.Errorf("read the copy: %w", err)
	}
	rows, err := q.ListEntries(ctx, accountID)
	if err != nil {
		return nil, nil, fmt.Errorf("read the phone list: %w", err)
	}
	entries := make([][]byte, len(rows))
	for index, row := range rows {
		entries[index] = row.Entry
	}
	history, err := locked.LoadHistory(locked.ID(accountID), locked.ID(copy.CopyID), entries)
	if err != nil {
		return nil, nil, fmt.Errorf("the stored phone list is damaged: %v", err)
	}
	return history, rows, nil
}

func sessionPhone(session account.Session) locked.ID {
	if session.PhoneID() == nil {
		return locked.RecoveryKey
	}
	return locked.ID(session.PhoneID())
}
