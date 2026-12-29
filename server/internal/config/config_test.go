package config

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func validSettings(folder string) Settings {
	return Settings{
		Listen:     "127.0.0.1:8787",
		BaseURL:    "http://127.0.0.1:8787",
		DataFolder: filepath.Join(folder, "data"),
		KeyFile:    filepath.Join(folder, "keys", "server.key"),
		Mail:       Mail{Kind: "folder", Folder: filepath.Join(folder, "mail")},
		Backup:     &Backup{Folder: filepath.Join(folder, "backup"), PublicKeyFile: filepath.Join(folder, "keys", "backup.public")},
	}
}

func readSettings(t *testing.T, settings Settings) error {
	t.Helper()
	content, err := json.Marshal(settings)
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(t.TempDir(), "config.json")
	if err := os.WriteFile(path, content, 0o600); err != nil {
		t.Fatal(err)
	}
	_, err = Read(path)
	return err
}

func TestSettings(t *testing.T) {
	repository := t.TempDir()
	if err := os.Mkdir(filepath.Join(repository, ".git"), 0o700); err != nil {
		t.Fatal(err)
	}
	link := filepath.Join(t.TempDir(), "link")
	if err := os.Symlink(repository, link); err != nil {
		t.Fatal(err)
	}
	cases := []struct {
		name   string
		change func(*Settings)
		want   string
	}{
		{"valid", func(*Settings) {}, ""},
		{"all addresses", func(s *Settings) { s.Listen = "0.0.0.0:8787" }, "listen"},
		{"no address", func(s *Settings) { s.Listen = ":8787" }, "listen"},
		{"a name", func(s *Settings) { s.Listen = "localhost:8787" }, "listen"},
		{"base with a path", func(s *Settings) { s.BaseURL = "http://127.0.0.1:8787/x" }, "base_url"},
		{"base with a script", func(s *Settings) { s.BaseURL = "javascript:alert(1)" }, "base_url"},
		{"real email", func(s *Settings) { s.Mail.Kind = "smtp" }, "mail.kind"},
		{"relative folder", func(s *Settings) { s.DataFolder = "data" }, "data_folder"},
		{"mail in a repository", func(s *Settings) { s.Mail.Folder = filepath.Join(repository, "server", "mail") }, "mail.folder"},
		{"data behind a link", func(s *Settings) { s.DataFolder = filepath.Join(link, "data") }, "data_folder"},
		{"key in the data folder", func(s *Settings) { s.KeyFile = filepath.Join(s.DataFolder, "server.key") }, "key_file"},
		{"no backup", func(s *Settings) { s.Backup = nil }, ""},
		{"key in the data folder without a backup", func(s *Settings) { s.Backup, s.KeyFile = nil, filepath.Join(s.DataFolder, "server.key") }, "key_file"},
		{"backup in the data folder", func(s *Settings) { s.Backup.Folder = filepath.Join(s.DataFolder, "backup") }, "backup.folder"},
		{"backup in a repository", func(s *Settings) { s.Backup.Folder = filepath.Join(repository, "backup") }, "backup.folder"},
		{"key in the backup folder", func(s *Settings) { s.KeyFile = filepath.Join(s.Backup.Folder, "server.key") }, "key_file"},
		{"relative public key", func(s *Settings) { s.Backup.PublicKeyFile = "backup.public" }, "backup.public_key_file"},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			settings := validSettings(t.TempDir())
			test.change(&settings)
			err := readSettings(t, settings)
			if test.want == "" && err != nil {
				t.Fatalf("got %v", err)
			}
			if test.want != "" && (err == nil || !strings.Contains(err.Error(), test.want)) {
				t.Fatalf("got %v, want an error about %s", err, test.want)
			}
		})
	}
}

func TestSettingsWithAnUnknownField(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config.json")
	if err := os.WriteFile(path, []byte(`{"smtp_host":"example.com"}`), 0o600); err != nil {
		t.Fatal(err)
	}
	if _, err := Read(path); err == nil {
		t.Fatal("the unknown field has no error")
	}
}

func TestKeyFile(t *testing.T) {
	cases := []struct {
		name    string
		content string
		mode    os.FileMode
		valid   bool
	}{
		{"valid", strings.Repeat("1f", 32) + "\n", 0o600, true},
		{"readable by others", strings.Repeat("1f", 32), 0o644, false},
		{"too short", strings.Repeat("1f", 31), 0o600, false},
		{"not hexadecimal", strings.Repeat("zz", 32), 0o600, false},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			path := filepath.Join(t.TempDir(), "server.key")
			if err := os.WriteFile(path, []byte(test.content), 0o600); err != nil {
				t.Fatal(err)
			}
			if err := os.Chmod(path, test.mode); err != nil {
				t.Fatal(err)
			}
			keys, err := ReadKeys(path)
			if (err == nil) != test.valid {
				t.Fatalf("got %v", err)
			}
			if err != nil {
				if strings.Contains(err.Error(), strings.TrimSpace(test.content)) {
					t.Fatal("the error shows the key")
				}
				return
			}
			if bytes.Equal(keys.Database, keys.Removals) || bytes.Equal(keys.Database, keys.Limits) || len(keys.Database) != 32 {
				t.Fatal("the keys are not three different keys")
			}
		})
	}
}
