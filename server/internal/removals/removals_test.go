package removals

import (
	"bytes"
	"context"
	"path/filepath"
	"testing"
	"time"
)

func TestRemovals(t *testing.T) {
	ctx := context.Background()
	list, err := Open(ctx, filepath.Join(t.TempDir(), "removals.db"), bytes.Repeat([]byte{1}, 32))
	if err != nil {
		t.Fatal(err)
	}
	defer list.Close()
	hash, start := bytes.Repeat([]byte{7}, 32), time.UnixMilli(1_000_000)
	later := start.Add(time.Hour)
	for _, at := range []time.Time{start, later, start} {
		err := list.Add(ctx, Entry{Kind: Session, Hash: hash, Reason: at.String(), At: at}, Entry{Kind: Password, Hash: hash, At: at})
		if err != nil {
			t.Fatal(err)
		}
	}
	session, found, err := list.Find(ctx, Session, hash)
	if err != nil || !found || session.Reason != start.String() || !session.At.Equal(start) {
		t.Fatalf("got %+v, %v and %v", session, found, err)
	}
	password, found, err := list.Find(ctx, Password, hash)
	if err != nil || !found || !password.At.Equal(later) {
		t.Fatalf("got %+v, %v and %v", password, found, err)
	}
	if _, found, err := list.Find(ctx, Account, hash); err != nil || found {
		t.Fatalf("got %v and %v", found, err)
	}
	if err := list.DeleteOld(ctx, start); err != nil {
		t.Fatal(err)
	}
	entries, err := list.All(ctx)
	if err != nil || len(entries) != 1 || entries[0].Kind != Password {
		t.Fatalf("got %+v and %v", entries, err)
	}
}
