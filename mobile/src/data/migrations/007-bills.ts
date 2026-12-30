export const billTables = `
CREATE TABLE bills (
  id TEXT PRIMARY KEY NOT NULL,
  terms TEXT NOT NULL CHECK (json_valid(terms)),
  payments INTEGER CHECK (payments > 0),
  made_category INTEGER NOT NULL CHECK (made_category IN (0, 1)),
  stopped_from TEXT CHECK (stopped_from IS date(stopped_from)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE bill_dues (
  id TEXT PRIMARY KEY NOT NULL,
  bill_id TEXT NOT NULL REFERENCES bills (id),
  due_key TEXT NOT NULL CHECK (due_key IS strftime('%Y-%m', due_key || '-01')),
  changes TEXT NOT NULL CHECK (json_valid(changes)),
  is_skipped INTEGER NOT NULL CHECK (is_skipped IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (bill_id, due_key)
) STRICT;

CREATE TABLE bill_payments (
  id TEXT PRIMARY KEY NOT NULL,
  bill_id TEXT NOT NULL REFERENCES bills (id),
  due_key TEXT NOT NULL CHECK (due_key IS strftime('%Y-%m', due_key || '-01')),
  record_id TEXT NOT NULL REFERENCES records (id),
  total INTEGER CHECK (total > 0),
  known TEXT NOT NULL CHECK (json_valid(known)),
  created_at INTEGER NOT NULL,
  is_counted INTEGER NOT NULL DEFAULT 0 CHECK (is_counted IN (0, 1)),
  due_date TEXT CHECK (due_date IS date(due_date))
) STRICT;

CREATE INDEX bill_payments_by_due ON bill_payments (bill_id, due_key);
CREATE UNIQUE INDEX bill_payments_by_record ON bill_payments (record_id);
CREATE INDEX bill_payments_by_due_date ON bill_payments (due_date);

CREATE TABLE routines (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'transfer')),
  terms TEXT NOT NULL CHECK (json_valid(terms)),
  time_zone TEXT NOT NULL,
  stopped_on TEXT CHECK (stopped_on IS date(stopped_on)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE routine_periods (
  id TEXT PRIMARY KEY NOT NULL,
  routine_id TEXT NOT NULL REFERENCES routines (id),
  period_key TEXT NOT NULL CHECK (period_key IS strftime('%Y-%m', period_key || '-01')),
  is_skipped INTEGER NOT NULL CHECK (is_skipped IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (routine_id, period_key)
) STRICT;

ALTER TABLE categories
  ADD COLUMN auto_archived INTEGER NOT NULL DEFAULT 0 CHECK (auto_archived IN (0, 1));

CREATE TABLE new_outbox (
  type TEXT NOT NULL,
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
  entity TEXT NOT NULL,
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
DROP VIEW present_records;
CREATE VIEW listed_records AS
  SELECT * FROM records AS record
  WHERE deleted_at IS NULL
    OR EXISTS (SELECT 1 FROM refunds WHERE expense_id = record.id AND refunds.deleted_at IS NULL);
CREATE INDEX bill_payments_not_counted ON bill_payments (record_id) WHERE is_counted = 0;
CREATE VIEW present_records AS
  SELECT * FROM listed_records AS record
  WHERE NOT EXISTS (
      SELECT 1 FROM bill_payments WHERE record_id = record.id AND is_counted = 0
    )
    AND NOT EXISTS (
      SELECT 1 FROM bill_payments WHERE record_id = record.transfer_id AND is_counted = 0
    );
`;
