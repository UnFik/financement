import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createReport, load } from './product.mjs';

const { migrations } = await load('data/migrations/index');
const { readVersion, runMigrations } = await load('data/migrations/runMigrations');
const { builtInCategories } = await load('data/categories/builtInCategories');
const { createNodeDriver } = await load('test/nodeDriver');

const source = readFileSync(new URL('migration-006.sql', import.meta.url), 'utf8');
const statements = source.split(/;\s*\n/).map((it) => it.trim()).filter(Boolean);
const stage2 = migrations.slice(0, 5);
const newTables = ['limits', 'limit_moves', 'start_day', 'refunds', 'budget_warnings'];
const report = createReport('migration 006');

const dump = async (driver) => {
  const tables = await driver.all("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name");
  const rows = {};
  for (const { name } of tables) rows[name] = await driver.all(`SELECT * FROM ${name} ORDER BY rowid`);
  return rows;
};
const indexes = async (driver) =>
  (await driver.all("SELECT name FROM sqlite_schema WHERE type = 'index' AND sql IS NOT NULL ORDER BY name"))
    .map(({ name }) => name);

async function addStage1(driver) {
  await driver.execute(`
    INSERT INTO wallets (id, name, type, currency, opening_balance, opening_date, created_at, updated_at)
      VALUES ('cash', 'Tunai', 'cash', 'IDR', 50000, '2026-12-01', 1, 1),
             ('bank', 'Tabungan', 'bank', 'IDR', 900000, '2026-12-01', 2, 2);
    INSERT INTO categories (id, type, name, icon, position, created_at, updated_at)
      VALUES ('own', 'expense', 'Olahraga', 'sport', 20, 1, 1);
    INSERT INTO favorites (id, record_type, name, created_at, updated_at, last_used_at)
      VALUES ('coffee', 'expense', 'Kopi', 1, 1, 1);
    INSERT INTO settings (key, value) VALUES ('introduction', 'done');`);
  for (const [position, { type, key }] of builtInCategories.entries()) {
    await driver.run(
      `INSERT INTO categories (id, type, built_in_key, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, 1)`,
      [randomUUID(), type, key, position],
    );
  }
  await driver.execute(`
    INSERT INTO records
      (id, type, name, amount, currency, wallet_id, destination_wallet_id, category_id, transfer_id,
       local_date, time_zone, created_at, updated_at, deleted_at, deleted_date)
      VALUES
      ('sport', 'expense', 'Kolam renang', 10000, 'IDR', 'cash', NULL, 'own', NULL,
       '2026-12-21', 'Asia/Jakarta', 1, 1, NULL, NULL),
      ('transfer', 'transfer', 'Tarik tunai', 20000, 'IDR', 'bank', 'cash', NULL, NULL,
       '2026-12-21', 'Asia/Jakarta', 2, 2, NULL, NULL),
      ('fee', 'expense', NULL, 2500, 'IDR', 'bank', NULL, 'own', 'transfer',
       '2026-12-21', 'Asia/Jakarta', 2, 2, NULL, NULL),
      ('gone', 'expense', 'Parkir', 500, 'IDR', 'cash', NULL, 'own', NULL,
       '2026-12-21', 'Asia/Jakarta', 2, 2, 3, '2026-12-22'),
      ('split', 'expense', 'Belanja', 30000, 'IDR', 'cash', NULL, NULL, NULL,
       '2026-12-21', 'Asia/Jakarta', 3, 3, NULL, NULL);
    INSERT INTO record_parts (record_id, category_id, amount, position) VALUES ('split', 'own', 30000, 1);
    INSERT INTO change_log (id, entity, entity_id, changed_at, value_before, value_after) VALUES
      (3, 'record', 'sport', 1, NULL, '{"id":"sport","transfer_id":null}'),
      (7, 'record', 'fee', 2, NULL, '{"id":"fee","transfer_id":"transfer"}'),
      (9, 'wallet', 'cash', 2, '{"name":"Uang"}', '{"name":"Tunai"}'),
      (12, 'favorite', 'coffee', 2, '{"name":"Kopi"}', NULL);
    DELETE FROM change_log WHERE id = 12;`);
}

const addStage2 = (driver) => driver.execute(`
  INSERT INTO account (id, account_id, email, email_proved, session)
    VALUES (1, 'account', 'contoh@example.com', 1, 'sample-session');
  INSERT INTO sync_state (id, state, copy_id, phone_id, phone_name, sign_secret, box_secret, code, is_joined)
    VALUES (1, 'active', 'copy', 'phone-a', 'HP A', 'sample', 'sample', 'sample', 1);
  INSERT INTO sync_outbox (type, item_id, queued_at, is_complete, is_too_large)
    VALUES ('record', 'sport', 5, 0, 0), ('wallet', 'cash', 6, 1, 0), ('record', 'split', 7, 0, 1);
  INSERT INTO sync_versions (change_id, type, item_id, phone_id, number, place, parents, kind, content)
    VALUES ('one', 'record', 'sport', 'phone-a', 1, 4, '[]', 'kept', '{"amount":10000}'),
           ('two', 'record', 'sport', 'phone-b', 1, 5, '[]', 'kept', '{"amount":12000}');
  UPDATE change_log SET entry_id = 'entry-3', is_sent = 1 WHERE id = 3;
  UPDATE change_log SET entry_id = 'entry-9' WHERE id = 9;`);

const samples = {
  'stage 1': async (driver) => {
    await runMigrations(driver, migrations.slice(0, 2));
    await addStage1(driver);
  },
  'stage 2': async (driver) => {
    await runMigrations(driver, migrations.slice(0, 4));
    await addStage1(driver);
    await runMigrations(driver, stage2);
    await addStage2(driver);
  },
  empty: async () => undefined,
};

async function prepared(name) {
  const driver = createNodeDriver(new DatabaseSync(':memory:'));
  await samples[name](driver);
  return driver;
}

async function check(name, sql, target = report) {
  const driver = await prepared(name);
  await runMigrations(driver, stage2);
  const before = await dump(driver);
  const oldIndexes = await indexes(driver);
  await runMigrations(driver, [...stage2, sql]);
  const after = await dump(driver);
  for (const [table, rows] of Object.entries(before)) {
    if (table === 'sqlite_sequence') continue;
    target.same(`${name}: ${table} is the same`, after[table], rows);
  }
  for (const table of newTables) target.same(`${name}: ${table} is empty`, after[table], []);
  target.same(`${name}: sequence`, after.sqlite_sequence, before.sqlite_sequence);
  const now = await indexes(driver);
  target.same(`${name}: old indexes`, oldIndexes.filter((it) => !now.includes(it)), []);
  target.same(`${name}: no table with a temporary name`, Object.keys(after).filter((it) => it.startsWith('new_')), []);
  target.same(`${name}: version`, await readVersion(driver), 6);
  target.same(`${name}: whole file`, await driver.all('PRAGMA integrity_check'), [{ integrity_check: 'ok' }]);
  await driver.execute(`INSERT INTO change_log (entity, entity_id, changed_at, value_after)
    VALUES ('limit', 'sample', 9, '{}')`);
  const last = before.sqlite_sequence.find((it) => it.name === 'change_log')?.seq ?? 0;
  target.same(`${name}: the next number`, await driver.first('SELECT MAX(id) AS id FROM change_log'), { id: last + 1 });
  for (const type of ['limit', 'move', 'start_day', 'refund', 'warning']) {
    await driver.run('INSERT INTO sync_outbox (type, item_id, queued_at) VALUES (?, ?, 1)', [type, 'sample']);
  }
  if (name === 'stage 2') {
    target.same(`${name}: three unsent changes`, before.sync_outbox.length, 3);
    target.same(`${name}: the open decision`, after.sync_versions.length, 2);
  }
  await driver.close();
}

async function stopAt(name, count, target = report, change = (it) => it) {
  const driver = await prepared(name);
  await runMigrations(driver, stage2);
  const before = await dump(driver);
  const stopped = change({
    ...driver,
    execute: async (sql) => {
      if (sql !== source) return driver.execute(sql);
      for (const statement of statements.slice(0, count)) await driver.execute(statement);
      throw new Error('disk I/O error');
    },
  });
  const error = await runMigrations(stopped, [...stage2, source]).then(() => 'none', (it) => it.code ?? it.message);
  target.same(`${name}: stop after ${count}: error`, error, 'migration_failed');
  target.same(`${name}: stop after ${count}: nothing changed`, await dump(driver), before);
  target.same(`${name}: stop after ${count}: version`, await readVersion(driver), 5);
  await runMigrations(driver, [...stage2, source]).catch(() => undefined);
  const after = await dump(driver);
  target.same(`${name}: stop after ${count}: completes`, await readVersion(driver), 6);
  target.same(`${name}: stop after ${count}: queue`, after.sync_outbox, before.sync_outbox);
  target.same(`${name}: stop after ${count}: history`, after.change_log, before.change_log);
  await driver.close();
}

const failures = async (run) => {
  let count = 0;
  await run({ same: (_, actual, expected) => { if (JSON.stringify(actual) !== JSON.stringify(expected)) count += 1; } });
  return count;
};

for (const name of Object.keys(samples)) {
  await check(name, source);
  for (let count = 0; count <= statements.length; count += 1) await stopAt(name, count);
}

const present = await prepared('stage 2');
await runMigrations(present, [...stage2, source]);
await present.execute(`INSERT INTO refunds
  (id, expense_id, amount, local_date, time_zone, created_at, updated_at)
  VALUES ('back', 'gone', 200, '2026-12-22', 'Asia/Jakarta', 4, 4)`);
const ids = async () => (await present.all('SELECT id FROM present_records ORDER BY id')).map(({ id }) => id);
report.same('a deleted expense with a kept refund is present', await ids(), ['fee', 'gone', 'split', 'sport', 'transfer']);
await present.execute("UPDATE refunds SET deleted_at = 5, deleted_date = '2026-12-23'");
report.same('it is not present after the deletion of its refund', await ids(), ['fee', 'split', 'sport', 'transfer']);

const withoutSequence = source.replace(/DELETE FROM sqlite_sequence[\s\S]*?name = 'change_log';\n/, '');
const withoutTransaction = (driver) => ({
  ...driver,
  execute: (sql) => (/^(BEGIN|ROLLBACK|COMMIT)/.test(sql) ? Promise.resolve() : driver.execute(sql)),
});
report.end({
  'the last number of the history is not copied': await failures((it) => check('stage 2', withoutSequence, it)),
  'no transaction': await failures((it) => stopAt('stage 2', 20, it, withoutTransaction)),
});
console.log(`${statements.length} statements, a stop after each of them, on ${Object.keys(samples).length} samples`);
