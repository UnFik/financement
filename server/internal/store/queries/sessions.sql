-- name: AddSession :execrows
INSERT INTO sessions (token_hash, account_id, created_at, last_used_at)
SELECT sqlc.arg(token_hash), accounts.id, sqlc.arg(now), sqlc.arg(now)
FROM accounts
WHERE accounts.id = sqlc.arg(account_id) AND accounts.password_hash = sqlc.arg(password_hash);
