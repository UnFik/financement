package store

import (
	"context"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"net/url"
	"strings"

	"github.com/ncruces/go-sqlite3"
)

var ErrDamaged = errors.New("the database of the backup is damaged")

const countTable = "backup_rows"

func Snapshot(ctx context.Context, path string, key []byte, target string) error {
	source, err := connect(path, key, "deferred", "")
	if err != nil {
		return err
	}
	name := url.URL{Scheme: "file", Path: target, RawQuery: "vfs=adiantum&hexkey=" + hex.EncodeToString(key)}
	_, err = source.ExecContext(ctx, "VACUUM INTO ?", name.String())
	if err := errors.Join(withoutText(err), source.Close()); err != nil {
		return fmt.Errorf("make a snapshot: %w", err)
	}
	return change(ctx, target, key, func(tx *sql.Tx) error {
		if _, err := tx.ExecContext(ctx, "CREATE TABLE "+countTable+" (name TEXT NOT NULL PRIMARY KEY, count INTEGER NOT NULL) STRICT"); err != nil {
			return fmt.Errorf("add the numbers of rows: %w", err)
		}
		counts, err := countRows(ctx, tx)
		if err != nil {
			return err
		}
		for table, count := range counts {
			if _, err := tx.ExecContext(ctx, "INSERT INTO "+countTable+" (name, count) VALUES (?, ?)", table, count); err != nil {
				return fmt.Errorf("write the number of rows: %w", err)
			}
		}
		return nil
	})
}

func CheckSnapshot(ctx context.Context, path string, key []byte) error {
	return change(ctx, path, key, func(tx *sql.Tx) error {
		var result string
		if err := tx.QueryRowContext(ctx, "PRAGMA integrity_check").Scan(&result); err != nil {
			return errors.Join(ErrDamaged, err)
		}
		var broken int
		if err := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM pragma_foreign_key_check").Scan(&broken); err != nil {
			return errors.Join(ErrDamaged, err)
		}
		if result != "ok" || broken != 0 {
			return ErrDamaged
		}
		if err := compareRows(ctx, tx); err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, "DROP TABLE "+countTable); err != nil {
			return fmt.Errorf("delete the numbers of rows: %w", err)
		}
		return nil
	})
}

func compareRows(ctx context.Context, tx *sql.Tx) error {
	counts, err := countRows(ctx, tx)
	if err != nil {
		return err
	}
	rows, err := tx.QueryContext(ctx, "SELECT name, count FROM "+countTable)
	if err != nil {
		return errors.Join(ErrDamaged, err)
	}
	defer rows.Close()
	written := 0
	for rows.Next() {
		var table string
		var count int64
		if err := rows.Scan(&table, &count); err != nil {
			return errors.Join(ErrDamaged, err)
		}
		if actual, found := counts[table]; !found || actual != count {
			return ErrDamaged
		}
		written++
	}
	if err := rows.Err(); err != nil {
		return errors.Join(ErrDamaged, err)
	}
	if written != len(counts) {
		return ErrDamaged
	}
	return nil
}

func countRows(ctx context.Context, tx *sql.Tx) (map[string]int64, error) {
	rows, err := tx.QueryContext(ctx, "SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> ?", countTable)
	if err != nil {
		return nil, fmt.Errorf("read the names of the tables: %w", err)
	}
	defer rows.Close()
	counts := map[string]int64{}
	for rows.Next() {
		var table string
		if err := rows.Scan(&table); err != nil {
			return nil, fmt.Errorf("read the name of a table: %w", err)
		}
		counts[table] = 0
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("read the names of the tables: %w", err)
	}
	for table := range counts {
		var count int64
		if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM "`+strings.ReplaceAll(table, `"`, `""`)+`"`).Scan(&count); err != nil {
			return nil, fmt.Errorf("count the rows of a table: %w", err)
		}
		counts[table] = count
	}
	return counts, nil
}

func change(ctx context.Context, path string, key []byte, work func(*sql.Tx) error) error {
	pool, err := connect(path, key, "immediate", "")
	if err != nil {
		return err
	}
	pool.SetMaxOpenConns(1)
	database := &Database{Writer: pool}
	err = database.Write(ctx, work)
	if errors.Is(err, sqlite3.NOTADB) {
		err = ErrWrongKey
	}
	return errors.Join(err, database.Close())
}

func withoutText(err error) error {
	if err == nil {
		return nil
	}
	var code sqlite3.ExtendedErrorCode
	if errors.As(err, &code) {
		return code
	}
	return errors.New("the database gave an error")
}
