package store

import (
	"context"
	"database/sql"
	"embed"
	"fmt"
	"io/fs"

	"financement/server/internal/store/db"
)

//go:embed migrations/*.sql
var files embed.FS

type Store struct {
	*db.Queries
	database *Database
}

func Open(ctx context.Context, path string, key []byte) (*Store, error) {
	migrations, err := fs.Sub(files, "migrations")
	if err != nil {
		return nil, fmt.Errorf("read the migrations: %w", err)
	}
	database, err := OpenDatabase(ctx, path, key, migrations)
	if err != nil {
		return nil, err
	}
	return &Store{Queries: db.New(database.Reader), database: database}, nil
}

func (s *Store) Write(ctx context.Context, work func(*db.Queries) error) error {
	return s.database.Write(ctx, func(tx *sql.Tx) error { return work(db.New(tx)) })
}

func (s *Store) Read(ctx context.Context, work func(*db.Queries) error) error {
	return s.database.Read(ctx, func(tx *sql.Tx) error { return work(db.New(tx)) })
}

func (s *Store) Close() error {
	return s.database.Close()
}
