-- +goose Up
CREATE TABLE removals_new (
  kind TEXT NOT NULL CHECK (kind IN ('account', 'copy', 'session', 'password')),
  hash BLOB NOT NULL CHECK (length(hash) = 32),
  reason TEXT NOT NULL,
  removed_at INTEGER NOT NULL,
  PRIMARY KEY (kind, hash)
) STRICT;

INSERT INTO removals_new SELECT kind, hash, reason, removed_at FROM removals;
DROP TABLE removals;
ALTER TABLE removals_new RENAME TO removals;

-- +goose Down
DELETE FROM removals WHERE kind = 'copy';
