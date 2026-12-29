-- name: AddSend :one
INSERT INTO sends (account_id, phone_id, first_number, hashes, signature) VALUES (?, ?, ?, ?, ?) RETURNING id;

-- name: FindSend :one
SELECT id FROM sends WHERE account_id = ? AND phone_id = ? AND first_number = ? AND hashes = ?;

-- name: ListSends :many
SELECT id, phone_id, first_number, hashes, signature FROM sends WHERE account_id = sqlc.arg(account_id) AND id IN (sqlc.slice(ids));

-- name: AddChange :exec
INSERT INTO changes (account_id, place, send_id, change_id, item_id, phone_id, phone_number, key_number, header, box, box_hash)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);

-- name: RepairChange :exec
UPDATE changes SET place = sqlc.arg(new_place), box = sqlc.arg(box), resend_asked = 0
WHERE account_id = sqlc.arg(account_id) AND change_id = sqlc.arg(change_id);

-- name: ListChangesByID :many
SELECT place, change_id, phone_id, phone_number, header, box_hash, resend_asked FROM changes
WHERE account_id = sqlc.arg(account_id) AND change_id IN (sqlc.slice(ids));

-- name: ListChangesByNumber :many
SELECT change_id, phone_number, header, box_hash FROM changes
WHERE account_id = sqlc.arg(account_id) AND phone_id = sqlc.arg(phone_id) AND phone_number IN (sqlc.slice(numbers));

-- name: AddRemovedChange :exec
INSERT INTO removed_changes (account_id, change_id) VALUES (?, ?) ON CONFLICT DO NOTHING;

-- name: ListRemovedChanges :many
SELECT change_id FROM removed_changes WHERE account_id = sqlc.arg(account_id) AND change_id IN (sqlc.slice(ids));

-- name: EmptyBox :exec
UPDATE changes SET box = zeroblob(0), resend_asked = 0 WHERE account_id = ? AND change_id = ?;

-- name: SetLastNumber :exec
UPDATE phones SET last_number = ?, last_hash = ? WHERE account_id = ? AND phone_id = ?;

-- name: SetLastPlace :exec
UPDATE copies SET last_place = ? WHERE account_id = ?;

-- name: ListChangeSizes :many
SELECT CAST(length(header) + length(box) AS INTEGER) AS size FROM changes
WHERE account_id = sqlc.arg(account_id) AND place > sqlc.arg(after) ORDER BY place LIMIT sqlc.arg(count);

-- name: ListChanges :many
SELECT place, send_id, header, box, box_hash FROM changes
WHERE account_id = sqlc.arg(account_id) AND place > sqlc.arg(after) ORDER BY place LIMIT sqlc.arg(count);

-- name: CountNumbers :one
SELECT COUNT(*) FROM changes WHERE account_id = ? AND phone_id = ?;

-- name: ListNumbers :many
SELECT phone_number FROM changes WHERE account_id = ? AND phone_id = ? ORDER BY phone_number;

-- name: ListResendNumbers :many
SELECT phone_number FROM changes WHERE account_id = ? AND phone_id = ? AND resend_asked = 1 ORDER BY phone_number LIMIT ?;

-- name: AskResend :exec
UPDATE changes SET resend_asked = 1
WHERE changes.account_id = sqlc.arg(account_id) AND changes.place IN (sqlc.slice(places))
  AND NOT EXISTS (SELECT 1 FROM removed_changes WHERE removed_changes.account_id = changes.account_id AND removed_changes.change_id = changes.change_id);

-- name: DeleteChangesAbove :exec
DELETE FROM changes WHERE account_id = ? AND phone_id = ? AND phone_number > ?;
