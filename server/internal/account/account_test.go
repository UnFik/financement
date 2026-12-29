package account

import (
	"strings"
	"testing"
	"time"
)

func TestParseEmail(t *testing.T) {
	valid := map[string]string{
		"sari@example.com":              "sari@example.com",
		" Sari@Example.COM ":            "sari@example.com",
		"sari.putri+uang@a.example.com": "sari.putri+uang@a.example.com",
	}
	for text, key := range valid {
		got, err := parseEmail(text)
		if err != nil || got.key != key || got.text != strings.TrimSpace(text) {
			t.Errorf("%q gives %+v and %v", text, got, err)
		}
	}
	invalid := []string{
		"", "sari", "sari@", "@example.com", "sari@example", "sari@@example.com", "sari@example..com", "sari@-example.com",
		"sari putri@example.com", "sari@example.com\r\nBcc: budi@example.com", "Sari <sari@example.com>", "sari..putri@example.com",
		".sari@example.com", "sari@example.com,budi@example.com", strings.Repeat("a", 65) + "@example.com", "sari@" + strings.Repeat("a.", 125) + "com",
	}
	for _, text := range invalid {
		if got, err := parseEmail(text); err == nil {
			t.Errorf("%q gives %+v", text, got)
		}
	}
}

func TestWindow(t *testing.T) {
	start := time.Date(2026, 12, 29, 8, 0, 0, 0, time.UTC)
	window := newWindow(2, time.Hour)
	first, _ := window.take("a", start)
	window.take("a", start.Add(time.Minute))
	if _, wait := window.take("a", start.Add(2*time.Minute)); wait != 58*time.Minute {
		t.Fatalf("got %s", wait)
	}
	if _, wait := window.take("b", start); wait != 0 {
		t.Fatal("a different name waits")
	}
	window.giveBack("a", first)
	if _, wait := window.take("a", start.Add(3*time.Minute)); wait != 0 {
		t.Fatal("the place did not come back")
	}
	if _, wait := window.take("a", start.Add(61*time.Minute)); wait != 0 {
		t.Fatal("the old time stays")
	}
	window.take("c", start.Add(5*time.Hour))
	if len(window.times) != 1 {
		t.Fatalf("the memory keeps %d names", len(window.times))
	}
}
