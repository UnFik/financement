package account

import (
	"context"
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
)

type Permission struct {
	Token   string
	Expires time.Time
}

func (s *Service) CheckPassword(ctx context.Context, session Session, purpose Purpose, passwordText string) (Permission, error) {
	switch purpose {
	case DeleteCopy, DeleteAccount:
	case AddPhone, NewKeys:
		return Permission{}, ErrPhoneNotListed
	default:
		return Permission{}, ErrPurposeNotKnown
	}
	row, err := s.accountRow(ctx, session)
	if err != nil {
		return Permission{}, err
	}
	correct, err := s.checkPassword(ctx, s.emailLimit(row.EmailKey), row.PasswordHash, passwordText)
	if err != nil {
		return Permission{}, err
	}
	if !correct {
		return Permission{}, ErrPasswordWrong
	}
	permission := Permission{Token: newToken(), Expires: s.now().Add(permissionValid)}
	var added int64
	err = s.store.Write(ctx, func(q *db.Queries) error {
		added, err = q.AddPermission(ctx, db.AddPermissionParams{
			TokenHash: hashOf(permission.Token), Purpose: string(purpose), ExpiresAt: permission.Expires.UnixMilli(),
			SessionHash: session.hash, AccountID: session.accountID, PasswordHash: row.PasswordHash,
		})
		return err
	})
	if err != nil {
		return Permission{}, fmt.Errorf("add the permission: %w", err)
	}
	if added == 0 {
		return Permission{}, s.whyEnded(ctx, session.hash, session.accountID)
	}
	return permission, nil
}

func (s *Service) usePermission(ctx context.Context, q *db.Queries, session Session, purpose Purpose, token string) error {
	now := s.now().UnixMilli()
	used, err := q.UsePermission(ctx, db.UsePermissionParams{
		UsedAt: &now, TokenHash: hashOf(token), AccountID: session.accountID, SessionHash: session.hash, Purpose: string(purpose), Now: now,
	})
	if err != nil {
		return fmt.Errorf("use the permission: %w", err)
	}
	if used == 0 {
		return ErrPermissionRefused
	}
	return nil
}
