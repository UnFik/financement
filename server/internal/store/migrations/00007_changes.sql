-- +goose Up
CREATE TABLE sends (
  id INTEGER NOT NULL PRIMARY KEY,
  account_id BLOB NOT NULL REFERENCES copies (account_id) ON DELETE CASCADE,
  phone_id BLOB NOT NULL CHECK (length(phone_id) = 16),
  first_number INTEGER NOT NULL,
  hashes BLOB NOT NULL,
  signature BLOB NOT NULL CHECK (length(signature) = 64)
) STRICT;

CREATE INDEX sends_first ON sends (account_id, phone_id, first_number);

CREATE TABLE changes (
  account_id BLOB NOT NULL REFERENCES copies (account_id) ON DELETE CASCADE,
  place INTEGER NOT NULL,
  send_id INTEGER NOT NULL REFERENCES sends (id),
  change_id BLOB NOT NULL CHECK (length(change_id) = 16),
  item_id BLOB NOT NULL CHECK (length(item_id) = 32),
  phone_id BLOB NOT NULL CHECK (length(phone_id) = 16),
  phone_number INTEGER NOT NULL,
  key_number INTEGER NOT NULL,
  header BLOB NOT NULL,
  box BLOB NOT NULL,
  box_hash BLOB NOT NULL CHECK (length(box_hash) = 32),
  resend_asked INTEGER NOT NULL DEFAULT 0,
  UNIQUE (account_id, place),
  UNIQUE (account_id, change_id),
  UNIQUE (account_id, phone_id, phone_number)
) STRICT;

CREATE INDEX changes_send ON changes (send_id);
CREATE INDEX changes_resend ON changes (account_id, phone_id, phone_number) WHERE resend_asked = 1;

CREATE TABLE removed_changes (
  account_id BLOB NOT NULL REFERENCES copies (account_id) ON DELETE CASCADE,
  change_id BLOB NOT NULL CHECK (length(change_id) = 16),
  PRIMARY KEY (account_id, change_id)
) STRICT, WITHOUT ROWID;

-- +goose Down
DROP TABLE removed_changes;
DROP TABLE changes;
DROP TABLE sends;
