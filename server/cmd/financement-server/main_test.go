package main

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/config"
	"financement/server/internal/mail"
	"financement/server/internal/removals"
	"financement/server/internal/store"
)

type testServer struct {
	folder   string
	config   string
	settings config.Settings
}

func newTestServer(t *testing.T, key string) testServer {
	t.Helper()
	folder := t.TempDir()
	settings := config.Settings{
		Listen:     "127.0.0.1:0",
		BaseURL:    "http://127.0.0.1:8787",
		DataFolder: filepath.Join(folder, "data"),
		KeyFile:    filepath.Join(folder, "server.key"),
		Mail:       config.Mail{Kind: "folder", Folder: filepath.Join(folder, "mail")},
	}
	content, err := json.Marshal(settings)
	if err != nil {
		t.Fatal(err)
	}
	server := testServer{folder: folder, config: filepath.Join(folder, "config.json"), settings: settings}
	if err := os.WriteFile(server.config, content, 0o600); err != nil {
		t.Fatal(err)
	}
	server.writeKey(t, key)
	return server
}

func (s testServer) writeKey(t *testing.T, key string) {
	t.Helper()
	if err := os.WriteFile(s.settings.KeyFile, []byte(key), 0o600); err != nil {
		t.Fatal(err)
	}
}

func (s testServer) startAndStop(t *testing.T) (string, error) {
	t.Helper()
	ctx, stop := context.WithCancel(context.Background())
	defer stop()
	log := &stopAfterStart{stop: stop}
	err := run(ctx, []string{"serve", "-config", s.config}, log)
	return log.text.String(), err
}

type stopAfterStart struct {
	text bytes.Buffer
	stop context.CancelFunc
}

func (s *stopAfterStart) Write(line []byte) (int, error) {
	if bytes.Contains(line, []byte(`"started"`)) {
		s.stop()
	}
	return s.text.Write(line)
}

func TestWrongKeyStopsTheStart(t *testing.T) {
	right, wrong := strings.Repeat("1f", 32), strings.Repeat("2e", 32)
	server := newTestServer(t, right)
	first, err := server.startAndStop(t)
	if err != nil {
		t.Fatal(err)
	}
	server.writeKey(t, wrong)
	second, err := server.startAndStop(t)
	if !errors.Is(err, store.ErrWrongKey) {
		t.Fatalf("got %v", err)
	}
	if strings.Contains(second, "started") {
		t.Fatal("the server started with a wrong key")
	}
	keys, keyErr := config.ReadKeys(server.settings.KeyFile)
	if keyErr != nil {
		t.Fatal(keyErr)
	}
	text := strings.ToLower(first + second + err.Error())
	for _, secret := range []string{right, wrong, hex.EncodeToString(keys.Database), hex.EncodeToString(keys.Removals), hex.EncodeToString(keys.Limits)} {
		if strings.Contains(text, secret) {
			t.Fatal("the log has a key")
		}
	}
}

func TestSecondStart(t *testing.T) {
	server := newTestServer(t, strings.Repeat("1f", 32))
	for range 2 {
		if log, err := server.startAndStop(t); err != nil || !strings.Contains(log, `"stopped"`) {
			t.Fatalf("got %v and %s", err, log)
		}
	}
}

func TestUnknownCommand(t *testing.T) {
	for _, arguments := range [][]string{nil, {"other"}, {"serve"}, {"serve", "-config", "/does/not/exist"}} {
		if err := run(context.Background(), arguments, &bytes.Buffer{}); err == nil {
			t.Errorf("%v has no error", arguments)
		}
	}
}

func (s testServer) withData(t *testing.T, work func(*account.Service, *store.Store, *removals.List)) {
	t.Helper()
	ctx := context.Background()
	keys, err := config.ReadKeys(s.settings.KeyFile)
	if err != nil {
		t.Fatal(err)
	}
	data, err := store.Open(ctx, filepath.Join(s.settings.DataFolder, "server.db"), keys.Database)
	if err != nil {
		t.Fatal(err)
	}
	removed, err := removals.Open(ctx, filepath.Join(s.settings.DataFolder, "removals.db"), keys.Removals)
	if err != nil {
		t.Fatal(err)
	}
	letters, err := mail.OpenFolder(s.settings.Mail.Folder)
	if err != nil {
		t.Fatal(err)
	}
	work(account.New(account.Options{
		Store: data, Removals: removed, LimitKey: keys.Limits, Mail: letters, BaseURL: s.settings.BaseURL, Now: time.Now,
		Failed: func(err error) { t.Error(err) },
	}), data, removed)
	if err := errors.Join(data.Close(), removed.Close()); err != nil {
		t.Fatal(err)
	}
}

func TestStartCompletesAnOpenDeletion(t *testing.T) {
	ctx := context.Background()
	server := newTestServer(t, strings.Repeat("1f", 32))
	count := func(want int) {
		t.Helper()
		server.withData(t, func(_ *account.Service, data *store.Store, _ *removals.List) {
			accounts, err := data.ListAccounts(ctx)
			if err != nil || len(accounts) != want {
				t.Fatalf("got %d accounts and %v, want %d", len(accounts), err, want)
			}
		})
	}
	server.withData(t, func(service *account.Service, _ *store.Store, removed *removals.List) {
		made, err := service.Create(ctx, "127.0.0.1", "sari@example.com", "gajah minum teh di atap")
		if err != nil {
			t.Fatal(err)
		}
		if _, err := service.Create(ctx, "127.0.0.1", "budi@example.com", "kucing membaca koran pagi"); err != nil {
			t.Fatal(err)
		}
		hash := sha256.Sum256(made.Account.ID)
		if err := removed.Add(ctx, removals.Entry{Kind: removals.Account, Hash: hash[:], At: time.Now()}); err != nil {
			t.Fatal(err)
		}
	})
	count(2)
	if _, err := server.startAndStop(t); err != nil {
		t.Fatal(err)
	}
	count(1)
}
