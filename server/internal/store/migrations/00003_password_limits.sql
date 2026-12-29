-- +goose Up
CREATE TABLE password_limits (
  limit_key BLOB NOT NULL PRIMARY KEY CHECK (length(limit_key) = 32),
  failures INTEGER NOT NULL,
  last_failure_at INTEGER NOT NULL,
  blocked_until INTEGER
) STRICT;

-- +goose Down
DROP TABLE password_limits;
