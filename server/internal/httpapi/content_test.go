package httpapi

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/hex"
	"fmt"
	"path/filepath"
	"testing"

	"github.com/ncruces/go-sqlite3"
	"github.com/ncruces/go-sqlite3/driver"
)

func (a *testAPI) openDatabase(t *testing.T, name string, number byte) *sql.DB {
	t.Helper()
	key := hex.EncodeToString(bytes.Repeat([]byte{number}, 32))
	database, err := driver.Open("file:"+filepath.Join(a.folder, "data", name)+"?vfs=adiantum", func(connection *sqlite3.Conn) error {
		return connection.Exec("PRAGMA hexkey='" + key + "'; PRAGMA busy_timeout=5000;")
	})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := database.Close(); err != nil {
			t.Error(err)
		}
	})
	return database
}

func (a *testAPI) change(t *testing.T, statement string) {
	t.Helper()
	if _, err := a.openDatabase(t, "server.db", 1).ExecContext(context.Background(), statement); err != nil {
		t.Fatal(err)
	}
}

func (a *testAPI) databaseContent(t *testing.T) []byte {
	t.Helper()
	var content bytes.Buffer
	for name, number := range map[string]byte{"server.db": 1, "removals.db": 2} {
		database := a.openDatabase(t, name, number)
		var tables []string
		rows, err := database.QueryContext(context.Background(), "SELECT name FROM sqlite_schema WHERE type = 'table'")
		if err != nil {
			t.Fatal(err)
		}
		for rows.Next() {
			var table string
			if err := rows.Scan(&table); err != nil {
				t.Fatal(err)
			}
			tables = append(tables, table)
		}
		if err := rows.Err(); err != nil {
			t.Fatal(err)
		}
		for _, table := range tables {
			rows, err := database.QueryContext(context.Background(), "SELECT * FROM "+table)
			if err != nil {
				t.Fatal(err)
			}
			columns, err := rows.Columns()
			if err != nil {
				t.Fatal(err)
			}
			for rows.Next() {
				values := make([]any, len(columns))
				targets := make([]any, len(columns))
				for index := range values {
					targets[index] = &values[index]
				}
				if err := rows.Scan(targets...); err != nil {
					t.Fatal(err)
				}
				for _, value := range values {
					if bytesValue, isBytes := value.([]byte); isBytes {
						content.Write(bytesValue)
					} else {
						fmt.Fprint(&content, value)
					}
					content.WriteByte('\n')
				}
			}
			if err := rows.Err(); err != nil {
				t.Fatal(err)
			}
		}
	}
	return content.Bytes()
}
