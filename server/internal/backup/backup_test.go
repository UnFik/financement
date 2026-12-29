package backup

import (
	"bytes"
	"context"
	"errors"
	"os"
	"path/filepath"
	"slices"
	"testing"
	"time"

	"filippo.io/age"

	"financement/server/internal/config"
	"financement/server/internal/filelock"
	"financement/server/internal/removals"
	"financement/server/internal/store"
	"financement/server/internal/store/db"
)

type setting struct {
	*Service
	identity *age.HybridIdentity
	now      time.Time
}

func newSetting(t *testing.T) *setting {
	t.Helper()
	keys, err := config.ParseKeys(bytes.Repeat([]byte("2e"), 32))
	if err != nil {
		t.Fatal(err)
	}
	identity, err := age.GenerateHybridIdentity()
	if err != nil {
		t.Fatal(err)
	}
	s := &setting{identity: identity, now: time.Date(2026, 12, 29, 8, 0, 0, 0, time.UTC)}
	s.Service = New(Options{
		DataFolder: filepath.Join(t.TempDir(), "data"), Folder: filepath.Join(t.TempDir(), "backup"),
		Recipients: []age.Recipient{identity.Recipient()}, Keys: keys, Now: func() time.Time { return s.now },
		Failed: func(err error) { t.Error(err) },
	})
	ctx := context.Background()
	data, err := store.Open(ctx, filepath.Join(s.DataFolder, "server.db"), keys.Database)
	if err != nil {
		t.Fatal(err)
	}
	err = data.Write(ctx, func(q *db.Queries) error {
		_, err := q.AddAccount(ctx, db.AddAccountParams{ID: bytes.Repeat([]byte{1}, 16), Email: "sari@example.com", EmailKey: "sari@example.com", PasswordHash: "x"})
		return err
	})
	if err := errors.Join(err, data.Close()); err != nil {
		t.Fatal(err)
	}
	removed, err := removals.Open(ctx, filepath.Join(s.DataFolder, "removals.db"), keys.Removals)
	if err != nil {
		t.Fatal(err)
	}
	if err := removed.Close(); err != nil {
		t.Fatal(err)
	}
	return s
}

func (s *setting) make(t *testing.T) string {
	t.Helper()
	path, err := s.Make(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	return path
}

func (s *setting) options(t *testing.T, path string) RestoreOptions {
	t.Helper()
	return RestoreOptions{
		Backup: path, Identities: []age.Identity{s.identity}, ActiveFolder: s.DataFolder, WantedSecret: s.Keys.Secret,
		Target: filepath.Join(t.TempDir(), "restored"), Now: s.Now,
	}
}

func names(t *testing.T, folder string) []string {
	t.Helper()
	files, err := os.ReadDir(folder)
	if err != nil {
		t.Fatal(err)
	}
	var found []string
	for _, file := range files {
		found = append(found, file.Name())
	}
	return found
}

func TestBackupFiles(t *testing.T) {
	s := newSetting(t)
	if err := os.MkdirAll(s.folder, 0o700); err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"server.db.partial", "server.db.partial-journal", "20261229T070000Z.db.age.partial"} {
		if err := os.WriteFile(filepath.Join(s.folder, name), []byte("old"), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	path := s.make(t)
	if got := names(t, s.folder); !slices.Equal(got, []string{"20261229T080000Z.db.age", "backup.lock", "removals.db.age", "server.key.age"}) {
		t.Fatalf("got %v", got)
	}
	for _, name := range []string{path, filepath.Join(s.folder, removalsName), filepath.Join(s.folder, keyName)} {
		content, err := os.ReadFile(name)
		if err != nil {
			t.Fatal(err)
		}
		if !bytes.HasPrefix(content, []byte("age-encryption.org/v1\n-> mlkem768x25519 ")) || bytes.Contains(content, []byte("sari@example.com")) || bytes.Contains(content, bytes.Repeat([]byte("2e"), 32)) {
			t.Fatalf("%s is not locked", name)
		}
		if info, err := os.Stat(name); err != nil || info.Mode().Perm() != 0o600 {
			t.Fatalf("got %v and %v", info.Mode(), err)
		}
	}
	restored, err := Restore(context.Background(), s.options(t, path))
	if err != nil || restored.Accounts != 1 || !bytes.Equal(restored.Secret, s.Keys.Secret) {
		t.Fatalf("got %+v and %v", restored, err)
	}
}

func TestRestoreRefusesADamagedBackup(t *testing.T) {
	s := newSetting(t)
	path := s.make(t)
	good, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	for name, content := range map[string][]byte{
		"a changed first byte":  append([]byte{good[0] ^ 1}, good[1:]...),
		"a changed middle":      slices.Concat(good[:len(good)/2], []byte{good[len(good)/2] ^ 1}, good[len(good)/2+1:]),
		"a changed last byte":   append(slices.Clone(good[:len(good)-1]), good[len(good)-1]^1),
		"a missing last byte":   good[:len(good)-1],
		"a missing second half": good[:len(good)/2],
		"a missing last part":   good[:len(good)-len(good)%(64*1024+16)],
		"one more byte":         append(slices.Clone(good), 0),
		"no content":            nil,
	} {
		if err := os.WriteFile(path, content, 0o600); err != nil {
			t.Fatal(err)
		}
		options := s.options(t, path)
		if _, err := Restore(context.Background(), options); !errors.Is(err, ErrNotOpen) {
			t.Errorf("%s: got %v", name, err)
		}
		if left := names(t, filepath.Dir(options.Target)); len(left) != 0 {
			t.Errorf("%s: %v stays", name, left)
		}
	}
}

func TestRestoreRefusals(t *testing.T) {
	s := newSetting(t)
	path := s.make(t)
	other, err := age.GenerateHybridIdentity()
	if err != nil {
		t.Fatal(err)
	}
	for name, item := range map[string]struct {
		change func(*RestoreOptions)
		want   error
	}{
		"another private key": {func(o *RestoreOptions) { o.Identities = []age.Identity{other} }, ErrNotOpen},
		"another server key":  {func(o *RestoreOptions) { o.WantedSecret = bytes.Repeat([]byte{1}, 32) }, ErrOtherKey},
		"an old folder":       {func(o *RestoreOptions) { o.Target = s.DataFolder }, ErrTargetUsed},
		"no backup":           {func(o *RestoreOptions) { o.Backup += "x" }, os.ErrNotExist},
	} {
		options := s.options(t, path)
		item.change(&options)
		if _, err := Restore(context.Background(), options); !errors.Is(err, item.want) {
			t.Errorf("%s: got %v", name, err)
		}
	}
	before := names(t, s.DataFolder)
	if err := os.Remove(filepath.Join(s.folder, removalsName)); err != nil {
		t.Fatal(err)
	}
	if _, err := Restore(context.Background(), s.options(t, path)); err != nil {
		t.Fatal(err)
	}
	withoutBoth := s.options(t, path)
	withoutBoth.ActiveFolder = filepath.Join(t.TempDir(), "lost")
	if _, err := Restore(context.Background(), withoutBoth); !errors.Is(err, ErrRemovals) {
		t.Fatalf("got %v", err)
	}
	if after := names(t, s.DataFolder); !slices.Equal(after, before) {
		t.Fatalf("the active folder has %v, want %v", after, before)
	}
}

func TestRestoreTakesTheRemovalsOfBothFiles(t *testing.T) {
	ctx := context.Background()
	s := newSetting(t)
	path := s.make(t)
	removed, err := removals.Open(ctx, filepath.Join(s.DataFolder, "removals.db"), s.Keys.Removals)
	if err != nil {
		t.Fatal(err)
	}
	defer removed.Close()
	first, second := bytes.Repeat([]byte{1}, 32), bytes.Repeat([]byte{2}, 32)
	if err := removed.Add(ctx, removals.Entry{Kind: removals.Copy, Hash: first, At: s.now}); err != nil {
		t.Fatal(err)
	}
	s.now = s.now.Add(time.Minute)
	s.make(t)
	if err := removed.DeleteOld(ctx, s.now); err != nil {
		t.Fatal(err)
	}
	if err := removed.Add(ctx, removals.Entry{Kind: removals.Copy, Hash: second, At: s.now}); err != nil {
		t.Fatal(err)
	}
	options := s.options(t, path)
	if _, err := Restore(ctx, options); err != nil {
		t.Fatal(err)
	}
	result, err := removals.Open(ctx, filepath.Join(options.Target, "removals.db"), s.Keys.Removals)
	if err != nil {
		t.Fatal(err)
	}
	defer result.Close()
	if entries, err := result.All(ctx); err != nil || len(entries) != 2 {
		t.Fatalf("got %+v and %v", entries, err)
	}
}

func TestOldBackups(t *testing.T) {
	now := time.Date(2026, 12, 29, 8, 0, 0, 0, time.UTC)
	kept := map[time.Time]bool{}
	first := now.Add(-40 * 24 * time.Hour)
	for hour := first; !hour.After(now); hour = hour.Add(period) {
		var times []time.Time
		kept[hour] = true
		for one := range kept {
			times = append(times, one)
		}
		slices.SortFunc(times, time.Time.Compare)
		for _, old := range oldTimes(times, hour) {
			delete(kept, old)
		}
	}
	hourly, days := 0, map[string]int{}
	for one := range kept {
		if now.Sub(one) >= 30*24*time.Hour {
			t.Errorf("%s is too old", one)
		}
		if now.Sub(one) < hourlyKept {
			hourly++
			continue
		}
		days[one.Format(time.DateOnly)]++
	}
	if hourly != 48 {
		t.Errorf("there are %d hourly backups", hourly)
	}
	if len(days) < 27 {
		t.Errorf("there are %d days", len(days))
	}
	for day, count := range days {
		if count != 1 {
			t.Errorf("%s has %d backups", day, count)
		}
	}
	if late := now.Add(31 * 24 * time.Hour); len(oldTimes([]time.Time{now}, late)) != 1 {
		t.Error("the only backup stays too long")
	}
}

func TestTwoBackupsAtTheSameTime(t *testing.T) {
	s := newSetting(t)
	s.make(t)
	release, err := filelock.Hold(filepath.Join(s.folder, "backup.lock"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Make(context.Background()); !errors.Is(err, ErrRunning) {
		t.Fatalf("got %v", err)
	}
	if err := release(); err != nil {
		t.Fatal(err)
	}
	s.make(t)
}

func TestNewestBackup(t *testing.T) {
	s := newSetting(t)
	if _, err := Newest(s.Folder, s.Keys.Name); !errors.Is(err, ErrNone) {
		t.Fatalf("got %v", err)
	}
	s.make(t)
	s.now = s.now.Add(time.Hour)
	newest := s.make(t)
	for _, name := range []string{"", s.Keys.Name} {
		if got, err := Newest(s.Folder, name); err != nil || got != newest {
			t.Fatalf("got %s and %v", got, err)
		}
	}
	other := filepath.Join(s.Folder, "0011223344556677")
	if err := errors.Join(os.Mkdir(other, 0o700), os.WriteFile(filepath.Join(other, keyName), nil, 0o600)); err != nil {
		t.Fatal(err)
	}
	if _, err := Newest(s.Folder, ""); !errors.Is(err, ErrMany) {
		t.Fatalf("got %v", err)
	}
}

func TestWorkMakesABackupWhenTheNewestIsOld(t *testing.T) {
	s := newSetting(t)
	if wait := s.firstWait(); wait != 0 {
		t.Fatalf("got %s", wait)
	}
	s.make(t)
	s.now = s.now.Add(20 * time.Minute)
	if wait := s.firstWait(); wait != 40*time.Minute {
		t.Fatalf("got %s", wait)
	}
	s.now = s.now.Add(2 * time.Hour)
	if wait := s.firstWait(); wait != 0 {
		t.Fatalf("got %s", wait)
	}
}
