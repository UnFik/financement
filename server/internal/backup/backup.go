package backup

import (
	"context"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"time"

	"filippo.io/age"

	"financement/server/internal/config"
	"financement/server/internal/filelock"
	"financement/server/internal/store"
)

const (
	period       = time.Hour
	hourlyKept   = 48 * time.Hour
	dailyKept    = 30*24*time.Hour - 2*time.Hour
	timeFormat   = "20060102T150405Z"
	databaseEnd  = ".db.age"
	removalsName = "removals.db.age"
	keyName      = "server.key.age"
	partialEnd   = ".partial"
)

var ErrRunning = errors.New("another backup runs now")

type Options struct {
	DataFolder string
	Folder     string
	Recipients []age.Recipient
	Keys       config.Keys
	Now        func() time.Time
	Failed     func(error)
}

type Service struct {
	Options
	folder string
}

func New(options Options) *Service {
	return &Service{Options: options, folder: filepath.Join(options.Folder, options.Keys.Name)}
}

func (s *Service) Make(ctx context.Context) (path string, err error) {
	if err := os.MkdirAll(s.folder, 0o700); err != nil {
		return "", fmt.Errorf("make the backup folder: %w", err)
	}
	release, err := filelock.Hold(filepath.Join(s.folder, "backup.lock"))
	if errors.Is(err, filelock.ErrHeld) {
		return "", ErrRunning
	}
	if err != nil {
		return "", err
	}
	defer func() { err = errors.Join(err, release()) }()
	if err := s.deletePartial(); err != nil {
		return "", err
	}
	defer func() { err = errors.Join(err, s.deletePartial()) }()

	if err := s.lock(keyName, strings.NewReader(hex.EncodeToString(s.Keys.Secret)+"\n")); err != nil {
		return "", err
	}
	name := s.Now().UTC().Format(timeFormat) + databaseEnd
	if err := s.lockDatabase(ctx, "server.db", s.Keys.Database, name); err != nil {
		return "", err
	}
	if err := s.lockDatabase(ctx, "removals.db", s.Keys.Removals, removalsName); err != nil {
		return "", err
	}
	return filepath.Join(s.folder, name), s.DeleteOld()
}

func (s *Service) lockDatabase(ctx context.Context, source string, key []byte, name string) (err error) {
	snapshot := filepath.Join(s.folder, source+partialEnd)
	if err := store.Snapshot(ctx, filepath.Join(s.DataFolder, source), key, snapshot); err != nil {
		return err
	}
	file, err := os.Open(snapshot)
	if err != nil {
		return fmt.Errorf("open the snapshot: %w", err)
	}
	defer func() { err = errors.Join(err, file.Close(), os.Remove(snapshot)) }()
	return s.lock(name, file)
}

func (s *Service) lock(name string, content io.Reader) error {
	final := filepath.Join(s.folder, name)
	file, err := os.OpenFile(final+partialEnd, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600)
	if err != nil {
		return fmt.Errorf("make a backup file: %w", err)
	}
	if err := errors.Join(encrypt(file, content, s.Recipients), file.Sync(), file.Close()); err != nil {
		return fmt.Errorf("write a backup file: %w", err)
	}
	if err := os.Rename(final+partialEnd, final); err != nil {
		return fmt.Errorf("give a backup file its name: %w", err)
	}
	return syncFolder(s.folder)
}

func encrypt(target io.Writer, content io.Reader, recipients []age.Recipient) error {
	writer, err := age.Encrypt(target, recipients...)
	if err != nil {
		return err
	}
	if _, err := io.Copy(writer, content); err != nil {
		return err
	}
	return writer.Close()
}

func syncFolder(path string) error {
	folder, err := os.Open(path)
	if err != nil {
		return fmt.Errorf("open a folder: %w", err)
	}
	if err := errors.Join(folder.Sync(), folder.Close()); err != nil {
		return fmt.Errorf("write a folder: %w", err)
	}
	return nil
}

func (s *Service) deletePartial() error {
	paths, err := filepath.Glob(filepath.Join(s.folder, "*"+partialEnd+"*"))
	if err != nil {
		return err
	}
	for _, path := range paths {
		if err := os.Remove(path); err != nil {
			return fmt.Errorf("delete a part of a backup: %w", err)
		}
	}
	return nil
}

func (s *Service) DeleteOld() error {
	times, err := listTimes(s.folder)
	if err != nil {
		return err
	}
	for _, old := range oldTimes(times, s.Now()) {
		if err := os.Remove(filepath.Join(s.folder, old.Format(timeFormat)+databaseEnd)); err != nil {
			return fmt.Errorf("delete an old backup: %w", err)
		}
	}
	return nil
}

func oldTimes(times []time.Time, now time.Time) []time.Time {
	var old []time.Time
	var lastDay string
	for _, made := range times {
		day, age := made.Format(time.DateOnly), now.Sub(made)
		if age >= dailyKept || age >= hourlyKept && day == lastDay {
			old = append(old, made)
			continue
		}
		lastDay = day
	}
	return old
}

func listTimes(folder string) ([]time.Time, error) {
	files, err := os.ReadDir(folder)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return nil, fmt.Errorf("read the backup folder: %w", err)
	}
	var times []time.Time
	for _, file := range files {
		text, isBackup := strings.CutSuffix(file.Name(), databaseEnd)
		if !isBackup {
			continue
		}
		made, err := time.Parse(timeFormat, text)
		if err == nil {
			times = append(times, made)
		}
	}
	slices.SortFunc(times, time.Time.Compare)
	return times, nil
}

func (s *Service) Work(ctx context.Context) {
	s.report(s.DeleteOld())
	wait := s.firstWait()
	for {
		timer := time.NewTimer(wait)
		select {
		case <-ctx.Done():
			timer.Stop()
			return
		case <-timer.C:
		}
		if _, err := s.Make(context.WithoutCancel(ctx)); err != nil {
			s.report(err)
			s.report(s.DeleteOld())
		}
		wait = period
	}
}

func (s *Service) firstWait() time.Duration {
	times, err := listTimes(s.folder)
	if err != nil || len(times) == 0 {
		return 0
	}
	return min(max(times[len(times)-1].Add(period).Sub(s.Now()), 0), period)
}

func (s *Service) report(err error) {
	if err != nil {
		s.Failed(err)
	}
}
