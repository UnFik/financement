package mail

import (
	"context"
	"crypto/rand"
	"fmt"
	"mime"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const sender = "Financement <financement@localhost>"

type Message struct {
	To      string
	Subject string
	Text    string
	At      time.Time
}

type Folder struct {
	path string
}

func OpenFolder(path string) (*Folder, error) {
	if err := os.MkdirAll(path, 0o700); err != nil {
		return nil, fmt.Errorf("make the mail folder: %w", err)
	}
	return &Folder{path: path}, nil
}

func (f *Folder) Send(_ context.Context, message Message) error {
	headers := []string{
		"From: " + sender,
		"To: " + message.To,
		"Subject: " + mime.QEncoding.Encode("utf-8", message.Subject),
		"Date: " + message.At.UTC().Format(time.RFC1123Z),
		"MIME-Version: 1.0",
		"Content-Type: text/plain; charset=utf-8",
		"Content-Transfer-Encoding: 8bit",
	}
	content := strings.Join(headers, "\r\n") + "\r\n\r\n" + strings.ReplaceAll(message.Text, "\n", "\r\n") + "\r\n"
	name := filepath.Join(f.path, message.At.UTC().Format("20060102-150405.000")+"-"+rand.Text())
	if err := os.WriteFile(name+".part", []byte(content), 0o600); err != nil {
		return fmt.Errorf("write the email: %w", err)
	}
	if err := os.Rename(name+".part", name+".eml"); err != nil {
		return fmt.Errorf("complete the email: %w", err)
	}
	return nil
}
