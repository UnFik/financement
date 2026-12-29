package password

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"fmt"

	"golang.org/x/crypto/argon2"
	"golang.org/x/text/unicode/norm"
)

const (
	memoryKiB    = 19 * 1024
	rounds       = 2
	lanes        = 1
	saltSize     = 16
	hashSize     = 32
	calculations = 2
	hashFormat   = "$argon2id$v=%d$m=%d,t=%d,p=%d$"
)

type Hasher struct {
	slots   chan struct{}
	unknown string
}

func NewHasher() *Hasher {
	empty := make([]byte, saltSize+hashSize)
	return &Hasher{
		slots:   make(chan struct{}, calculations),
		unknown: encode(empty[:saltSize], empty[saltSize:]),
	}
}

func (h *Hasher) Hash(ctx context.Context, password string) (string, error) {
	salt := make([]byte, saltSize)
	rand.Read(salt)
	hash, err := h.calculate(ctx, password, salt)
	if err != nil {
		return "", err
	}
	return encode(salt, hash), nil
}

func (h *Hasher) Verify(ctx context.Context, stored, password string) (bool, error) {
	usable := stored != ""
	if !usable {
		stored = h.unknown
	}
	salt, want, err := parse(stored)
	if err != nil {
		return false, err
	}
	got, err := h.calculate(ctx, password, salt)
	if err != nil {
		return false, err
	}
	return subtle.ConstantTimeCompare(got, want) == 1 && usable, nil
}

func (h *Hasher) calculate(ctx context.Context, password string, salt []byte) ([]byte, error) {
	select {
	case h.slots <- struct{}{}:
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	defer func() { <-h.slots }()
	return argon2.IDKey([]byte(norm.NFC.String(password)), salt, rounds, memoryKiB, lanes, hashSize), nil
}

func prefix() string {
	return fmt.Sprintf(hashFormat, argon2.Version, memoryKiB, rounds, lanes)
}

func encode(salt, hash []byte) string {
	return prefix() + base64.RawStdEncoding.EncodeToString(salt) + "$" + base64.RawStdEncoding.EncodeToString(hash)
}

func parse(stored string) ([]byte, []byte, error) {
	start, saltText := prefix(), base64.RawStdEncoding.EncodedLen(saltSize)
	if len(stored) != len(encode(make([]byte, saltSize), make([]byte, hashSize))) || stored[:len(start)] != start || stored[len(start)+saltText] != '$' {
		return nil, nil, errors.New("the stored password hash has an unknown format")
	}
	salt, err := base64.RawStdEncoding.DecodeString(stored[len(start) : len(start)+saltText])
	if err != nil {
		return nil, nil, errors.New("the salt of the stored password hash is damaged")
	}
	hash, err := base64.RawStdEncoding.DecodeString(stored[len(start)+saltText+1:])
	if err != nil {
		return nil, nil, errors.New("the stored password hash is damaged")
	}
	return salt, hash, nil
}
