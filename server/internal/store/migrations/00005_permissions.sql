-- +goose Up
CREATE TABLE permissions (
  token_hash BLOB NOT NULL PRIMARY KEY CHECK (length(token_hash) = 32),
  account_id BLOB NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  session_hash BLOB NOT NULL REFERENCES sessions (token_hash) ON DELETE CASCADE,
  purpose TEXT NOT NULL,
  phone_id BLOB,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
) STRICT;

CREATE INDEX permissions_account ON permissions (account_id);
CREATE INDEX permissions_session ON permissions (session_hash);

-- +goose Down
DROP TABLE permissions;
