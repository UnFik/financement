package main

import (
	"bytes"
	"context"
	"encoding/hex"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"time"

	"filippo.io/age"

	"financement/server/internal/backup"
	"financement/server/internal/config"
	"financement/server/internal/filelock"
)

const lockName = "server.lock"

var (
	errUse       = errors.New("use: financement-server serve|backup|restore|restore-check -config <file>")
	errNoBackup  = errors.New("the settings have no backup folder")
	errRunning   = errors.New("stop the server before the restore")
	errIdentity  = errors.New("-identity must be the file with the private key of the backups")
	errTarget    = errors.New("-to must be the absolute path of a new folder")
	errPublicKey = errors.New("backup.public_key_file must have only post-quantum public keys of age")
)

type restoreFlags struct {
	identity string
	backup   string
	target   string
}

func (r *restoreFlags) add(flags *flag.FlagSet) {
	flags.StringVar(&r.identity, "identity", "", "the file with the private key of the backups")
	flags.StringVar(&r.backup, "backup", "", "the backup file. Without it, the newest one")
}

func openBackups(settings config.Settings, keys config.Keys, report func(error)) (*backup.Service, error) {
	if settings.Backup == nil {
		return nil, errNoBackup
	}
	content, err := os.ReadFile(settings.Backup.PublicKeyFile)
	if err != nil {
		return nil, fmt.Errorf("read the public key of the backups: %w", err)
	}
	recipients, err := age.ParsePostQuantumRecipients(bytes.NewReader(content))
	if err != nil || len(recipients) == 0 {
		return nil, errPublicKey
	}
	return backup.New(backup.Options{
		DataFolder: settings.DataFolder, Folder: settings.Backup.Folder, Recipients: recipients, Keys: keys, Now: time.Now, Failed: report,
	}), nil
}

func makeBackup(ctx context.Context, settings config.Settings, output io.Writer) error {
	keys, err := config.ReadKeys(settings.KeyFile)
	if err != nil {
		return err
	}
	if _, err := os.Stat(filepath.Join(settings.DataFolder, "server.db")); err != nil {
		return fmt.Errorf("find the database: %w", err)
	}
	backups, err := openBackups(settings, keys, func(error) {})
	if err != nil {
		return err
	}
	path, err := backups.Make(ctx)
	if err != nil {
		return err
	}
	_, err = fmt.Fprintln(output, "The backup is complete:", path)
	return err
}

func restoreOptions(settings config.Settings, flags restoreFlags, keys config.Keys) (backup.RestoreOptions, error) {
	options := backup.RestoreOptions{Backup: flags.backup, Now: time.Now}
	content, err := os.ReadFile(flags.identity)
	if err != nil {
		return options, errors.Join(errIdentity, err)
	}
	options.Identities, err = age.ParseIdentities(bytes.NewReader(content))
	if err != nil {
		return options, errIdentity
	}
	if options.Backup != "" {
		return options, nil
	}
	if settings.Backup == nil {
		return options, errNoBackup
	}
	options.Backup, err = backup.Newest(settings.Backup.Folder, keys.Name)
	return options, err
}

func readOptionalKeys(path string) (config.Keys, error) {
	keys, err := config.ReadKeys(path)
	if errors.Is(err, os.ErrNotExist) {
		return config.Keys{}, nil
	}
	return keys, err
}

func restore(ctx context.Context, settings config.Settings, flags restoreFlags, output io.Writer) (err error) {
	if !filepath.IsAbs(flags.target) {
		return errTarget
	}
	if err := config.OutsideRepository("-to", flags.target); err != nil {
		return err
	}
	keys, err := readOptionalKeys(settings.KeyFile)
	if err != nil {
		return err
	}
	options, err := restoreOptions(settings, flags, keys)
	if err != nil {
		return err
	}
	options.Target, options.ActiveFolder = flags.target, settings.DataFolder
	if _, err := os.Stat(settings.DataFolder); err == nil {
		release, err := filelock.Hold(filepath.Join(settings.DataFolder, lockName))
		if errors.Is(err, filelock.ErrHeld) {
			return errRunning
		}
		if err != nil {
			return err
		}
		defer func() { err = errors.Join(err, release()) }()
	}
	options.WantedSecret = keys.Secret
	restored, err := backup.Restore(ctx, options)
	if err != nil {
		return err
	}
	if keys.Secret == nil {
		if err := writeKey(settings.KeyFile, restored.Secret); err != nil {
			return err
		}
	}
	return tell(output, options.Backup, restored, "Set data_folder to "+options.Target+" and start the server.")
}

func checkRestore(ctx context.Context, settings config.Settings, flags restoreFlags, output io.Writer) (err error) {
	keys, err := readOptionalKeys(settings.KeyFile)
	if err != nil {
		return err
	}
	options, err := restoreOptions(settings, flags, keys)
	if err != nil {
		return err
	}
	folder, err := os.MkdirTemp("", "financement-restore-check-*")
	if err != nil {
		return fmt.Errorf("make a folder for the check: %w", err)
	}
	defer func() { err = errors.Join(err, os.RemoveAll(folder)) }()
	options.Target, options.WantedSecret = filepath.Join(folder, "data"), keys.Secret
	restored, err := backup.Restore(ctx, options)
	if err != nil {
		return err
	}
	return tell(output, options.Backup, restored, "The backup is correct. The check changed nothing.")
}

func tell(output io.Writer, path string, restored backup.Restored, last string) error {
	_, err := fmt.Fprintf(output, "Backup: %s\nAccounts: %d\nCopies: %d\nChanges: %d\n%s\n", path, restored.Accounts, restored.Copies, restored.Changes, last)
	return err
}

func writeKey(path string, secret []byte) error {
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return fmt.Errorf("make the key folder: %w", err)
	}
	file, err := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600)
	if err != nil {
		return fmt.Errorf("make the key file: %w", err)
	}
	_, err = file.WriteString(hex.EncodeToString(secret) + "\n")
	if err := errors.Join(err, file.Sync(), file.Close()); err != nil {
		return fmt.Errorf("write the key file: %w", err)
	}
	return nil
}
