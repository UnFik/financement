-- name: AddAccount :execrows
INSERT INTO accounts (id, email, email_key, password_hash, password_set_at, created_at)
VALUES (?, ?, ?, ?, ?, ?)
ON CONFLICT (email_key) DO NOTHING;

-- name: GetAccountByEmail :one
SELECT * FROM accounts WHERE email_key = ?;

-- name: GetAccount :one
SELECT * FROM accounts WHERE id = ?;
