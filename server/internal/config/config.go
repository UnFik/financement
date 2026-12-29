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

type Settings struct {
	Listen     string `json:"listen"`
	BaseURL    string `json:"base_url"`
	DataFolder string `json:"data_folder"`
	KeyFile    string `json:"key_file"`
	Mail       Mail   `json:"mail"`
}

type Keys struct {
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
	for _, item := range paths {
		if !filepath.IsAbs(item.path) {
			return fmt.Errorf("%s must be an absolute path", item.name)
		}
		real, err := realPath(item.path)
		if err != nil {
			return fmt.Errorf("find %s: %w", item.name, err)
		}
		inside, err := insideRepository(real)
		if err != nil {
			return fmt.Errorf("examine %s: %w", item.name, err)
		}
		if inside {
			return fmt.Errorf("%s must be outside a Git repository", item.name)
		}
	}
	return s.checkKeyPlace()
}

func (s Settings) checkKeyPlace() error {
	data, err := realPath(s.DataFolder)
	if err != nil {
		return fmt.Errorf("find data_folder: %w", err)
	}
	key, err := realPath(s.KeyFile)
	if err != nil {
		return fmt.Errorf("find key_file: %w", err)
	}
	relative, err := filepath.Rel(data, key)
	if err != nil {
		return fmt.Errorf("compare key_file with data_folder: %w", err)
	}
	if relative != ".." && !strings.HasPrefix(relative, ".."+string(filepath.Separator)) {
		return errors.New("key_file must be outside data_folder")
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
	var keys Keys
	targets := []struct {
		label string
		key   *[]byte
	}{
		{"financement/server/database", &keys.Database},
		{"financement/server/removals", &keys.Removals},
		{"financement/server/password-limits", &keys.Limits},
	}
	for _, target := range targets {
		key, err := hkdf.Key(sha256.New, secret, nil, target.label, keySize)
		if err != nil {
			return Keys{}, fmt.Errorf("make the keys: %w", err)
		}
		*target.key = key
	}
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
