package backup

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"math"
	"os"
	"path/filepath"
	"time"

	"filippo.io/age"

	"financement/server/internal/account"
	"financement/server/internal/config"
	"financement/server/internal/copies"
	"financement/server/internal/removals"
	"financement/server/internal/store"
	"financement/server/internal/store/db"
)

var (
	ErrNone       = errors.New("there is no backup for the key in key_file")
	ErrMany       = errors.New("the backup folder has backups of more than one server key")
	ErrNotOpen    = errors.New("the backup file is damaged or this private key does not open it")
	ErrOtherKey   = errors.New("key_file is not the key of this backup")
	ErrTargetUsed = errors.New("the new folder already exists")
	ErrRemovals   = errors.New("there is no removals file, so deleted data could come back")
)

type RestoreOptions struct {
	Backup       string
	Identities   []age.Identity
	ActiveFolder string
	Target       string
	WantedSecret []byte
	Now          func() time.Time
}

type Restored struct {
	Secret   []byte
	Accounts int64
	Copies   int64
	Changes  int64
}

func Newest(folder, name string) (string, error) {
	if name == "" {
		folders, err := filepath.Glob(filepath.Join(folder, "*", keyName))
		if err != nil {
			return "", err
		}
		if len(folders) > 1 {
			return "", ErrMany
		}
		if len(folders) == 0 {
			return "", ErrNone
		}
		name = filepath.Base(filepath.Dir(folders[0]))
	}
	times, err := listTimes(filepath.Join(folder, name))
	if err != nil {
		return "", err
	}
	if len(times) == 0 {
		return "", ErrNone
	}
	return filepath.Join(folder, name, times[len(times)-1].Format(timeFormat)+databaseEnd), nil
}

func Restore(ctx context.Context, options RestoreOptions) (restored Restored, err error) {
	if _, err := os.Lstat(options.Target); !errors.Is(err, os.ErrNotExist) {
		return restored, errors.Join(ErrTargetUsed, err)
	}
	if err := os.MkdirAll(filepath.Dir(options.Target), 0o700); err != nil {
		return restored, fmt.Errorf("make the new folder: %w", err)
	}
	work, err := os.MkdirTemp(filepath.Dir(options.Target), ".restore-*")
	if err != nil {
		return restored, fmt.Errorf("make the new folder: %w", err)
	}
	defer func() { err = errors.Join(err, os.RemoveAll(work)) }()

	keys, err := unlockKeys(filepath.Join(filepath.Dir(options.Backup), keyName), options.Identities)
	if err != nil {
		return restored, err
	}
	if options.WantedSecret != nil && !bytes.Equal(options.WantedSecret, keys.Secret) {
		return restored, ErrOtherKey
	}
	restored.Secret = keys.Secret
	result := filepath.Join(work, "data")
	if err := os.Mkdir(result, 0o700); err != nil {
		return restored, fmt.Errorf("make the new folder: %w", err)
	}
	database := filepath.Join(result, "server.db")
	if err := unlockFile(options.Backup, database, options.Identities); err != nil {
		return restored, err
	}
	if err := store.CheckSnapshot(ctx, database, keys.Database); err != nil {
		return restored, err
	}
	if err := joinRemovals(ctx, options, keys.Removals, work, filepath.Join(result, "removals.db")); err != nil {
		return restored, err
	}
	if err := finish(ctx, options, keys, result, &restored); err != nil {
		return restored, err
	}
	if err := errors.Join(syncFolder(result), os.Rename(result, options.Target)); err != nil {
		return restored, fmt.Errorf("give the new folder its name: %w", err)
	}
	return restored, syncFolder(filepath.Dir(options.Target))
}

func unlockKeys(path string, identities []age.Identity) (config.Keys, error) {
	var content bytes.Buffer
	if err := unlock(path, &content, identities); err != nil {
		return config.Keys{}, err
	}
	return config.ParseKeys(content.Bytes())
}

func unlockFile(path, target string, identities []age.Identity) error {
	file, err := os.OpenFile(target, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600)
	if err != nil {
		return fmt.Errorf("make a file for the backup: %w", err)
	}
	return errors.Join(unlock(path, file, identities), file.Sync(), file.Close())
}

func unlock(path string, target io.Writer, identities []age.Identity) error {
	file, err := os.Open(path)
	if err != nil {
		return fmt.Errorf("open the backup: %w", err)
	}
	defer file.Close()
	content, err := age.Decrypt(file, identities...)
	if err != nil {
		return ErrNotOpen
	}
	if _, err := io.Copy(target, content); err != nil {
		var problem *os.PathError
		if errors.As(err, &problem) {
			return fmt.Errorf("read the backup: %w", err)
		}
		return ErrNotOpen
	}
	return nil
}

func joinRemovals(ctx context.Context, options RestoreOptions, key []byte, work, target string) error {
	sources := []string{}
	locked := filepath.Join(filepath.Dir(options.Backup), removalsName)
	if exists(locked) {
		path := filepath.Join(work, "backup-removals.db")
		if err := unlockFile(locked, path, options.Identities); err != nil {
			return err
		}
		if err := store.CheckSnapshot(ctx, path, key); err != nil {
			return err
		}
		sources = append(sources, path)
	}
	if options.ActiveFolder != "" && exists(filepath.Join(options.ActiveFolder, "removals.db")) {
		path := filepath.Join(work, "active-removals.db")
		if err := store.Snapshot(ctx, filepath.Join(options.ActiveFolder, "removals.db"), key, path); err != nil {
			return fmt.Errorf("read the active removals.db: %w", err)
		}
		sources = append(sources, path)
	}
	if len(sources) == 0 {
		return ErrRemovals
	}
	list, err := removals.Open(ctx, target, key)
	if err != nil {
		return err
	}
	for _, source := range sources {
		if err := addRemovals(ctx, list, source, key); err != nil {
			return errors.Join(err, list.Close())
		}
	}
	return list.Close()
}

func exists(path string) bool {
	_, err := os.Lstat(path)
	return !errors.Is(err, os.ErrNotExist)
}

func addRemovals(ctx context.Context, target *removals.List, path string, key []byte) (err error) {
	source, err := removals.Open(ctx, path, key)
	if err != nil {
		return err
	}
	defer func() { err = errors.Join(err, source.Close()) }()
	entries, err := source.All(ctx)
	if err != nil {
		return err
	}
	lists, err := source.PhoneLists(ctx)
	if err != nil {
		return err
	}
	if err := target.Add(ctx, entries...); err != nil {
		return err
	}
	return target.KeepPhoneLists(ctx, lists...)
}

func finish(ctx context.Context, options RestoreOptions, keys config.Keys, folder string, restored *Restored) (err error) {
	data, err := store.Open(ctx, filepath.Join(folder, "server.db"), keys.Database)
	if err != nil {
		return err
	}
	defer func() { err = errors.Join(err, data.Close()) }()
	removed, err := removals.Open(ctx, filepath.Join(folder, "removals.db"), keys.Removals)
	if err != nil {
		return err
	}
	defer func() { err = errors.Join(err, removed.Close()) }()
	accounts := account.New(account.Options{Store: data, Removals: removed, Now: options.Now})
	if err := accounts.FinishRemovals(ctx); err != nil {
		return err
	}
	if err := copies.New(copies.Options{Store: data, Accounts: accounts, Removals: removed, Now: options.Now}).FinishRemovals(ctx); err != nil {
		return err
	}
	return data.Write(ctx, func(q *db.Queries) error {
		now := options.Now().UnixMilli()
		if err := q.StartNewGeneration(ctx, &now); err != nil {
			return fmt.Errorf("write a new generation: %w", err)
		}
		if err := q.DeleteOldEmailLinks(ctx, math.MaxInt64); err != nil {
			return fmt.Errorf("delete the links of the backup: %w", err)
		}
		if err := q.DeleteOldPermissions(ctx, math.MaxInt64); err != nil {
			return fmt.Errorf("delete the permissions of the backup: %w", err)
		}
		counts, err := q.CountRestored(ctx)
		if err != nil {
			return fmt.Errorf("count the restored rows: %w", err)
		}
		restored.Accounts, restored.Copies, restored.Changes = counts.Accounts, counts.Copies, counts.Changes
		return nil
	})
}
