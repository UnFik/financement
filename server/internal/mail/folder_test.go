package mail

import (
	"context"
	"io"
	netmail "net/mail"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestFolder(t *testing.T) {
	path := filepath.Join(t.TempDir(), "mail")
	folder, err := OpenFolder(path)
	if err != nil {
		t.Fatal(err)
	}
	at := time.Date(2026, 12, 29, 8, 0, 0, 0, time.UTC)
	for range 2 {
		if err := folder.Send(context.Background(), Message{To: "sari@example.com", Subject: "Halo", Text: "satu\ndua", At: at}); err != nil {
			t.Fatal(err)
		}
	}
	files, err := os.ReadDir(path)
	if err != nil || len(files) != 2 {
		t.Fatalf("got %d files and %v", len(files), err)
	}
	for _, file := range files {
		info, err := file.Info()
		if err != nil || info.Mode().Perm() != 0o600 || filepath.Ext(file.Name()) != ".eml" {
			t.Fatalf("got %s with %v and %v", file.Name(), info.Mode(), err)
		}
		if strings.Contains(file.Name(), "sari") {
			t.Fatal("the name of the file has the email")
		}
		content, err := os.Open(filepath.Join(path, file.Name()))
		if err != nil {
			t.Fatal(err)
		}
		defer content.Close()
		message, err := netmail.ReadMessage(content)
		if err != nil {
			t.Fatal(err)
		}
		date, err := message.Header.Date()
		if err != nil || !date.Equal(at) || message.Header.Get("To") != "sari@example.com" || message.Header.Get("Subject") != "Halo" {
			t.Fatalf("got %v and %v", message.Header, err)
		}
		text, err := io.ReadAll(message.Body)
		if err != nil || string(text) != "satu\r\ndua\r\n" {
			t.Fatalf("got %q and %v", text, err)
		}
	}
}
