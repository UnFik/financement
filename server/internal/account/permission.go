package account

import (
	"bytes"
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"financement/server/internal/store/db"
)

type Purpose string

const (
	AddPhone      Purpose = "add_phone"
	NewKeys       Purpose = "new_keys"
	DeleteCopy    Purpose = "delete_copy"
	DeleteAccount Purpose = "delete_account"
)

const permissionValid = 10 * time.Minute

var (
	ErrPurposeNotKnown   = errors.New("the purpose is not known")
	ErrPhoneNotListed    = errors.New("the phone is not in the phone list")
	ErrPasswordWrong     = errors.New("the password is wrong")
	ErrPermissionRefused = errors.New("the permission is not valid for this step")
	ErrPhoneToRemove     = errors.New("the phone to remove is this phone or not in the phone list")
)

type Permission struct {
	Token   string
	Expires time.Time
}

func (s *Service) CheckPassword(ctx context.Context, session Session, purpose Purpose, phoneToRemove []byte, passwordText string) (Permission, error) {
	switch purpose {
	case DeleteCopy, DeleteAccount:
	case AddPhone, NewKeys:
		if session.phoneID == nil {
			return Permission{}, ErrPhoneNotListed
		}
	default:
		return Permission{}, ErrPurposeNotKnown
	}
	if phoneToRemove != nil && (purpose != NewKeys || bytes.Equal(phoneToRemove, session.phoneID)) {
		return Permission{}, ErrPhoneToRemove
	}
	row, err := s.accountRow(ctx, session)
	if err != nil {
		return Permission{}, err
	}
	correct, err := s.checkPassword(ctx, s.checkLimit(session, row.EmailKey), row.PasswordHash, passwordText)
	if err != nil {
		return Permission{}, err
	}
	if !correct {
		return Permission{}, ErrPasswordWrong
	}
	permission := Permission{Token: newToken(), Expires: s.now().Add(permissionValid)}
	err = s.store.Write(ctx, func(q *db.Queries) error {
		added, err := q.AddPermission(ctx, db.AddPermissionParams{
			TokenHash: hashOf(permission.Token), Purpose: string(purpose), PhoneID: phoneToRemove, ExpiresAt: permission.Expires.UnixMilli(),
			SessionHash: session.hash, AccountID: session.accountID, PasswordHash: row.PasswordHash,
		})
		if err != nil {
			return fmt.Errorf("add the permission: %w", err)
		}
		if added == 0 {
			return s.whyEnded(ctx, session.hash, session.accountID)
		}
		if phoneToRemove == nil {
			return nil
		}
		held, err := q.HoldPhone(ctx, db.HoldPhoneParams{
			HeldUntil: permission.Expires.UnixMilli(), AccountID: session.accountID, PhoneID: phoneToRemove,
		})
		if err != nil {
			return fmt.Errorf("hold the phone: %w", err)
		}
		if held == 0 {
			return ErrPhoneToRemove
		}
		return nil
	})
	if err != nil {
		return Permission{}, err
	}
	return permission, nil
}

func (s *Service) checkLimit(session Session, emailKey string) []byte {
	if session.phoneID != nil {
		return s.sessionLimit(session.hash)
	}
	return s.emailLimit(emailKey)
}

func (s *Service) UsePermission(ctx context.Context, q *db.Queries, session Session, purpose Purpose, token string) ([]byte, error) {
	now := s.now().UnixMilli()
	phoneToRemove, err := q.UsePermission(ctx, db.UsePermissionParams{
		UsedAt: &now, TokenHash: hashOf(token), AccountID: session.accountID, SessionHash: session.hash, Purpose: string(purpose), Now: now,
	})
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrPermissionRefused
	}
	if err != nil {
		return nil, fmt.Errorf("use the permission: %w", err)
	}
	return phoneToRemove, nil
}
