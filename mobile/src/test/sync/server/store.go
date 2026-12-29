package store

import (
	"context"
	"database/sql"
	"errors"
)

func (s *Store) Change(ctx context.Context, statement string) (int64, error) {
	var total int64
	err := s.database.Write(ctx, func(tx *sql.Tx) error {
		result, err := tx.ExecContext(ctx, statement)
		if err != nil {
			return err
		}
		total, err = result.RowsAffected()
		return err
	})
	return total, err
}

func (s *Store) ReadRows(ctx context.Context, query string) ([]map[string]any, error) {
	found := []map[string]any{}
	err := s.database.Read(ctx, func(tx *sql.Tx) (err error) {
		rows, err := tx.QueryContext(ctx, query)
		if err != nil {
			return err
		}
		defer func() { err = errors.Join(err, rows.Close()) }()
		names, err := rows.Columns()
		if err != nil {
			return err
		}
		for rows.Next() {
			values := make([]any, len(names))
			targets := make([]any, len(names))
			for index := range values {
				targets[index] = &values[index]
			}
			if err := rows.Scan(targets...); err != nil {
				return err
			}
			row := map[string]any{}
			for index, name := range names {
				row[name] = values[index]
			}
			found = append(found, row)
		}
		return rows.Err()
	})
	return found, err
}
