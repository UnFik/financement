export const syncTables = `
CREATE TABLE sync_state (
  id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
  state TEXT NOT NULL CHECK (state IN (
    'signed_out', 'code_not_stored', 'locked', 'join_question', 'active', 'stopped',
    'copy_replaced', 'sign_in_again', 'update_needed', 'list_problem'
  )),
  copy_id TEXT,
  phone_id TEXT NOT NULL,
  phone_name TEXT NOT NULL CHECK (trim(phone_name) <> ''),
  sign_secret TEXT NOT NULL,
  box_secret TEXT NOT NULL,
  code TEXT,
  join_id TEXT,
  join_secret TEXT,
  session_check TEXT,
  is_joined INTEGER NOT NULL DEFAULT 0 CHECK (is_joined IN (0, 1)),
  generation TEXT,
  last_place INTEGER NOT NULL DEFAULT 0,
  next_number INTEGER NOT NULL DEFAULT 1,
  last_hash TEXT,
  synced_at INTEGER,
  CHECK (is_joined = 0 OR copy_id IS NOT NULL)
) STRICT;

CREATE TABLE sync_keys (
  number INTEGER PRIMARY KEY NOT NULL CHECK (number > 0),
  data_key TEXT NOT NULL
) STRICT;

CREATE TABLE sync_list (
  number INTEGER PRIMARY KEY NOT NULL CHECK (number > 0),
  entry TEXT NOT NULL,
  signature TEXT NOT NULL,
  code_signature TEXT
) STRICT;

CREATE TABLE sync_outbox (
  type TEXT NOT NULL CHECK (type IN ('wallet', 'category', 'record', 'favorite', 'phone')),
  item_id TEXT NOT NULL,
  queued_at INTEGER NOT NULL,
  is_complete INTEGER NOT NULL DEFAULT 0 CHECK (is_complete IN (0, 1)),
  is_too_large INTEGER NOT NULL DEFAULT 0 CHECK (is_too_large IN (0, 1)),
  PRIMARY KEY (type, item_id)
) STRICT;

CREATE TABLE sync_sent (
  number INTEGER PRIMARY KEY NOT NULL CHECK (number > 0),
  change_id TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  item_id TEXT NOT NULL,
  removes TEXT NOT NULL CHECK (json_valid(removes)),
  state TEXT NOT NULL CHECK (state IN ('ready', 'locked', 'confirmed')),
  content TEXT CHECK (json_valid(content)),
  header TEXT,
  box TEXT,
  box_hash TEXT,
  hash TEXT,
  send_first INTEGER REFERENCES sync_sends (first),
  confirmed_at INTEGER,
  CHECK ((state = 'ready') = (header IS NULL)),
  CHECK ((state = 'ready') = (content IS NOT NULL))
) STRICT;

CREATE INDEX sync_sent_waiting ON sync_sent (state) WHERE state <> 'confirmed';

CREATE TABLE sync_sends (
  first INTEGER PRIMARY KEY NOT NULL CHECK (first > 0),
  hashes TEXT NOT NULL,
  signature TEXT NOT NULL
) STRICT;

CREATE TABLE sync_chain (
  phone_id TEXT NOT NULL,
  number INTEGER NOT NULL CHECK (number > 0),
  change_id TEXT NOT NULL,
  previous TEXT NOT NULL,
  hash TEXT NOT NULL,
  is_on_server INTEGER NOT NULL DEFAULT 1 CHECK (is_on_server IN (0, 1)),
  PRIMARY KEY (phone_id, number)
) STRICT;

CREATE INDEX sync_chain_by_change ON sync_chain (change_id);

CREATE TABLE sync_versions (
  change_id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  item_id TEXT NOT NULL,
  phone_id TEXT NOT NULL,
  number INTEGER NOT NULL,
  place INTEGER,
  parents TEXT NOT NULL CHECK (json_valid(parents)),
  kind TEXT NOT NULL CHECK (kind IN ('kept', 'deleted', 'removed')),
  is_only_use INTEGER NOT NULL DEFAULT 0 CHECK (is_only_use IN (0, 1)),
  content TEXT CHECK (json_valid(content))
) STRICT;

CREATE INDEX sync_versions_by_item ON sync_versions (type, item_id);

CREATE TABLE sync_closed (
  change_id TEXT NOT NULL,
  closed_by TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('removal', 'note')),
  phone_id TEXT NOT NULL,
  PRIMARY KEY (change_id, closed_by)
) STRICT;

CREATE TABLE sync_ends (
  phone_id TEXT NOT NULL,
  number INTEGER NOT NULL,
  hash TEXT NOT NULL,
  closed_by TEXT NOT NULL,
  source_id TEXT NOT NULL,
  PRIMARY KEY (phone_id, number, closed_by)
) STRICT;

CREATE TABLE sync_phones (
  phone_id TEXT PRIMARY KEY NOT NULL,
  name TEXT,
  seen_number INTEGER NOT NULL DEFAULT 0,
  seen_since INTEGER
) STRICT;

CREATE TABLE sync_inbox (
  type TEXT NOT NULL,
  item_id TEXT NOT NULL,
  PRIMARY KEY (type, item_id)
) STRICT;

CREATE TABLE sync_problems (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('damaged', 'missing', 'fork', 'waiting', 'newer', 'too_large')),
  phone_id TEXT,
  number INTEGER,
  place INTEGER,
  type TEXT,
  item_id TEXT,
  kept TEXT CHECK (json_valid(kept)),
  found_at INTEGER NOT NULL
) STRICT;

CREATE TABLE sync_notices (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN (
    'phone_added', 'phone_removed', 'code_replaced', 'wallet_activated'
  )),
  subject_id TEXT,
  made_at INTEGER NOT NULL
) STRICT;

CREATE TABLE sync_sign_outs (
  session TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  address TEXT NOT NULL
) STRICT;

ALTER TABLE wallets ADD COLUMN shown_name TEXT;
ALTER TABLE categories ADD COLUMN shown_name TEXT;
ALTER TABLE favorites ADD COLUMN shown_name TEXT;
ALTER TABLE change_log ADD COLUMN is_sent INTEGER NOT NULL DEFAULT 0 CHECK (is_sent IN (0, 1));

CREATE INDEX change_log_by_transfer
  ON change_log (json_extract(COALESCE(value_after, value_before), '$.transfer_id'))
  WHERE entity = 'record';
`;
