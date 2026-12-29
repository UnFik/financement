-- +goose Up
ALTER TABLE server_state ADD COLUMN restored_at INTEGER;
ALTER TABLE copies ADD COLUMN newer_number INTEGER;
ALTER TABLE copies ADD COLUMN newer_hash BLOB CHECK (length(newer_hash) = 32);

-- +goose Down
ALTER TABLE copies DROP COLUMN newer_hash;
ALTER TABLE copies DROP COLUMN newer_number;
ALTER TABLE server_state DROP COLUMN restored_at;
