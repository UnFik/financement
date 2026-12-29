-- name: AddSession :execrows
INSERT INTO sessions (token_hash, account_id, created_at, last_used_at)
SELECT sqlc.arg(token_hash), accounts.id, sqlc.arg(now), sqlc.arg(now)
FROM accounts
WHERE accounts.id = sqlc.arg(account_id) AND accounts.password_hash = sqlc.arg(password_hash);

-- name: GetSession :one
SELECT account_id, last_used_at FROM sessions WHERE token_hash = ?;

-- name: UseSession :exec
UPDATE sessions SET last_used_at = sqlc.arg(now)
WHERE token_hash = sqlc.arg(token_hash) AND account_id = sqlc.arg(account_id) AND last_used_at <= sqlc.arg(written_until);

-- name: ListSessions :many
SELECT token_hash FROM sessions WHERE account_id = ?;

-- name: EndSession :exec
DELETE FROM sessions WHERE token_hash = ? AND account_id = ?;

-- name: EndSessions :exec
DELETE FROM sessions WHERE account_id = ?;

-- name: EndRemovedSession :exec
DELETE FROM sessions WHERE token_hash = ?;

-- name: EndUnusedSessions :exec
DELETE FROM sessions WHERE last_used_at <= ?;
