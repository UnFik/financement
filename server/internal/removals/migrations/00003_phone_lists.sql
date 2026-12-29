-- +goose Up
CREATE TABLE phone_lists (
  copy_hash BLOB NOT NULL PRIMARY KEY CHECK (length(copy_hash) = 32),
  number INTEGER NOT NULL,
  entry_hash BLOB NOT NULL CHECK (length(entry_hash) = 32),
  written_at INTEGER NOT NULL
) STRICT;

-- +goose Down
DROP TABLE phone_lists;
