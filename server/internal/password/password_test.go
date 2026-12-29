package password

import (
	"context"
	"errors"
	"strings"
	"testing"
)

func TestCheck(t *testing.T) {
	cases := []struct {
		name, password string
		want           error
	}{
		{"14 characters", "kopi tubruk ab", ErrTooShort},
		{"15 characters", "kopi tubruk abu", nil},
		{"15 characters after NFC", "kopi tubruk abe\u0301", nil},
		{"14 characters after NFC", "kopi tubruk ae\u0301", ErrTooShort},
		{"128 characters", strings.Repeat("kopi susu di teras rumah tetangga ", 3) + "saat hujan turun deras 742", nil},
		{"129 characters", strings.Repeat("kopi susu di teras rumah tetangga ", 3) + "saat hujan turun deras 7421", ErrTooLong},
		{"small letters and spaces", "gajah minum teh di atap rumah", nil},
		{"only symbols", "!#%&?*)(=+:;<>/", nil},
		{"password two times", "passwordpassword", ErrTooEasy},
		{"digits", "123456789012345", ErrTooEasy},
		{"one letter", "aaaaaaaaaaaaaaa", ErrTooEasy},
		{"capital letters", "PasswordPassword", ErrTooEasy},
		{"digits backward", "987654321098765", ErrTooEasy},
		{"keyboard", "qwertyuiopasdfg", ErrTooEasy},
		{"alphabet", "abcdefghijklmnop", ErrTooEasy},
		{"two sequences", "123456789123456", ErrTooEasy},
		{"keyboard columns", "1qaz2wsx3edc4rfv", ErrTooEasy},
		{"word and digits", "kata sandi 12345678", ErrTooEasy},
		{"phrase with spaces", "aku cinta kamu selamanya", ErrTooEasy},
		{"repeated part with a rest", "kopi7kopi7kopi7ko", ErrTooEasy},
		{"the email", "Sari@example.com", ErrTooEasy},
		{"the email and more", "sari@example.com kopi", ErrTooEasy},
		{"name of the email and digits", "sari1234567890123", ErrTooEasy},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			if err := Check(test.password, "sari@example.com"); !errors.Is(err, test.want) {
				t.Fatalf("got %v, want %v", err, test.want)
			}
		})
	}
}

func TestHash(t *testing.T) {
	ctx, hasher := context.Background(), NewHasher()
	first, err := hasher.Hash(ctx, "kopi tubruk abe\u0301")
	if err != nil {
		t.Fatal(err)
	}
	second, err := hasher.Hash(ctx, "kopi tubruk ab\u00e9")
	if err != nil {
		t.Fatal(err)
	}
	if first == second || !strings.HasPrefix(first, "$argon2id$v=19$m=19456,t=2,p=1$") {
		t.Fatal("the hashes are equal or have a different setting")
	}
	cases := []struct {
		stored, password string
		want             bool
	}{
		{first, "kopi tubruk ab\u00e9", true},
		{first, "kopi tubruk abe", false},
		{"", "", false},
		{"", "kopi tubruk ab\u00e9", false},
	}
	for _, test := range cases {
		got, err := hasher.Verify(ctx, test.stored, test.password)
		if err != nil || got != test.want {
			t.Errorf("got %v and %v, want %v", got, err, test.want)
		}
	}
	if _, err := hasher.Verify(ctx, first[:len(first)-1], "x"); err == nil {
		t.Error("a damaged hash has no error")
	}
}

func TestAtMostTwoCalculations(t *testing.T) {
	hasher := NewHasher()
	hasher.slots <- struct{}{}
	hasher.slots <- struct{}{}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if _, err := hasher.Hash(ctx, "x"); !errors.Is(err, context.Canceled) {
		t.Fatalf("got %v", err)
	}
}
