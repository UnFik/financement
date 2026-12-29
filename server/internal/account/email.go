package account

import (
	"net/mail"
	"regexp"
	"strings"
)

const maxEmailLength = 254

var emailShape = regexp.MustCompile(`^[A-Za-z0-9.!#$%&'*+/=?^_{|}~-]{1,64}@([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?$`)

type email struct {
	text string
	key  string
}

func parseEmail(text string) (email, error) {
	text = strings.TrimSpace(text)
	if len(text) > maxEmailLength || !emailShape.MatchString(text) {
		return email{}, ErrEmailNotCorrect
	}
	address, err := mail.ParseAddress(text)
	if err != nil || address.Address != text {
		return email{}, ErrEmailNotCorrect
	}
	return email{text: text, key: strings.ToLower(text)}, nil
}
