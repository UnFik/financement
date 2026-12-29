-- name: GetPasswordLimit :one
SELECT * FROM password_limits WHERE limit_key = ?;

-- name: SetPasswordLimit :exec
INSERT INTO password_limits (limit_key, failures, last_failure_at, blocked_until)
VALUES (?, ?, ?, ?)
ON CONFLICT (limit_key) DO UPDATE SET
  failures = excluded.failures,
  last_failure_at = excluded.last_failure_at,
  blocked_until = excluded.blocked_until;

-- name: DeletePasswordLimit :exec
DELETE FROM password_limits WHERE limit_key = ?;

-- name: DeleteOldPasswordLimits :exec
DELETE FROM password_limits WHERE last_failure_at <= ?;
