package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

	"filippo.io/age"

	"financement/server/internal/account"
	"financement/server/internal/backup"
	"financement/server/internal/config"
	"financement/server/internal/filelock"
	"financement/server/internal/removals"
	"financement/server/internal/store"
)

func newBackupServer(t *testing.T) (testServer, string) {
	t.Helper()
	server := newTestServer(t, strings.Repeat("1f", 32))
	identity, err := age.GenerateHybridIdentity()
	if err != nil {
		t.Fatal(err)
	}
	private, public := filepath.Join(server.folder, "backup.private"), filepath.Join(server.folder, "backup.public")
	server.settings.Backup = &config.Backup{Folder: filepath.Join(server.folder, "backup"), PublicKeyFile: public}
	if err := errors.Join(
		os.WriteFile(private, []byte(identity.String()+"\n"), 0o600),
		os.WriteFile(public, []byte("# public key\n"+identity.Recipient().String()+"\n"), 0o600),
	); err != nil {
		t.Fatal(err)
	}
	server.writeSettings(t)
	return server, private
}

func (s testServer) writeSettings(t *testing.T) {
	t.Helper()
	content, err := json.Marshal(s.settings)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(s.config, content, 0o600); err != nil {
		t.Fatal(err)
	}
}

func (s testServer) command(arguments ...string) (string, error) {
	var output bytes.Buffer
	err := run(context.Background(), append([]string{arguments[0], "-config", s.config}, arguments[1:]...), &output)
	return output.String(), err
}

func (s testServer) addAccount(t *testing.T, email string) {
	t.Helper()
	s.withData(t, func(service *account.Service, _ *store.Store, _ *removals.List) {
		if _, err := service.Create(context.Background(), "127.0.0.1", email, "gajah minum teh di atap"); err != nil {
			t.Fatal(err)
		}
	})
}

type startSignal struct {
	mutex   sync.Mutex
	text    bytes.Buffer
	once    sync.Once
	started chan struct{}
}

func (s *startSignal) Write(line []byte) (int, error) {
	s.mutex.Lock()
	defer s.mutex.Unlock()
	if bytes.Contains(line, []byte(`"started"`)) {
		s.once.Do(func() { close(s.started) })
	}
	return s.text.Write(line)
}

func (s testServer) start(t *testing.T) func() string {
	t.Helper()
	ctx, cancel := context.WithCancel(context.Background())
	log, done := &startSignal{started: make(chan struct{})}, make(chan error, 1)
	go func() { done <- run(ctx, []string{"serve", "-config", s.config}, log) }()
	select {
	case <-log.started:
	case err := <-done:
		cancel()
		t.Fatalf("the server did not start: %v", err)
	}
	stop := sync.OnceValue(func() string {
		cancel()
		if err := <-done; err != nil {
			t.Error(err)
		}
		return log.text.String()
	})
	t.Cleanup(func() { stop() })
	return stop
}

func TestBackupAndRestoreCommands(t *testing.T) {
	server, private := newBackupServer(t)
	server.addAccount(t, "sari@example.com")
	stop := server.start(t)
	var made string
	for deadline := time.Now().Add(20 * time.Second); made == "" && time.Now().Before(deadline); time.Sleep(20 * time.Millisecond) {
		keys, err := config.ReadKeys(server.settings.KeyFile)
		if err != nil {
			t.Fatal(err)
		}
		made, _ = backup.Newest(server.settings.Backup.Folder, keys.Name)
	}
	if made == "" {
		t.Fatal("the running server made no backup")
	}
	for {
		output, err := server.command("backup")
		if errors.Is(err, backup.ErrRunning) {
			continue
		}
		if err != nil || !strings.Contains(output, "The backup is complete") {
			t.Fatalf("got %s and %v", output, err)
		}
		break
	}
	target := filepath.Join(server.folder, "restored")
	if _, err := server.command("restore", "-identity", private, "-to", target); !errors.Is(err, errRunning) {
		t.Fatalf("got %v", err)
	}
	if _, err := server.command("serve"); !errors.Is(err, filelock.ErrHeld) {
		t.Fatalf("got %v", err)
	}
	if output, err := server.command("restore-check", "-identity", private); err != nil || !strings.Contains(output, "Accounts: 1\n") {
		t.Fatalf("got %s and %v", output, err)
	}
	if log := stop(); strings.Contains(log, `"failure"`) || strings.Contains(log, "no backup folder") {
		t.Fatalf("got %s", log)
	}

	secret, err := os.ReadFile(server.settings.KeyFile)
	if err != nil {
		t.Fatal(err)
	}
	if err := errors.Join(os.Remove(server.settings.KeyFile), os.RemoveAll(server.settings.DataFolder)); err != nil {
		t.Fatal(err)
	}
	output, err := server.command("restore", "-identity", private, "-to", target)
	if err != nil || !strings.Contains(output, "Accounts: 1\n") || strings.Contains(output, string(secret)) {
		t.Fatalf("got %s and %v", output, err)
	}
	if written, err := config.ReadKeys(server.settings.KeyFile); err != nil || len(written.Secret) != 32 {
		t.Fatalf("got %v", err)
	}
	if _, err := server.command("restore", "-identity", private, "-to", target); !errors.Is(err, backup.ErrTargetUsed) {
		t.Fatalf("got %v", err)
	}
	server.settings.DataFolder = target
	server.writeSettings(t)
	if _, err := server.startAndStop(t); err != nil {
		t.Fatal(err)
	}
	server.withData(t, func(_ *account.Service, data *store.Store, _ *removals.List) {
		if accounts, err := data.ListAccounts(context.Background()); err != nil || len(accounts) != 1 {
			t.Fatalf("got %d accounts and %v", len(accounts), err)
		}
	})
}

func TestBackupRefusals(t *testing.T) {
	server, private := newBackupServer(t)
	if _, err := server.command("backup"); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("got %v", err)
	}
	if _, err := server.command("restore", "-identity", private, "-to", filepath.Join(server.folder, "new")); !errors.Is(err, backup.ErrNone) {
		t.Fatalf("got %v", err)
	}
	server.addAccount(t, "sari@example.com")
	if _, err := server.command("backup"); err != nil {
		t.Fatal(err)
	}
	target := filepath.Join(server.folder, "new")
	for name, item := range map[string]struct {
		arguments []string
		want      error
	}{
		"a relative folder":  {[]string{"restore", "-identity", private, "-to", "new"}, errTarget},
		"no folder":          {[]string{"restore", "-identity", private}, errTarget},
		"no private key":     {[]string{"restore", "-to", target}, errIdentity},
		"the public key":     {[]string{"restore", "-identity", server.settings.Backup.PublicKeyFile, "-to", target}, errIdentity},
		"the active folder":  {[]string{"restore", "-identity", private, "-to", server.settings.DataFolder}, backup.ErrTargetUsed},
		"one more argument":  {[]string{"backup", "now"}, errUse},
		"a check with a key": {[]string{"restore-check", "-identity", server.settings.KeyFile}, errIdentity},
	} {
		if _, err := server.command(item.arguments...); !errors.Is(err, item.want) {
			t.Errorf("%s: got %v", name, err)
		}
	}
	server.writeKey(t, strings.Repeat("2e", 32))
	if _, err := server.command("restore", "-identity", private, "-to", target); !errors.Is(err, backup.ErrNone) {
		t.Errorf("got %v", err)
	}
	made, err := filepath.Glob(filepath.Join(server.settings.Backup.Folder, "*", "*.db.age"))
	if err != nil || len(made) != 2 {
		t.Fatalf("got %v and %v", made, err)
	}
	if _, err := server.command("restore", "-identity", private, "-backup", made[0], "-to", target); !errors.Is(err, backup.ErrOtherKey) {
		t.Errorf("got %v", err)
	}
	if _, err := os.Lstat(target); !errors.Is(err, os.ErrNotExist) {
		t.Errorf("a refused restore made the folder: %v", err)
	}
}

func TestBackupKeyMustBePostQuantum(t *testing.T) {
	server, _ := newBackupServer(t)
	old, err := age.GenerateX25519Identity()
	if err != nil {
		t.Fatal(err)
	}
	server.addAccount(t, "sari@example.com")
	for _, content := range []string{old.Recipient().String(), "", "words"} {
		if err := os.WriteFile(server.settings.Backup.PublicKeyFile, []byte(content), 0o600); err != nil {
			t.Fatal(err)
		}
		if _, err := server.command("backup"); !errors.Is(err, errPublicKey) {
			t.Errorf("got %v", err)
		}
		if _, err := server.startAndStop(t); !errors.Is(err, errPublicKey) {
			t.Errorf("got %v", err)
		}
	}
}

func TestStartWithoutABackupFolderGivesAWarning(t *testing.T) {
	server := newTestServer(t, strings.Repeat("1f", 32))
	log, err := server.startAndStop(t)
	if err != nil || !strings.Contains(log, "no backup folder in the settings") {
		t.Fatalf("got %s and %v", log, err)
	}
	server.addAccount(t, "sari@example.com")
	if _, err := server.command("backup"); !errors.Is(err, errNoBackup) {
		t.Fatalf("got %v", err)
	}
}
