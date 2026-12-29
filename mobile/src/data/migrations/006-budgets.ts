export const budgetTables = `
CREATE TABLE limits (
  id TEXT PRIMARY KEY NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories (id),
  period_start TEXT NOT NULL CHECK (period_start IS date(period_start)),
  tag TEXT NOT NULL,
  made_in TEXT NOT NULL CHECK (made_in IS date(made_in)),
  amount INTEGER NOT NULL CHECK (amount > 0),
  moves TEXT NOT NULL CHECK (json_valid(moves)),
  without TEXT NOT NULL CHECK (json_valid(without)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  UNIQUE (category_id, period_start, tag)
) STRICT;

CREATE TABLE limit_moves (
  id TEXT PRIMARY KEY NOT NULL,
  source_id TEXT NOT NULL REFERENCES limits (id),
  target_id TEXT NOT NULL REFERENCES limits (id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  bases TEXT NOT NULL CHECK (json_valid(bases)),
  over TEXT NOT NULL CHECK (json_valid(over)),
  instead_of TEXT NOT NULL CHECK (json_valid(instead_of)),
  turn INTEGER NOT NULL CHECK (turn >= 0),
  is_based_again INTEGER NOT NULL CHECK (is_based_again IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  CHECK (source_id <> target_id)
) STRICT;

CREATE INDEX limit_moves_by_source ON limit_moves (source_id);
CREATE INDEX limit_moves_by_target ON limit_moves (target_id);

CREATE TABLE start_day (
  id TEXT PRIMARY KEY NOT NULL CHECK (id = '8f8fbdc2-e7d4-8b27-9bd2-af06990f3493'),
  changes TEXT NOT NULL CHECK (json_valid(changes)),
  steps TEXT NOT NULL CHECK (json_valid(steps)),
  updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE refunds (
  id TEXT PRIMARY KEY NOT NULL,
  expense_id TEXT NOT NULL REFERENCES records (id),
  category_id TEXT REFERENCES categories (id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  local_date TEXT NOT NULL CHECK (local_date IS date(local_date)),
  time_zone TEXT NOT NULL,
  is_counted INTEGER NOT NULL DEFAULT 0 CHECK (is_counted IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER,
  deleted_date TEXT,
  CHECK ((deleted_at IS NULL) = (deleted_date IS NULL))
) STRICT;

CREATE INDEX refunds_by_expense ON refunds (expense_id);
CREATE INDEX refunds_by_date ON refunds (local_date) WHERE deleted_at IS NULL;

CREATE TABLE budget_warnings (
  id TEXT PRIMARY KEY NOT NULL,
  limit_id TEXT NOT NULL,
  threshold INTEGER NOT NULL CHECK (threshold IN (80, 100)),
  status TEXT NOT NULL CHECK (status IN ('given', 'not_sent')),
  reason TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (limit_id, threshold),
  CHECK ((status = 'not_sent') = (reason IS NOT NULL))
) STRICT;

DROP INDEX records_by_date;
DROP INDEX records_by_wallet;
DROP INDEX records_by_destination;
CREATE INDEX records_by_date ON records (local_date, created_at, deleted_at, type, amount, id);
CREATE INDEX records_by_wallet ON records (wallet_id, local_date, deleted_at, type, amount, id);
CREATE INDEX records_by_destination
  ON records (destination_wallet_id, local_date, deleted_at, amount, id)
  WHERE destination_wallet_id IS NOT NULL;

CREATE VIEW present_records AS
  SELECT * FROM records AS record
  WHERE deleted_at IS NULL
    OR EXISTS (SELECT 1 FROM refunds WHERE expense_id = record.id AND refunds.deleted_at IS NULL);

CREATE TABLE new_outbox (
  type TEXT NOT NULL CHECK (type IN (
    'wallet', 'category', 'record', 'favorite', 'phone',
    'limit', 'move', 'start_day', 'refund', 'warning'
  )),
  item_id TEXT NOT NULL,
  queued_at INTEGER NOT NULL,
  is_complete INTEGER NOT NULL DEFAULT 0 CHECK (is_complete IN (0, 1)),
  is_too_large INTEGER NOT NULL DEFAULT 0 CHECK (is_too_large IN (0, 1)),
  PRIMARY KEY (type, item_id)
) STRICT;
INSERT INTO new_outbox SELECT type, item_id, queued_at, is_complete, is_too_large FROM sync_outbox;
DROP TABLE sync_outbox;
ALTER TABLE new_outbox RENAME TO sync_outbox;

CREATE TABLE new_change_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity TEXT NOT NULL CHECK (entity IN (
    'wallet', 'category', 'record', 'favorite',
    'limit', 'move', 'start_day', 'refund'
  )),
  entity_id TEXT NOT NULL,
  changed_at INTEGER NOT NULL,
  value_before TEXT CHECK (json_valid(value_before)),
  value_after TEXT CHECK (json_valid(value_after)),
  entry_id TEXT,
  is_sent INTEGER NOT NULL DEFAULT 0 CHECK (is_sent IN (0, 1)),
  CHECK (value_before IS NOT NULL OR value_after IS NOT NULL)
) STRICT;
INSERT INTO new_change_log
  SELECT id, entity, entity_id, changed_at, value_before, value_after, entry_id, is_sent FROM change_log;
DELETE FROM sqlite_sequence WHERE name = 'new_change_log';
INSERT INTO sqlite_sequence (name, seq)
  SELECT 'new_change_log', seq FROM sqlite_sequence WHERE name = 'change_log';
DROP TABLE change_log;
ALTER TABLE new_change_log RENAME TO change_log;
CREATE INDEX change_log_by_entity ON change_log (entity, entity_id);
CREATE UNIQUE INDEX change_log_by_entry ON change_log (entry_id);
CREATE INDEX change_log_by_transfer
  ON change_log (json_extract(COALESCE(value_after, value_before), '$.transfer_id'))
  WHERE entity = 'record';
`;
