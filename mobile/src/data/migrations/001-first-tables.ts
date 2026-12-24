export const firstTables = `
CREATE TABLE wallets (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (trim(name) <> ''),
  type TEXT NOT NULL CHECK (type IN ('cash', 'bank', 'digital', 'credit_card')),
  currency TEXT NOT NULL,
  opening_balance INTEGER NOT NULL,
  opening_date TEXT NOT NULL CHECK (opening_date IS date(opening_date)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  archived_at INTEGER,
  UNIQUE (id, currency)
) STRICT;

CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  built_in_key TEXT,
  name TEXT CHECK (trim(name) <> ''),
  icon TEXT CHECK (trim(icon) <> ''),
  position INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  archived_at INTEGER,
  CHECK (built_in_key IS NOT NULL OR (name IS NOT NULL AND icon IS NOT NULL)),
  UNIQUE (id, type),
  UNIQUE (type, built_in_key)
) STRICT;

CREATE TABLE records (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income', 'transfer', 'adjustment')),
  name TEXT CHECK (trim(name) <> ''),
  amount INTEGER NOT NULL CHECK (amount > 0 OR (type = 'adjustment' AND amount < 0)),
  currency TEXT NOT NULL,
  wallet_id TEXT NOT NULL,
  destination_wallet_id TEXT,
  category_id TEXT,
  transfer_id TEXT REFERENCES records (id) ON DELETE CASCADE,
  local_date TEXT NOT NULL CHECK (local_date IS date(local_date)),
  time_zone TEXT NOT NULL CHECK (time_zone <> ''),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  deleted_date TEXT CHECK (deleted_date IS date(deleted_date)),
  CHECK ((type = 'transfer') = (destination_wallet_id IS NOT NULL)),
  CHECK (destination_wallet_id <> wallet_id),
  CHECK (type <> 'income' OR category_id IS NOT NULL),
  CHECK (type IN ('expense', 'income') OR category_id IS NULL),
  CHECK (transfer_id IS NULL OR (type = 'expense' AND category_id IS NOT NULL)),
  CHECK ((name IS NULL) = (type = 'adjustment' OR transfer_id IS NOT NULL)),
  CHECK ((deleted_at IS NULL) = (deleted_date IS NULL)),
  UNIQUE (id, type),
  FOREIGN KEY (wallet_id, currency) REFERENCES wallets (id, currency),
  FOREIGN KEY (destination_wallet_id, currency) REFERENCES wallets (id, currency),
  FOREIGN KEY (category_id, type) REFERENCES categories (id, type)
) STRICT;

CREATE INDEX records_by_date ON records (local_date, created_at) WHERE deleted_at IS NULL;
CREATE INDEX records_by_wallet ON records (wallet_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX records_by_destination ON records (destination_wallet_id, local_date)
  WHERE deleted_at IS NULL AND destination_wallet_id IS NOT NULL;
CREATE INDEX records_by_category ON records (category_id, local_date) WHERE deleted_at IS NULL;
CREATE INDEX records_in_trash ON records (deleted_date) WHERE deleted_at IS NOT NULL;
CREATE UNIQUE INDEX one_fee_for_a_transfer ON records (transfer_id) WHERE transfer_id IS NOT NULL;

CREATE TABLE record_parts (
  record_id TEXT NOT NULL,
  record_type TEXT NOT NULL DEFAULT 'expense' CHECK (record_type = 'expense'),
  category_id TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  position INTEGER NOT NULL,
  PRIMARY KEY (record_id, category_id),
  FOREIGN KEY (record_id, record_type) REFERENCES records (id, type) ON DELETE CASCADE,
  FOREIGN KEY (category_id, record_type) REFERENCES categories (id, type)
) STRICT;

CREATE INDEX record_parts_by_category ON record_parts (category_id);

CREATE TABLE favorites (
  id TEXT PRIMARY KEY NOT NULL,
  record_type TEXT NOT NULL CHECK (record_type IN ('expense', 'income', 'transfer')),
  name TEXT NOT NULL CHECK (trim(name) <> ''),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL
) STRICT;

CREATE INDEX favorites_by_type ON favorites (record_type, last_used_at);

CREATE TABLE settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
) STRICT;

CREATE TABLE change_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity TEXT NOT NULL CHECK (entity IN ('wallet', 'category', 'record', 'favorite')),
  entity_id TEXT NOT NULL,
  changed_at INTEGER NOT NULL,
  value_before TEXT CHECK (json_valid(value_before)),
  value_after TEXT CHECK (json_valid(value_after)),
  CHECK (value_before IS NOT NULL OR value_after IS NOT NULL)
) STRICT;

CREATE INDEX change_log_by_entity ON change_log (entity, entity_id);
`;
