-- +goose Up
CREATE TABLE removals (
  kind TEXT NOT NULL CHECK (kind IN ('account', 'session', 'password')),
  hash BLOB NOT NULL CHECK (length(hash) = 32),
  reason TEXT NOT NULL,
  removed_at INTEGER NOT NULL,
  PRIMARY KEY (kind, hash)
) STRICT;

-- +goose Down
DROP TABLE removals;
