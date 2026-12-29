-- name: AddCopy :execrows
INSERT INTO copies (account_id, copy_id, list_number, created_at) VALUES (?, ?, ?, ?)
ON CONFLICT DO NOTHING;

-- name: GetCopy :one
SELECT * FROM copies WHERE account_id = ?;

-- name: SetListNumber :exec
UPDATE copies SET list_number = ? WHERE account_id = ?;

-- name: AddListEntry :exec
INSERT INTO phone_list (account_id, number, entry, signature, code_signature, entry_hash) VALUES (?, ?, ?, ?, ?, ?);

-- name: ListEntries :many
SELECT number, entry, signature, code_signature, entry_hash FROM phone_list WHERE account_id = ? ORDER BY number;

-- name: AddPhone :exec
INSERT INTO phones (account_id, phone_id, sign_key, box_key) VALUES (?, ?, ?, ?);

-- name: ListPhones :many
SELECT * FROM phones WHERE account_id = ? AND removed_at IS NULL;

-- name: GetPhone :one
SELECT * FROM phones WHERE account_id = ? AND phone_id = ? AND removed_at IS NULL;

-- name: RemovePhone :exec
UPDATE phones SET removed_at = ? WHERE account_id = ? AND phone_id = ?;

-- name: HoldPhone :execrows
UPDATE phones SET held_until = ? WHERE account_id = ? AND phone_id = ? AND removed_at IS NULL;

-- name: AddKeyBox :exec
INSERT INTO key_boxes (account_id, key_number, receiver, box) VALUES (?, ?, ?, ?);

-- name: GetKeyBox :one
SELECT box FROM key_boxes WHERE account_id = ? AND key_number = ? AND receiver = ?;

-- name: DeleteKeyBoxes :exec
DELETE FROM key_boxes WHERE account_id = ? AND key_number <> ?;

-- name: DeleteKeyBox :exec
DELETE FROM key_boxes WHERE account_id = ? AND receiver = ?;

-- name: AddOldKey :exec
INSERT INTO old_keys (account_id, old_number, new_number, box) VALUES (?, ?, ?, ?);

-- name: ListOldKeys :many
SELECT old_number, new_number, box FROM old_keys WHERE account_id = ? ORDER BY old_number;

-- name: AddJoin :exec
INSERT INTO joins (account_id, id, phone_id, sign_key, box_key, expires_at) VALUES (?, ?, ?, ?, ?, ?);

-- name: GetJoin :one
SELECT * FROM joins WHERE account_id = ? AND id = ?;

-- name: UseJoin :exec
UPDATE joins SET used_at = ?, list_number = ?, approval = ? WHERE account_id = ? AND id = ?;

-- name: DeleteOldJoins :exec
DELETE FROM joins WHERE expires_at <= ?;

-- name: ListCopies :many
SELECT copies.account_id, copies.copy_id, copies.list_number, phone_list.entry_hash
FROM copies LEFT JOIN phone_list ON phone_list.account_id = copies.account_id AND phone_list.number = copies.list_number;

-- name: SetNewerList :exec
UPDATE copies SET newer_number = ?, newer_hash = ? WHERE account_id = ?;

-- name: DeleteCopy :exec
DELETE FROM copies WHERE account_id = ?;

-- name: DeleteAllKeyBoxes :exec
DELETE FROM key_boxes WHERE account_id = ?;

-- name: DeleteOldKeys :exec
DELETE FROM old_keys WHERE account_id = ?;

-- name: LowerLastNumber :exec
UPDATE phones SET last_number = sqlc.arg(number), last_hash = sqlc.arg(hash)
WHERE account_id = sqlc.arg(account_id) AND phone_id = sqlc.arg(phone_id) AND last_number > sqlc.arg(number);
