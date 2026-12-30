import { mustSync, createPhone, startSync, startTeam } from '@/test/sync/phones';
import { getJoinQuestion } from './join';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

it('SINK-7: counts a payment that does not count as a record on the phone', async () => {
  const first = await createPhone('HP A');
  await first.spend(await first.addWallet('Tunai', 100_000), 'Kopi', 10_000);
  const credentials = await team.signUp(first);
  const code = await startSync(first);
  await mustSync(first);

  const second = await createPhone('HP B');
  const record = await second.spend(await second.addWallet('Tunai', 50_000), 'Sewa', 5_000);
  await team.join(second, credentials, code);
  await mustSync(second);
  await second.context.database.run(
    `INSERT INTO bills (id, terms, made_category, created_at, updated_at)
     VALUES ('bill', '[{"from":"2026-12","first":"2026-12","day":20,"kind":"monthly","name":"Sewa","is_changing":false,"amount":100,"category_id":null,"adds_to_limit":false,"reminder":null}]', 0, 1, 1)`,
  );
  await second.context.database.run(
    `INSERT INTO bill_payments (id, bill_id, due_key, record_id, known, created_at, is_counted)
     VALUES ('payment', 'bill', '2026-12', ?, '[]', 1, 0)`,
    [record],
  );

  expect(await getJoinQuestion(second.context)).toEqual({ onPhone: 1, inAccount: 1 });
});
