export const accountTable = `
CREATE TABLE account (
  id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
  account_id TEXT NOT NULL CHECK (account_id <> ''),
  email TEXT NOT NULL CHECK (email <> ''),
  email_proved INTEGER NOT NULL CHECK (email_proved IN (0, 1)),
  session TEXT CHECK (session <> ''),
  end_reason TEXT CHECK (end_reason IN (
    'session_ended', 'password_changed', 'signed_out_everywhere', 'phone_removed',
    'account_deleted'
  )),
  deletion_choice TEXT CHECK (deletion_choice IN ('keep', 'delete')),
  CHECK ((session IS NULL) = (end_reason IS NOT NULL)),
  CHECK (deletion_choice IS NULL OR session IS NOT NULL OR end_reason = 'account_deleted')
) STRICT;
`;
