package httpapi

import (
	"bytes"
	"context"
	"encoding/hex"
	"fmt"
	"path/filepath"
	"testing"

	"github.com/ncruces/go-sqlite3"
	"github.com/ncruces/go-sqlite3/driver"
)

func (a *testAPI) databaseContent(t *testing.T) []byte {
	t.Helper()
	var content bytes.Buffer
	for name, number := range map[string]byte{"server.db": 1, "removals.db": 2} {
		key := hex.EncodeToString(bytes.Repeat([]byte{number}, 32))
		database, err := driver.Open("file:"+filepath.Join(a.folder, "data", name)+"?vfs=adiantum", func(connection *sqlite3.Conn) error {
			return connection.Exec("PRAGMA hexkey='" + key + "'; PRAGMA query_only=ON;")
		})
		if err != nil {
			t.Fatal(err)
		}
		defer database.Close()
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
