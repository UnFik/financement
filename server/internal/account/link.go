package account

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"financement/server/internal/mail"
	"financement/server/internal/password"
	"financement/server/internal/removals"
	"financement/server/internal/store/db"
)

const (
	linkProof       = "proof"
	linkReset       = "reset"
	proofLinkValid  = 24 * time.Hour
	resetLinkValid  = time.Hour
	linksPerPeriod  = 3
	linkPeriod      = time.Hour
	waitingRequests = 100
)

var (
	ErrLinkNotValid = errors.New("the link is not valid")
	ErrEmailProved  = errors.New("the email is proved")
	ErrBusy         = errors.New("too many requests are waiting")
)

type Mailer interface {
	Send(context.Context, mail.Message) error
}

func (s *Service) SendProofLink(ctx context.Context, session Session) error {
	row, err := s.accountRow(ctx, session)
	if err != nil {
		return err
	}
	if row.EmailProvedAt != nil {
		return ErrEmailProved
	}
	return s.sendProofLink(ctx, row)
}

func (s *Service) sendProofLink(ctx context.Context, row db.Account) error {
	now := s.now()
	place, wait := s.proofLinks.take(row.EmailKey, now)
	if wait > 0 {
		return WaitError{Code: WaitLinks, Wait: wait}
	}
	token := newToken()
	err := s.store.Write(ctx, func(q *db.Queries) error {
		return s.addLink(ctx, q, row.ID, linkProof, token, now.Add(proofLinkValid))
	})
	if err == nil {
		err = s.mail.Send(ctx, proofMessage(row.Email, s.baseURL+"/email-proof#"+token, now))
	}
	if err != nil {
		s.proofLinks.giveBack(row.EmailKey, place)
	}
	return err
}

func (s *Service) ProveEmail(ctx context.Context, token string) error {
	row, err := s.linkedAccount(ctx, linkProof, token)
	if err != nil {
		return err
	}
	return s.store.Write(ctx, func(q *db.Queries) error {
		now := s.now().UnixMilli()
		used, err := q.UseEmailLink(ctx, db.UseEmailLinkParams{UsedAt: &now, Now: now, TokenHash: hashOf(token), AccountID: row.ID, Kind: linkProof})
		if err != nil {
			return fmt.Errorf("use the link: %w", err)
		}
		if used == 0 {
			return nil
		}
		if err := q.ProveEmail(ctx, db.ProveEmailParams{EmailProvedAt: &now, ID: row.ID}); err != nil {
			return fmt.Errorf("prove the email: %w", err)
		}
		return nil
	})
}

func (s *Service) AskForReset(emailText string) error {
	email, err := parseEmail(emailText)
	if err != nil {
		return err
	}
	select {
	case s.resetRequests <- email.key:
		return nil
	default:
		return ErrBusy
	}
}

func (s *Service) sendResetLink(ctx context.Context, emailKey string) error {
	row, err := s.store.GetAccountByEmail(ctx, emailKey)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return fmt.Errorf("find the account: %w", err)
	}
	now := s.now()
	if _, wait := s.resetLinks.take(emailKey, now); wait > 0 {
		return nil
	}
	token := newToken()
	err = s.store.Write(ctx, func(q *db.Queries) error {
		if err := q.DeleteEmailLinksOfKind(ctx, db.DeleteEmailLinksOfKindParams{AccountID: row.ID, Kind: linkReset}); err != nil {
			return fmt.Errorf("end the old reset link: %w", err)
		}
		return s.addLink(ctx, q, row.ID, linkReset, token, now.Add(resetLinkValid))
	})
	if err != nil {
		return err
	}
	return s.mail.Send(ctx, resetMessage(row.Email, s.baseURL+"/password-reset#"+token, now))
}

func (s *Service) CheckResetLink(ctx context.Context, token string) error {
	_, err := s.linkedAccount(ctx, linkReset, token)
	return err
}

func (s *Service) ResetPassword(ctx context.Context, token, passwordText string) error {
	row, err := s.linkedAccount(ctx, linkReset, token)
	if err != nil {
		return err
	}
	if err := password.Check(passwordText, row.EmailKey); err != nil {
		return err
	}
	hash, err := s.hasher.Hash(ctx, passwordText)
	if err != nil {
		return fmt.Errorf("calculate the password hash: %w", err)
	}
	return s.store.Write(ctx, func(q *db.Queries) error {
		now := s.now()
		at := now.UnixMilli()
		used, err := q.UseEmailLink(ctx, db.UseEmailLinkParams{UsedAt: &at, Now: at, TokenHash: hashOf(token), AccountID: row.ID, Kind: linkReset})
		if err != nil {
			return fmt.Errorf("use the link: %w", err)
		}
		if used == 0 {
			return ErrLinkNotValid
		}
		oldPassword := removals.Entry{Kind: removals.Password, Hash: idHash(row.ID), Reason: EndedPasswordChanged, At: now}
		if err := s.endSessions(ctx, q, row.ID, EndedPasswordChanged, oldPassword); err != nil {
			return err
		}
		if err := q.SetPassword(ctx, db.SetPasswordParams{PasswordHash: hash, PasswordSetAt: at, ID: row.ID}); err != nil {
			return fmt.Errorf("store the new password: %w", err)
		}
		if err := q.DeleteEmailLinks(ctx, row.ID); err != nil {
			return fmt.Errorf("end the links: %w", err)
		}
		if err := q.DeletePasswordLimit(ctx, s.emailLimit(row.EmailKey)); err != nil {
			return fmt.Errorf("end the wait: %w", err)
		}
		return nil
	})
}

func (s *Service) addLink(ctx context.Context, q *db.Queries, accountID []byte, kind, token string, expires time.Time) error {
	err := q.AddEmailLink(ctx, db.AddEmailLinkParams{TokenHash: hashOf(token), AccountID: accountID, Kind: kind, ExpiresAt: expires.UnixMilli()})
	if err != nil {
		return fmt.Errorf("add the link: %w", err)
	}
	return nil
}

func (s *Service) linkedAccount(ctx context.Context, kind, token string) (db.Account, error) {
	row, err := s.store.GetEmailLink(ctx, db.GetEmailLinkParams{TokenHash: hashOf(token), Kind: kind, Now: s.now().UnixMilli()})
	if errors.Is(err, sql.ErrNoRows) {
		return db.Account{}, ErrLinkNotValid
	}
	if err != nil {
		return db.Account{}, fmt.Errorf("find the link: %w", err)
	}
	return row.Account, nil
}
