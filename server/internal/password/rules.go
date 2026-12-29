package password

import (
	_ "embed"
	"errors"
	"slices"
	"strings"
	"unicode"
	"unicode/utf8"

	"golang.org/x/text/unicode/norm"
)

const (
	minLength = 15
	maxLength = 128
	minRun    = 3
)

var (
	ErrTooShort = errors.New("the password is too short")
	ErrTooLong  = errors.New("the password is too long")
	ErrTooEasy  = errors.New("the password is too easy to guess")
)

//go:embed easy.txt
var easyText string

var easyParts = strings.Fields(easyText)

var keyboardRows = []string{"qwertyuiop", "asdfghjkl", "zxcvbnm"}

func Check(password, email string) error {
	password = norm.NFC.String(password)
	length := utf8.RuneCountInString(password)
	if length < minLength {
		return ErrTooShort
	}
	if length > maxLength {
		return ErrTooLong
	}
	password, email = strings.ToLower(password), strings.ToLower(email)
	text := withoutSeparators(password)
	if repeats([]rune(password)) || repeats(text) || strings.Contains(password, email) || isEasy(text, email) {
		return ErrTooEasy
	}
	return nil
}

func withoutSeparators(text string) []rune {
	return []rune(strings.Map(func(char rune) rune {
		if unicode.IsSpace(char) || strings.ContainsRune("-_.,@", char) {
			return -1
		}
		return char
	}, text))
}

func repeats(text []rune) bool {
	for size := 1; size <= len(text)/2; size++ {
		if slices.Equal(text[size:], text[:len(text)-size]) {
			return true
		}
	}
	return false
}

func isEasy(text []rune, email string) bool {
	parts := slices.Clone(easyParts)
	for _, part := range strings.FieldsFunc(email, func(char rune) bool { return strings.ContainsRune("-_.@+", char) }) {
		if len(part) >= minRun {
			parts = append(parts, part)
		}
	}
	reached := make([]bool, len(text)+1)
	reached[0] = true
	for start := range text {
		if !reached[start] {
			continue
		}
		for size := minRun; size <= runLength(text[start:]); size++ {
			reached[start+size] = true
		}
		for _, part := range parts {
			word := []rune(part)
			if start+len(word) <= len(text) && slices.Equal(text[start:start+len(word)], word) {
				reached[start+len(word)] = true
			}
		}
	}
	return len(text) > 0 && reached[len(text)]
}

func runLength(text []rune) int {
	longest := 1
	for _, next := range []func(rune) rune{same, digit(1), digit(9), letter(1), letter(-1), key(1), key(-1)} {
		size := 1
		for size < len(text) && next(text[size-1]) == text[size] {
			size++
		}
		longest = max(longest, size)
	}
	return longest
}

func same(char rune) rune {
	return char
}

func digit(step rune) func(rune) rune {
	return func(char rune) rune {
		if char < '0' || char > '9' {
			return -1
		}
		return '0' + (char-'0'+step)%10
	}
}

func letter(step rune) func(rune) rune {
	return func(char rune) rune {
		if char < 'a' || char > 'z' {
			return -1
		}
		return char + step
	}
}

func key(step int) func(rune) rune {
	return func(char rune) rune {
		for _, row := range keyboardRows {
			place := strings.IndexRune(row, char)
			if place >= 0 && place+step >= 0 && place+step < len(row) {
				return rune(row[place+step])
			}
		}
		return -1
	}
}
