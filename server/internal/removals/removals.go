package removals

import (
	"context"
	"database/sql"
	"embed"
	"errors"
	"fmt"
	"io/fs"
	"time"

	"financement/server/internal/removals/db"
	"financement/server/internal/store"
)

type Kind string

const (
	Account  Kind = "account"
	Copy     Kind = "copy"
	Session  Kind = "session"
	Password Kind = "password"
)

type Entry struct {
	Kind   Kind
	Hash   []byte
	Reason string
	At     time.Time
}

//go:embed migrations/*.sql
var files embed.FS

type List struct {
	queries  *db.Queries
	database *store.Database
}

func Open(ctx context.Context, path string, key []byte) (*List, error) {
	migrations, err := fs.Sub(files, "migrations")
	if err != nil {
		return nil, fmt.Errorf("read the migrations of the removals: %w", err)
	}
	database, err := store.OpenDatabase(ctx, path, key, migrations)
	if err != nil {
		return nil, fmt.Errorf("open the removals: %w", err)
	}
	return &List{queries: db.New(database.Reader), database: database}, nil
}

func (l *List) Close() error {
	return l.database.Close()
}

func (l *List) Add(ctx context.Context, entries ...Entry) error {
	return l.database.Write(ctx, func(tx *sql.Tx) error {
		queries := db.New(tx)
		for _, entry := range entries {
			err := queries.AddRemoval(ctx, db.AddRemovalParams{
				Kind: string(entry.Kind), Hash: entry.Hash, Reason: entry.Reason, RemovedAt: entry.At.UnixMilli(),
			})
			if err != nil {
				return fmt.Errorf("add a removal: %w", err)
			}
		}
		return nil
	})
}

func (l *List) Find(ctx context.Context, kind Kind, hash []byte) (Entry, bool, error) {
	row, err := l.queries.GetRemoval(ctx, db.GetRemovalParams{Kind: string(kind), Hash: hash})
	if errors.Is(err, sql.ErrNoRows) {
		return Entry{}, false, nil
	}
	if err != nil {
		return Entry{}, false, fmt.Errorf("find a removal: %w", err)
	}
	return entryOf(row), true, nil
}

func (l *List) All(ctx context.Context) ([]Entry, error) {
	rows, err := l.queries.ListRemovals(ctx)
	if err != nil {
		return nil, fmt.Errorf("read the removals: %w", err)
	}
	entries := make([]Entry, len(rows))
	for index, row := range rows {
		entries[index] = entryOf(row)
	}
	return entries, nil
}

type PhoneList struct {
	Copy   []byte
	Number int64
	Entry  []byte
	At     time.Time
}

func (l *List) KeepPhoneLists(ctx context.Context, lists ...PhoneList) error {
	return l.database.Write(ctx, func(tx *sql.Tx) error {
		queries := db.New(tx)
		for _, list := range lists {
			err := queries.KeepPhoneList(ctx, db.KeepPhoneListParams{
				CopyHash: list.Copy, Number: list.Number, EntryHash: list.Entry, WrittenAt: list.At.UnixMilli(),
			})
			if err != nil {
				return fmt.Errorf("keep the place of a phone list: %w", err)
			}
		}
		return nil
	})
}

func (l *List) FindPhoneList(ctx context.Context, copyHash []byte) (PhoneList, bool, error) {
	row, err := l.queries.GetPhoneList(ctx, copyHash)
	if errors.Is(err, sql.ErrNoRows) {
		return PhoneList{}, false, nil
	}
	if err != nil {
		return PhoneList{}, false, fmt.Errorf("find the place of a phone list: %w", err)
	}
	return phoneListOf(row), true, nil
}

func (l *List) PhoneLists(ctx context.Context) ([]PhoneList, error) {
	rows, err := l.queries.ListPhoneLists(ctx)
	if err != nil {
		return nil, fmt.Errorf("read the places of the phone lists: %w", err)
	}
	lists := make([]PhoneList, len(rows))
	for index, row := range rows {
		lists[index] = phoneListOf(row)
	}
	return lists, nil
}

func phoneListOf(row db.PhoneList) PhoneList {
	return PhoneList{Copy: row.CopyHash, Number: row.Number, Entry: row.EntryHash, At: time.UnixMilli(row.WrittenAt)}
}

func (l *List) DeleteOld(ctx context.Context, until time.Time) error {
	return l.database.Write(ctx, func(tx *sql.Tx) error {
		queries := db.New(tx)
		if err := queries.DeleteOldRemovals(ctx, until.UnixMilli()); err != nil {
			return fmt.Errorf("delete the old removals: %w", err)
		}
		if err := queries.DeleteOldPhoneLists(ctx, until.UnixMilli()); err != nil {
			return fmt.Errorf("delete the old places of the phone lists: %w", err)
		}
		return nil
	})
}

func entryOf(row db.Removal) Entry {
	return Entry{Kind: Kind(row.Kind), Hash: row.Hash, Reason: row.Reason, At: time.UnixMilli(row.RemovedAt)}
}
