package contenttest

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"net/url"
	"strings"
	"testing"

	"github.com/ncruces/go-sqlite3"
	"github.com/ncruces/go-sqlite3/driver"
	_ "github.com/ncruces/go-sqlite3/vfs/adiantum"
)

func Open(t testing.TB, path string, key []byte) *sql.DB {
	t.Helper()
	name := url.URL{Scheme: "file", Path: path, RawQuery: "vfs=adiantum&mode=rw"}
	database, err := driver.Open(name.String(), func(connection *sqlite3.Conn) error {
		return connection.Exec("PRAGMA hexkey='" + hex.EncodeToString(key) + "'; PRAGMA busy_timeout=5000;")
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

func Values(t testing.TB, database *sql.DB) []byte {
	t.Helper()
	var content bytes.Buffer
	add := func(row []any) {
		for _, value := range row {
			if raw, isBytes := value.([]byte); isBytes {
				content.Write(raw)
			} else {
				fmt.Fprint(&content, value)
			}
			content.WriteByte('\n')
		}
	}
	var tables []string
	read(t, database, "SELECT name FROM sqlite_schema WHERE type = 'table'", func(row []any) {
		tables = append(tables, row[0].(string))
	})
	for _, table := range tables {
		read(t, database, `SELECT * FROM "`+table+`"`, add)
	}
	return content.Bytes()
}

func read(t testing.TB, database *sql.DB, query string, use func([]any)) {
	t.Helper()
	rows, err := database.QueryContext(context.Background(), query)
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	columns, err := rows.Columns()
	if err != nil {
		t.Fatal(err)
	}
	for rows.Next() {
		values, targets := make([]any, len(columns)), make([]any, len(columns))
		for index := range values {
			targets[index] = &values[index]
		}
		if err := rows.Scan(targets...); err != nil {
			t.Fatal(err)
		}
		use(values)
	}
	if err := rows.Err(); err != nil {
		t.Fatal(err)
	}
}

func Has(content []byte, text string) bool {
	forms := []string{text, hex.EncodeToString([]byte(text)), strings.ToUpper(hex.EncodeToString([]byte(text)))}
	var wide []byte
	for _, letter := range []byte(text) {
		wide = append(wide, letter, 0)
	}
	forms = append(forms, string(wide))
	for before := range 3 {
		part := append(make([]byte, before), text...)
		part = part[:len(part)-len(part)%3]
		first := (before*8 + 5) / 6
		for _, encoding := range []*base64.Encoding{base64.RawStdEncoding, base64.RawURLEncoding} {
			if encoded := encoding.EncodeToString(part)[first:]; len(encoded) >= 5 {
				forms = append(forms, encoded)
			}
		}
	}
	for _, form := range forms {
		if bytes.Contains(content, []byte(form)) {
			return true
		}
	}
	return false
}
