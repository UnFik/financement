import { createNodeDriver } from '@/test/nodeDriver';
import { migrations } from '.';
import { runMigrations } from './runMigrations';

const oldData = `
  INSERT INTO wallets
    (id, name, type, currency, opening_balance, opening_date, created_at, updated_at)
    VALUES ('cash', 'Tunai', 'cash', 'IDR', 0, '2026-12-21', 1, 1);
  INSERT INTO records
    (id, type, amount, currency, wallet_id, local_date, time_zone, created_at, updated_at)
    VALUES ('adjustment', 'adjustment', -100, 'IDR', 'cash', '2026-12-21', 'Asia/Jakarta', 1, 1);
  INSERT INTO change_log (entity, entity_id, changed_at, value_before, value_after) VALUES
    ('record', 'adjustment', 1, NULL, '{"recorded_balance":500,"real_balance":400}'),
    ('record', 'adjustment', 2, '{"deleted_at":null}', '{"deleted_at":2}');`;

describe('adjustment balances', () => {
  it('PRD 4.4: moves the two balances of an old adjustment from the history to the record', async () => {
    const driver = createNodeDriver();
    await runMigrations(driver, migrations.slice(0, 1));
    await driver.execute(oldData);
    await runMigrations(driver, migrations);
    expect(await driver.all('SELECT id, recorded_balance, real_balance FROM records')).toEqual([
      { id: 'adjustment', recorded_balance: 500, real_balance: 400 },
    ]);
    await driver.close();
  });
});
