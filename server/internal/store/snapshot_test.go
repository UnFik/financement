package store

import (
	"bytes"
	"context"
	"encoding/hex"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"financement/server/internal/store/db"
)

func newSource(t *testing.T) (string, []byte) {
	t.Helper()
	path, key := filepath.Join(t.TempDir(), "with space?.db"), bytes.Repeat([]byte{7}, 32)
	data, err := Open(context.Background(), path, key)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := data.Close(); err != nil {
			t.Error(err)
		}
	})
	err = data.Write(context.Background(), func(q *db.Queries) error {
		_, err := q.AddAccount(context.Background(), db.AddAccountParams{ID: bytes.Repeat([]byte{1}, 16), Email: "sari@example.com", EmailKey: "sari@example.com", PasswordHash: "x"})
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	return path, key
}

func TestSnapshotOfAnOpenDatabase(t *testing.T) {
	ctx := context.Background()
	source, key := newSource(t)
	target := filepath.Join(t.TempDir(), "copy ?.db")
	if err := Snapshot(ctx, source, key, target); err != nil {
		t.Fatal(err)
	}
	content, err := os.ReadFile(target)
	if err != nil {
		t.Fatal(err)
	}
	if bytes.HasPrefix(content, []byte("SQLite")) || bytes.Contains(content, []byte("sari@example.com")) {
		t.Fatal("the snapshot is readable")
	}
	if err := CheckSnapshot(ctx, target, key); err != nil {
		t.Fatal(err)
	}
	copied, err := Open(ctx, target, key)
	if err != nil {
		t.Fatal(err)
	}
	accounts, err := copied.ListAccounts(ctx)
	if err := errors.Join(err, copied.Close()); err != nil || len(accounts) != 1 {
		t.Fatalf("got %d accounts and %v", len(accounts), err)
	}
}

func TestSnapshotWithAProblem(t *testing.T) {
	ctx := context.Background()
	source, key := newSource(t)
	err := Snapshot(ctx, source, key, filepath.Join(t.TempDir(), "missing", "copy.db"))
	if err == nil || strings.Contains(strings.ToLower(err.Error()), hex.EncodeToString(key)) {
		t.Fatalf("got %v", err)
	}
	statements := map[string]string{
		"row is missing":        "DELETE FROM accounts",
		"table is missing":      "DROP TABLE password_limits",
		"table is new":          "CREATE TABLE other (id INTEGER)",
		"owner is missing":      "INSERT INTO sessions VALUES (zeroblob(32), zeroblob(16), NULL, 1, 1)",
		"numbers are not there": "DROP TABLE backup_rows",
	}
	for name, statement := range statements {
		t.Run(name, func(t *testing.T) {
			target := filepath.Join(t.TempDir(), "copy.db")
			if err := Snapshot(ctx, source, key, target); err != nil {
				t.Fatal(err)
			}
			pool, err := connect(target, key, "immediate", "PRAGMA foreign_keys=OFF;")
			if err != nil {
				t.Fatal(err)
			}
			_, err = pool.ExecContext(ctx, statement)
			if err := errors.Join(err, pool.Close()); err != nil {
				t.Fatal(err)
			}
			if err := CheckSnapshot(ctx, target, key); !errors.Is(err, ErrDamaged) {
				t.Fatalf("got %v", err)
			}
		})
	}
	target := filepath.Join(t.TempDir(), "copy.db")
	if err := Snapshot(ctx, source, key, target); err != nil {
		t.Fatal(err)
	}
	if err := CheckSnapshot(ctx, target, bytes.Repeat([]byte{8}, 32)); !errors.Is(err, ErrWrongKey) {
		t.Fatalf("got %v", err)
	}
}
