-- name: AddRemoval :exec
INSERT INTO removals (kind, hash, reason, removed_at)
VALUES (?, ?, ?, ?)
ON CONFLICT (kind, hash) DO UPDATE SET removed_at = excluded.removed_at
WHERE excluded.kind = 'password' AND excluded.removed_at > removals.removed_at;

-- name: GetRemoval :one
SELECT * FROM removals WHERE kind = ? AND hash = ?;

-- name: ListRemovals :many
SELECT * FROM removals ORDER BY kind, hash;

-- name: DeleteOldRemovals :exec
DELETE FROM removals WHERE removed_at <= ?;
