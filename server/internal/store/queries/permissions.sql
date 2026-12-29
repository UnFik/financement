-- name: AddPermission :execrows
INSERT INTO permissions (token_hash, account_id, session_hash, purpose, phone_id, expires_at)
SELECT sqlc.arg(token_hash), sessions.account_id, sessions.token_hash, sqlc.arg(purpose), sqlc.arg(phone_id), sqlc.arg(expires_at)
FROM sessions JOIN accounts ON accounts.id = sessions.account_id
WHERE sessions.token_hash = sqlc.arg(session_hash) AND sessions.account_id = sqlc.arg(account_id)
  AND accounts.password_hash = sqlc.arg(password_hash);

-- name: UsePermission :one
UPDATE permissions SET used_at = sqlc.arg(used_at)
WHERE token_hash = sqlc.arg(token_hash) AND account_id = sqlc.arg(account_id) AND session_hash = sqlc.arg(session_hash)
  AND purpose = sqlc.arg(purpose) AND expires_at > sqlc.arg(now) AND used_at IS NULL
RETURNING phone_id;

-- name: DeleteOldPermissions :exec
DELETE FROM permissions WHERE expires_at <= ?;
