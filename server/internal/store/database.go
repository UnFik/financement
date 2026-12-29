package store

import (
	"context"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"io/fs"
	"net/url"
	"os"
	"path/filepath"

	"github.com/ncruces/go-sqlite3"
	"github.com/ncruces/go-sqlite3/driver"
	_ "github.com/ncruces/go-sqlite3/vfs/adiantum"
	"github.com/pressly/goose/v3"
)

const readers = 4

var ErrWrongKey = errors.New("the key is wrong or the file is not a database of this server")

type Database struct {
	Writer *sql.DB
	Reader *sql.DB
}

func OpenDatabase(ctx context.Context, path string, key []byte, migrations fs.FS) (*Database, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return nil, fmt.Errorf("make the data folder: %w", err)
	}
	file, err := os.OpenFile(path, os.O_CREATE|os.O_RDWR, 0o600)
	if err != nil {
		return nil, fmt.Errorf("make the database file: %w", err)
	}
	if err := file.Close(); err != nil {
		return nil, fmt.Errorf("make the database file: %w", err)
	}

	writer, err := connect(path, key, "immediate", "PRAGMA page_size=8192; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA secure_delete=ON;")
	if err != nil {
		return nil, err
	}
	writer.SetMaxOpenConns(1)
	database := &Database{Writer: writer}
	if err := database.migrate(ctx, migrations); err != nil {
		return nil, errors.Join(err, database.Close())
	}
	reader, err := connect(path, key, "deferred", "PRAGMA query_only=ON;")
	if err != nil {
		return nil, errors.Join(err, database.Close())
	}
	reader.SetMaxOpenConns(readers)
	reader.SetMaxIdleConns(readers)
	database.Reader = reader
	return database, nil
}

func (d *Database) Close() error {
	var readerErr error
	if d.Reader != nil {
		readerErr = d.Reader.Close()
	}
	return errors.Join(readerErr, d.Writer.Close())
}

func (d *Database) Write(ctx context.Context, work func(*sql.Tx) error) error {
	tx, err := d.Writer.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("start the transaction: %w", err)
	}
	if err := work(tx); err != nil {
		return errors.Join(err, tx.Rollback())
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("complete the transaction: %w", err)
	}
	return nil
}

func (d *Database) Read(ctx context.Context, work func(*sql.Tx) error) error {
	tx, err := d.Reader.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("start the read transaction: %w", err)
	}
	workErr, endErr := work(tx), tx.Rollback()
	if errors.Is(endErr, sql.ErrTxDone) {
		endErr = nil
	}
	return errors.Join(workErr, endErr)
}

func (d *Database) migrate(ctx context.Context, migrations fs.FS) error {
	if err := d.Writer.PingContext(ctx); err != nil {
		if errors.Is(err, sqlite3.NOTADB) {
			return ErrWrongKey
		}
		return fmt.Errorf("open the database: %w", err)
	}
	provider, err := goose.NewProvider(goose.DialectSQLite3, d.Writer, migrations)
	if err != nil {
		return fmt.Errorf("read the migrations: %w", err)
	}
	if _, err := provider.Up(ctx); err != nil {
		return fmt.Errorf("run the migrations: %w", err)
	}
	return nil
}

func connect(path string, key []byte, lock, settings string) (*sql.DB, error) {
	name := url.URL{Scheme: "file", Path: path, RawQuery: "vfs=adiantum&_txlock=" + lock}
	pool, err := driver.Open(name.String(), func(connection *sqlite3.Conn) error {
		if err := connection.Exec("PRAGMA hexkey='" + hex.EncodeToString(key) + "'"); err != nil {
			return errors.New("the database refused the key")
		}
		return connection.Exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA temp_store=memory; " + settings)
	})
	if err != nil {
		return nil, fmt.Errorf("open the database: %w", err)
	}
	return pool, nil
}
