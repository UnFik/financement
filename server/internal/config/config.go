package config

import (
	"bytes"
	"crypto/hkdf"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"syscall"
)

const keySize = 32

type Mail struct {
	Kind   string `json:"kind"`
	Folder string `json:"folder"`
}

type Backup struct {
	Folder        string `json:"folder"`
	PublicKeyFile string `json:"public_key_file"`
}

type Settings struct {
	Listen     string  `json:"listen"`
	BaseURL    string  `json:"base_url"`
	DataFolder string  `json:"data_folder"`
	KeyFile    string  `json:"key_file"`
	Mail       Mail    `json:"mail"`
	Backup     *Backup `json:"backup,omitempty"`
}

type Keys struct {
	Name     string
	Secret   []byte
	Database []byte
	Removals []byte
	Limits   []byte
}

func Read(path string) (Settings, error) {
	var settings Settings
	content, err := os.ReadFile(path)
	if err != nil {
		return settings, fmt.Errorf("read the settings: %w", err)
	}
	decoder := json.NewDecoder(bytes.NewReader(content))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&settings); err != nil {
		return settings, fmt.Errorf("read the settings: %w", err)
	}
	if _, err := decoder.Token(); !errors.Is(err, io.EOF) {
		return settings, errors.New("read the settings: the file has more than one value")
	}
	return settings, settings.check()
}

func (s Settings) check() error {
	host, port, err := net.SplitHostPort(s.Listen)
	if err != nil || host != "127.0.0.1" || port == "" {
		return errors.New("listen must be 127.0.0.1 and a port")
	}
	base, err := url.Parse(s.BaseURL)
	if err != nil || (base.Scheme != "http" && base.Scheme != "https") || base.Host == "" || base.Path != "" || base.RawQuery != "" || base.Fragment != "" || base.User != nil {
		return errors.New("base_url must have only a scheme, a host and a port")
	}
	if s.Mail.Kind != "folder" {
		return errors.New("mail.kind must be folder, because this version sends no real email")
	}
	paths := []struct{ name, path string }{
		{"data_folder", s.DataFolder},
		{"key_file", s.KeyFile},
		{"mail.folder", s.Mail.Folder},
	}
	if s.Backup != nil {
		paths = append(paths, []struct{ name, path string }{
			{"backup.folder", s.Backup.Folder},
			{"backup.public_key_file", s.Backup.PublicKeyFile},
		}...)
	}
	for _, item := range paths {
		if !filepath.IsAbs(item.path) {
			return fmt.Errorf("%s must be an absolute path", item.name)
		}
		if err := OutsideRepository(item.name, item.path); err != nil {
			return err
		}
	}
	if err := outside("key_file", s.KeyFile, "data_folder", s.DataFolder); err != nil || s.Backup == nil {
		return err
	}
	if err := outside("backup.folder", s.Backup.Folder, "data_folder", s.DataFolder); err != nil {
		return err
	}
	return outside("key_file", s.KeyFile, "backup.folder", s.Backup.Folder)
}

func OutsideRepository(name, path string) error {
	real, err := realPath(path)
	if err != nil {
		return fmt.Errorf("find %s: %w", name, err)
	}
	inside, err := insideRepository(real)
	if err != nil {
		return fmt.Errorf("examine %s: %w", name, err)
	}
	if inside {
		return fmt.Errorf("%s must be outside a Git repository", name)
	}
	return nil
}

func outside(name, path, folderName, folder string) error {
	realFolder, err := realPath(folder)
	if err != nil {
		return fmt.Errorf("find %s: %w", folderName, err)
	}
	real, err := realPath(path)
	if err != nil {
		return fmt.Errorf("find %s: %w", name, err)
	}
	relative, err := filepath.Rel(realFolder, real)
	if err != nil {
		return fmt.Errorf("compare %s with %s: %w", name, folderName, err)
	}
	if relative != ".." && !strings.HasPrefix(relative, ".."+string(filepath.Separator)) {
		return fmt.Errorf("%s must be outside %s", name, folderName)
	}
	return nil
}

func ReadKeys(path string) (Keys, error) {
	info, err := os.Stat(path)
	if err != nil {
		return Keys{}, fmt.Errorf("read the key file: %w", err)
	}
	if !info.Mode().IsRegular() || info.Mode().Perm()&0o077 != 0 {
		return Keys{}, errors.New("the key file must be a normal file with permission 0600")
	}
	content, err := os.ReadFile(path)
	if err != nil {
		return Keys{}, fmt.Errorf("read the key file: %w", err)
	}
	return ParseKeys(content)
}

func ParseKeys(content []byte) (Keys, error) {
	secret := make([]byte, keySize)
	text := bytes.TrimSpace(content)
	if len(text) != hex.EncodedLen(keySize) {
		return Keys{}, errors.New("the key file must have 64 hexadecimal characters")
	}
	if _, err := hex.Decode(secret, text); err != nil {
		return Keys{}, errors.New("the key file must have 64 hexadecimal characters")
	}
	return deriveKeys(secret)
}

func deriveKeys(secret []byte) (Keys, error) {
	keys := Keys{Secret: secret}
	var name []byte
	targets := []struct {
		label string
		key   *[]byte
	}{
		{"financement/server/database", &keys.Database},
		{"financement/server/removals", &keys.Removals},
		{"financement/server/password-limits", &keys.Limits},
		{"financement/server/backup-name", &name},
	}
	for _, target := range targets {
		key, err := hkdf.Key(sha256.New, secret, nil, target.label, keySize)
		if err != nil {
			return Keys{}, fmt.Errorf("make the keys: %w", err)
		}
		*target.key = key
	}
	keys.Name = hex.EncodeToString(name[:8])
	return keys, nil
}

func realPath(path string) (string, error) {
	path = filepath.Clean(path)
	real, err := filepath.EvalSymlinks(path)
	if err == nil {
		return real, nil
	}
	if !errors.Is(err, os.ErrNotExist) || path == filepath.Dir(path) {
		return "", err
	}
	parent, err := realPath(filepath.Dir(path))
	if err != nil {
		return "", err
	}
	return filepath.Join(parent, filepath.Base(path)), nil
}

func insideRepository(path string) (bool, error) {
	for {
		_, err := os.Lstat(filepath.Join(path, ".git"))
		if err == nil {
			return true, nil
		}
		if !errors.Is(err, os.ErrNotExist) && !errors.Is(err, syscall.ENOTDIR) {
			return false, err
		}
		parent := filepath.Dir(path)
		if parent == path {
			return false, nil
		}
		path = parent
	}
}
