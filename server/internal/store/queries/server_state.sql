-- name: GetGeneration :one
SELECT generation FROM server_state WHERE id = 1;

-- name: GetRestoreTime :one
SELECT restored_at FROM server_state WHERE id = 1;

-- name: StartNewGeneration :exec
UPDATE server_state SET generation = randomblob(16), restored_at = ? WHERE id = 1;

-- name: CountRestored :one
SELECT (SELECT COUNT(*) FROM accounts) AS accounts, (SELECT COUNT(*) FROM copies) AS copies, (SELECT COUNT(*) FROM changes) AS changes;
