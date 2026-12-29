-- name: KeepPhoneList :exec
INSERT INTO phone_lists (copy_hash, number, entry_hash, written_at) VALUES (?, ?, ?, ?)
ON CONFLICT (copy_hash) DO UPDATE SET number = excluded.number, entry_hash = excluded.entry_hash, written_at = excluded.written_at
WHERE excluded.number > phone_lists.number;

-- name: GetPhoneList :one
SELECT * FROM phone_lists WHERE copy_hash = ?;

-- name: ListPhoneLists :many
SELECT * FROM phone_lists ORDER BY copy_hash;

-- name: DeleteOldPhoneLists :exec
DELETE FROM phone_lists WHERE written_at <= ?;
