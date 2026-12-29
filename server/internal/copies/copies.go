package copies

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/removals"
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
	ErrKeyReplaced    = errors.New("the data key is not the current one")
	ErrNumberWrong    = errors.New("the own number is not the next one")
	ErrPhoneHeld      = errors.New("another phone removes this phone")
	ErrSendPart       = errors.New("a new send does not have all its changes")
	ErrCount          = errors.New("the request has the wrong number of parts")
	ErrStepWrong      = errors.New("the step has the wrong number of entries")
	ErrNewerNeeded    = errors.New("the server waits for the newer phone list")
)

type Options struct {
	Store    *store.Store
	Accounts *account.Service
	Removals *removals.List
	Now      func() time.Time
}

type Service struct {
	store    *store.Store
	accounts *account.Service
	removals *removals.List
	now      func() time.Time
}

func New(options Options) *Service {
	return &Service{store: options.Store, accounts: options.Accounts, removals: options.Removals, now: options.Now}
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

func (s *Service) CheckPhone(ctx context.Context, session account.Session) error {
	return s.store.Read(ctx, func(q *db.Queries) error {
		_, _, err := s.loadFor(ctx, q, session)
		return err
	})
}

func (s *Service) loadFor(ctx context.Context, q *db.Queries, session account.Session) (*locked.History, db.Phone, error) {
	history, _, err := s.load(ctx, q, session.AccountID())
	if err != nil {
		return nil, db.Phone{}, err
	}
	id := sessionPhone(session)
	if _, listed := history.Newest().Phone(id); !listed {
		return nil, db.Phone{}, account.ErrPhoneNotListed
	}
	phone, err := q.GetPhone(ctx, db.GetPhoneParams{AccountID: session.AccountID(), PhoneID: id[:]})
	if err != nil {
		return nil, db.Phone{}, fmt.Errorf("read the phone: %w", err)
	}
	return history, phone, nil
}

func sessionPhone(session account.Session) locked.ID {
	if session.PhoneID() == nil {
		return locked.RecoveryKey
	}
	return locked.ID(session.PhoneID())
}
