-- name: AddAccount :execrows
INSERT INTO accounts (id, email, email_key, password_hash, password_set_at, created_at)
VALUES (?, ?, ?, ?, ?, ?)
ON CONFLICT (email_key) DO NOTHING;

-- name: GetAccountByEmail :one
SELECT * FROM accounts WHERE email_key = ?;

-- name: GetAccount :one
SELECT * FROM accounts WHERE id = ?;

-- name: ProveEmail :exec
UPDATE accounts SET email_proved_at = ? WHERE id = ? AND email_proved_at IS NULL;

-- name: SetPassword :exec
UPDATE accounts SET password_hash = ?, password_set_at = ? WHERE id = ?;

-- name: ListAccounts :many
SELECT id, email_key, password_set_at FROM accounts;

-- name: DeleteAccount :exec
DELETE FROM accounts WHERE id = ?;
