package httpapi

import (
	"context"
	"database/sql"
	"path/filepath"
	"slices"
	"testing"

	"financement/server/internal/contenttest"
)

func (a *testAPI) openDatabase(t *testing.T, name string) *sql.DB {
	t.Helper()
	key := map[string][]byte{"server.db": testKeys.Database, "removals.db": testKeys.Removals}[name]
	return contenttest.Open(t, filepath.Join(a.folder, "data", name), key)
}

func (a *testAPI) change(t *testing.T, statement string) {
	t.Helper()
	if _, err := a.openDatabase(t, "server.db").ExecContext(context.Background(), statement); err != nil {
		t.Fatal(err)
	}
}

func (a *testAPI) databaseContent(t *testing.T) []byte {
	t.Helper()
	return slices.Concat(contenttest.Values(t, a.openDatabase(t, "server.db")), contenttest.Values(t, a.openDatabase(t, "removals.db")))
}
