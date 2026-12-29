package store

import (
	"bytes"
	"context"
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"testing"

	"financement/server/internal/store/db"
)

func testKey(value byte) []byte {
	return bytes.Repeat([]byte{value}, 32)
}

func openStore(t *testing.T, path string) *Store {
	t.Helper()
	store, err := Open(context.Background(), path, testKey(1))
	if err != nil {
		t.Fatal(err)
	}
	return store
}

func TestSecondStartChangesNothing(t *testing.T) {
	path := filepath.Join(t.TempDir(), "data", "server.db")
	first := openStore(t, path)
	generation, err := first.GetGeneration(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if err := first.Close(); err != nil {
		t.Fatal(err)
	}
	before, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}

	second := openStore(t, path)
	again, err := second.GetGeneration(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if err := second.Close(); err != nil {
		t.Fatal(err)
	}
	after, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(generation, again) || !bytes.Equal(before, after) {
		t.Fatal("the second start changed the database")
	}
	if bytes.Contains(after, []byte("SQLite format 3")) || bytes.Contains(after, []byte("CREATE TABLE")) {
		t.Fatal("the database is readable")
	}
}

func TestWrongKey(t *testing.T) {
	path := filepath.Join(t.TempDir(), "server.db")
	if err := openStore(t, path).Close(); err != nil {
		t.Fatal(err)
	}
	before, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := Open(context.Background(), path, testKey(2)); !errors.Is(err, ErrWrongKey) {
		t.Fatalf("got %v", err)
	}
	after, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(before, after) {
		t.Fatal("the wrong key changed the file")
	}
}

func TestConnectionSettings(t *testing.T) {
	store := openStore(t, filepath.Join(t.TempDir(), "server.db"))
	defer store.Close()
	settings := map[string]string{
		"journal_mode": "wal", "synchronous": "2", "foreign_keys": "1", "secure_delete": "1", "temp_store": "2", "page_size": "8192",
	}
	for name, want := range settings {
		var got string
		if err := store.database.Writer.QueryRow("PRAGMA " + name).Scan(&got); err != nil {
			t.Fatal(err)
		}
		if got != want {
			t.Errorf("%s is %s, want %s", name, got, want)
		}
	}
	if _, err := store.database.Reader.Exec("DELETE FROM server_state"); err == nil {
		t.Fatal("a reading connection can write")
	}
}

func TestFailedWriteChangesNothing(t *testing.T) {
	store := openStore(t, filepath.Join(t.TempDir(), "server.db"))
	defer store.Close()
	stop := errors.New("stop")
	err := store.database.Write(context.Background(), func(tx *sql.Tx) error {
		if _, err := tx.Exec("DELETE FROM server_state"); err != nil {
			return err
		}
		return stop
	})
	if !errors.Is(err, stop) {
		t.Fatalf("got %v", err)
	}
	if _, err := store.GetGeneration(context.Background()); err != nil {
		t.Fatal(err)
	}
	if err := store.Write(context.Background(), func(*db.Queries) error { return nil }); err != nil {
		t.Fatal(err)
	}
}
