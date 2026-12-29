-- name: AddEmailLink :exec
INSERT INTO email_links (token_hash, account_id, kind, expires_at)
VALUES (?, ?, ?, ?);

-- name: GetEmailLink :one
SELECT sqlc.embed(accounts) FROM email_links
JOIN accounts ON accounts.id = email_links.account_id
WHERE email_links.token_hash = ? AND email_links.kind = ? AND email_links.expires_at > sqlc.arg(now);

-- name: UseEmailLink :execrows
UPDATE email_links SET used_at = sqlc.arg(used_at)
WHERE token_hash = sqlc.arg(token_hash) AND account_id = sqlc.arg(account_id) AND kind = sqlc.arg(kind) AND expires_at > sqlc.arg(now) AND used_at IS NULL;

-- name: DeleteEmailLinksOfKind :exec
DELETE FROM email_links WHERE account_id = ? AND kind = ?;

-- name: DeleteEmailLinks :exec
DELETE FROM email_links WHERE account_id = ?;

-- name: DeleteOldEmailLinks :exec
DELETE FROM email_links WHERE expires_at <= ?;
