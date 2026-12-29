package account

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"errors"
	"fmt"
	"time"

	"financement/server/internal/password"
	"financement/server/internal/removals"
	"financement/server/internal/store"
	"financement/server/internal/store/db"
)

const (
	idSize               = 16
	tokenSize            = 32
	newAccountsPerHour   = 10
	newAccountsTimeFrame = time.Hour
)

var (
	ErrEmailNotCorrect = errors.New("the email is not correct")
	ErrEmailHasAccount = errors.New("the email has an account")
	ErrSignInRefused   = errors.New("the email or the password is wrong")
)

const (
	WaitNewAccounts = "too_many_accounts"
	WaitPassword    = "too_many_passwords"
	WaitLinks       = "too_many_links"
)

type WaitError struct {
	Code string
	Wait time.Duration
}

func (e WaitError) Error() string {
	return e.Code
}

type Options struct {
	Store    *store.Store
	Removals *removals.List
	LimitKey []byte
	Mail     Mailer
	BaseURL  string
	Now      func() time.Time
	Failed   func(error)
}

type Service struct {
	store         *store.Store
	removals      *removals.List
	limitKey      []byte
	now           func() time.Time
	failed        func(error)
	hasher        *password.Hasher
	newAccounts   *window
	mail          Mailer
	baseURL       string
	proofLinks    *window
	resetLinks    *window
	resetRequests chan string
}

type Account struct {
	ID          []byte
	Email       string
	EmailProved bool
	Generation  []byte
	CopyID      []byte
	ListNumber  int64
}

type SignedIn struct {
	Token   string
	Account Account
}

func New(options Options) *Service {
	return &Service{
		store:         options.Store,
		removals:      options.Removals,
		limitKey:      options.LimitKey,
		now:           options.Now,
		failed:        options.Failed,
		hasher:        password.NewHasher(),
		newAccounts:   newWindow(newAccountsPerHour, newAccountsTimeFrame),
		mail:          options.Mail,
		baseURL:       options.BaseURL,
		proofLinks:    newWindow(linksPerPeriod, linkPeriod),
		resetLinks:    newWindow(linksPerPeriod, linkPeriod),
		resetRequests: make(chan string, waitingRequests),
	}
}

func (s *Service) Create(ctx context.Context, address, emailText, passwordText string) (SignedIn, error) {
	email, err := parseEmail(emailText)
	if err != nil {
		return SignedIn{}, err
	}
	if err := password.Check(passwordText, email.key); err != nil {
		return SignedIn{}, err
	}
	place, wait := s.newAccounts.take(address, s.now())
	if wait > 0 {
		return SignedIn{}, WaitError{Code: WaitNewAccounts, Wait: wait}
	}
	signedIn, err := s.create(ctx, email, passwordText)
	if err != nil {
		s.newAccounts.giveBack(address, place)
	}
	return signedIn, err
}

func (s *Service) create(ctx context.Context, email email, passwordText string) (SignedIn, error) {
	_, err := s.store.GetAccountByEmail(ctx, email.key)
	if err == nil {
		return SignedIn{}, ErrEmailHasAccount
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return SignedIn{}, fmt.Errorf("find the account: %w", err)
	}
	hash, err := s.hasher.Hash(ctx, passwordText)
	if err != nil {
		return SignedIn{}, fmt.Errorf("calculate the password hash: %w", err)
	}
	id, now := make([]byte, idSize), s.now().UnixMilli()
	rand.Read(id)
	row := db.Account{ID: id, Email: email.text, EmailKey: email.key, PasswordHash: hash, PasswordSetAt: now, CreatedAt: now}
	token := newToken()
	err = s.store.Write(ctx, func(q *db.Queries) error {
		added, err := q.AddAccount(ctx, db.AddAccountParams{
			ID: row.ID, Email: row.Email, EmailKey: row.EmailKey, PasswordHash: row.PasswordHash, PasswordSetAt: row.PasswordSetAt, CreatedAt: row.CreatedAt,
		})
		if err != nil {
			return fmt.Errorf("add the account: %w", err)
		}
		if added == 0 {
			return ErrEmailHasAccount
		}
		return s.addSession(ctx, q, row, token)
	})
	if err != nil {
		return SignedIn{}, err
	}
	if err := s.sendProofLink(ctx, row); err != nil {
		var wait WaitError
		if !errors.As(err, &wait) {
			s.failed(err)
		}
	}
	return s.signedIn(ctx, row, token)
}

func (s *Service) SignIn(ctx context.Context, emailText, passwordText string) (SignedIn, error) {
	email, err := parseEmail(emailText)
	if err != nil {
		return SignedIn{}, err
	}
	row, err := s.store.GetAccountByEmail(ctx, email.key)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return SignedIn{}, fmt.Errorf("find the account: %w", err)
	}
	correct, err := s.checkPassword(ctx, s.emailLimit(email.key), row.PasswordHash, passwordText)
	if err != nil {
		return SignedIn{}, err
	}
	if !correct {
		return SignedIn{}, ErrSignInRefused
	}
	token := newToken()
	if err := s.store.Write(ctx, func(q *db.Queries) error { return s.addSession(ctx, q, row, token) }); err != nil {
		return SignedIn{}, err
	}
	return s.signedIn(ctx, row, token)
}

func (s *Service) addSession(ctx context.Context, q *db.Queries, row db.Account, token string) error {
	added, err := q.AddSession(ctx, db.AddSessionParams{
		TokenHash: hashOf(token), Now: s.now().UnixMilli(), AccountID: row.ID, PasswordHash: row.PasswordHash,
	})
	if err != nil {
		return fmt.Errorf("add the session: %w", err)
	}
	if added == 0 {
		return ErrSignInRefused
	}
	return nil
}

func (s *Service) signedIn(ctx context.Context, row db.Account, token string) (SignedIn, error) {
	account, err := s.accountOf(ctx, row)
	return SignedIn{Token: token, Account: account}, err
}

func (s *Service) accountOf(ctx context.Context, row db.Account) (Account, error) {
	generation, err := s.store.GetGeneration(ctx)
	if err != nil {
		return Account{}, fmt.Errorf("read the generation: %w", err)
	}
	copy, err := s.store.GetCopy(ctx, row.ID)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return Account{}, fmt.Errorf("read the copy: %w", err)
	}
	return Account{
		ID: row.ID, Email: row.Email, EmailProved: row.EmailProvedAt != nil, Generation: generation, CopyID: copy.CopyID, ListNumber: copy.ListNumber,
	}, nil
}

func newToken() string {
	token := make([]byte, tokenSize)
	rand.Read(token)
	return base64.RawURLEncoding.EncodeToString(token)
}

func hashOf(token string) []byte {
	hash := sha256.Sum256([]byte(token))
	return hash[:]
}
