-- name: AddSession :execrows
INSERT INTO sessions (token_hash, account_id, created_at, last_used_at)
SELECT sqlc.arg(token_hash), accounts.id, sqlc.arg(now), sqlc.arg(now)
FROM accounts
WHERE accounts.id = sqlc.arg(account_id) AND accounts.password_hash = sqlc.arg(password_hash);

-- name: GetSession :one
SELECT sessions.account_id, sessions.last_used_at, phones.phone_id FROM sessions
LEFT JOIN phones ON phones.account_id = sessions.account_id AND phones.phone_id = sessions.phone_id AND phones.removed_at IS NULL
WHERE sessions.token_hash = ?;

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

-- name: ConnectSession :exec
UPDATE sessions SET phone_id = ? WHERE token_hash = ? AND account_id = ?;

-- name: ListPhoneSessions :many
SELECT token_hash FROM sessions WHERE account_id = ? AND phone_id = ?;

-- name: DisconnectSessions :exec
UPDATE sessions SET phone_id = NULL WHERE account_id = ?;
