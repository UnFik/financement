import { createNodeDriver } from '@/test/nodeDriver';
import { migrations } from '.';
import { runMigrations } from './runMigrations';

const add = (values: string) =>
  `INSERT INTO account
    (id, account_id, email, email_proved, session, end_reason, deletion_choice)
   VALUES (${values})`;

async function createAccountTable() {
  const driver = createNodeDriver();
  await runMigrations(driver, migrations);
  return driver;
}

describe('account table', () => {
  it('keeps the records of a phone without an account', async () => {
    const driver = createNodeDriver();
    await runMigrations(driver, migrations.slice(0, 3));
    await driver.run("INSERT INTO settings (key, value) VALUES ('introduction_complete', '1')");
    await runMigrations(driver, migrations);
    expect(await driver.all('SELECT * FROM settings')).toHaveLength(1);
    expect(await driver.first('SELECT * FROM account')).toBeNull();
  });

  it.each([
    "1, 'a', 'sari@example.com', 0, 's', NULL, NULL",
    "1, 'a', 'sari@example.com', 1, 's', NULL, 'delete'",
    "1, 'a', 'sari@example.com', 1, NULL, 'password_changed', NULL",
    "1, 'a', 'sari@example.com', 1, NULL, 'account_deleted', 'keep'",
  ])('SINK-11: accepts %s', async (values) => {
    const driver = await createAccountTable();
    await expect(driver.run(add(values))).resolves.toEqual({ changes: 1 });
    await expect(driver.run(add(values))).rejects.toThrow('UNIQUE');
  });

  it.each([
    "2, 'a', 'sari@example.com', 0, 's', NULL, NULL",
    "1, 'a', 'sari@example.com', 0, NULL, NULL, NULL",
    "1, 'a', 'sari@example.com', 0, 's', 'session_ended', NULL",
    "1, 'a', 'sari@example.com', 0, NULL, 'other', NULL",
    "1, 'a', 'sari@example.com', 0, NULL, 'session_ended', 'delete'",
    "1, 'a', 'sari@example.com', 0, 's', NULL, 'other'",
    "1, 'a', '', 0, 's', NULL, NULL",
  ])('SINK-13: refuses %s', async (values) => {
    const driver = await createAccountTable();
    await expect(driver.run(add(values))).rejects.toThrow('CHECK');
  });
});
