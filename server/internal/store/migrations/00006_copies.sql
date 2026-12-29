-- +goose Up
CREATE TABLE copies (
  account_id BLOB NOT NULL PRIMARY KEY REFERENCES accounts (id) ON DELETE CASCADE,
  copy_id BLOB NOT NULL UNIQUE CHECK (length(copy_id) = 16),
  last_place INTEGER NOT NULL DEFAULT 0,
  list_number INTEGER NOT NULL,
  created_at INTEGER NOT NULL
) STRICT;

CREATE TABLE phone_list (
  account_id BLOB NOT NULL REFERENCES copies (account_id) ON DELETE CASCADE,
  number INTEGER NOT NULL,
  entry BLOB NOT NULL,
  signature BLOB NOT NULL CHECK (length(signature) = 64),
  code_signature BLOB CHECK (length(code_signature) = 64),
  entry_hash BLOB NOT NULL CHECK (length(entry_hash) = 32),
  PRIMARY KEY (account_id, number)
) STRICT;

CREATE TABLE phones (
  account_id BLOB NOT NULL REFERENCES copies (account_id) ON DELETE CASCADE,
  phone_id BLOB NOT NULL CHECK (length(phone_id) = 16),
  sign_key BLOB NOT NULL CHECK (length(sign_key) = 32),
  box_key BLOB NOT NULL CHECK (length(box_key) = 32),
  last_number INTEGER NOT NULL DEFAULT 0,
  last_hash BLOB NOT NULL DEFAULT (zeroblob(32)) CHECK (length(last_hash) = 32),
  held_until INTEGER NOT NULL DEFAULT 0,
  removed_at INTEGER,
  PRIMARY KEY (account_id, phone_id)
) STRICT;

CREATE TABLE key_boxes (
  account_id BLOB NOT NULL REFERENCES copies (account_id) ON DELETE CASCADE,
  key_number INTEGER NOT NULL,
  receiver BLOB NOT NULL CHECK (length(receiver) = 16),
  box BLOB NOT NULL CHECK (length(box) = 92),
  PRIMARY KEY (account_id, key_number, receiver)
) STRICT;

CREATE TABLE old_keys (
  account_id BLOB NOT NULL REFERENCES copies (account_id) ON DELETE CASCADE,
  old_number INTEGER NOT NULL,
  new_number INTEGER NOT NULL,
  box BLOB NOT NULL CHECK (length(box) = 60),
  PRIMARY KEY (account_id, old_number)
) STRICT;

CREATE TABLE joins (
  account_id BLOB NOT NULL REFERENCES copies (account_id) ON DELETE CASCADE,
  id BLOB NOT NULL CHECK (length(id) = 16),
  phone_id BLOB NOT NULL CHECK (length(phone_id) = 16),
  sign_key BLOB NOT NULL CHECK (length(sign_key) = 32),
  box_key BLOB NOT NULL CHECK (length(box_key) = 32),
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  list_number INTEGER,
  approval BLOB CHECK (length(approval) = 32),
  PRIMARY KEY (account_id, id)
) STRICT;

CREATE INDEX sessions_phone ON sessions (account_id, phone_id);

-- +goose Down
DROP INDEX sessions_phone;
DROP TABLE joins;
DROP TABLE old_keys;
DROP TABLE key_boxes;
DROP TABLE phones;
DROP TABLE phone_list;
DROP TABLE copies;
