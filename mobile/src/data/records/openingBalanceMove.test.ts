import type { EntryInput } from '@/data/types';
import { listHistory } from '@/data/records/history';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createRecordFixtures, type RecordFixtures } from './recordFixtures';
import { getRecord, saveRecord } from './recordRepository';

const today = parseLocalDate('2026-12-21');
const earlier = parseLocalDate('2026-12-19');

describe('a record from before the opening balance', () => {
  let data: TestData;
  let fixtures: RecordFixtures;
  const addWallet = (id: string, whole: number, values = {}) =>
    fixtures.addWallet(id, whole, { openingDate: today, ...values });
  const move = (input: EntryInput) =>
    saveRecord(data, { ...input, date: earlier, movesOpeningBalance: true });

  beforeEach(async () => {
    data = await createTestData();
    fixtures = await createRecordFixtures(data);
  });

  it('TGL-1: accepts the current day and refuses the next day', async () => {
    await addWallet('cash', 100_000);
    await saveRecord(data, fixtures.expense());
    const tomorrow = fixtures.expense({ id: 'later', date: parseLocalDate('2026-12-22') });
    await expect(saveRecord(data, tomorrow)).rejects.toHaveProperty('problems', {
      date: 'after_today',
    });
    expect(await getRecord(data, 'coffee')).not.toBeNull();
    expect(await getRecord(data, 'later')).toBeNull();
  });

  it('PRD 4.4: asks before it moves the opening balance, and saves nothing', async () => {
    await addWallet('cash', 100_000);
    const input = fixtures.expense({ amount: rupiah(25_500), date: earlier });
    await expect(saveRecord(data, input)).rejects.toMatchObject({
      code: 'date_before_opening_balance',
      message: 'date_before_opening_balance',
      wallets: [{ walletId: 'cash', openingDate: today }],
    });
    expect(await getRecord(data, 'coffee')).toBeNull();
    expect(await fixtures.wallet('cash')).toMatchObject({
      openingBalance: rupiah(100_000),
      openingDate: today,
    });
  });

  it('gives the problems of the input before the question', async () => {
    await addWallet('cash', 100_000);
    await expect(
      saveRecord(data, fixtures.expense({ name: '', date: earlier })),
    ).rejects.toHaveProperty('problems', { name: 'empty' });
  });

  it.each([
    ['an expense', () => fixtures.expense({ amount: rupiah(25_500) }), 125_500],
    ['an income', () => fixtures.income({ amount: rupiah(50_000) }), 50_000],
    ['a large income', () => fixtures.income({ amount: rupiah(150_000) }), -50_000],
  ])('keeps the balance when it moves for %s', async (_name, input, opening) => {
    await addWallet('cash', 100_000);
    await move(input());
    expect(await fixtures.wallet('cash')).toMatchObject({
      openingBalance: rupiah(opening),
      openingDate: earlier,
      balance: rupiah(100_000),
    });
    expect(await listHistory(data, 'wallet', 'cash')).toHaveLength(2);
  });

  it('moves the two wallets of a transfer with a fee', async () => {
    await addWallet('bank', 1_000_000);
    await addWallet('cash', 200_000);
    await move(fixtures.transfer({ fee: rupiah(2_500) }));
    expect(await fixtures.wallet('bank')).toMatchObject({
      openingBalance: rupiah(1_052_500),
      openingDate: earlier,
      balance: rupiah(1_000_000),
    });
    expect(await fixtures.wallet('cash')).toMatchObject({
      openingBalance: rupiah(150_000),
      openingDate: earlier,
      balance: rupiah(200_000),
    });
  });

  it('moves only the wallet with the later balance date', async () => {
    const start = parseLocalDate('2026-12-01');
    await addWallet('bank', 1_000_000, { openingDate: start });
    await addWallet('cash', 200_000);
    const input = fixtures.transfer({ date: earlier });
    await expect(saveRecord(data, input)).rejects.toHaveProperty('wallets', [
      { walletId: 'cash', openingDate: today },
    ]);
    await move(input);
    expect(await fixtures.wallet('bank')).toMatchObject({
      openingBalance: rupiah(1_000_000),
      openingDate: start,
      balance: rupiah(950_000),
    });
    expect(await fixtures.wallet('cash')).toMatchObject({
      openingBalance: rupiah(150_000),
      openingDate: earlier,
      balance: rupiah(200_000),
    });
  });

  it('decreases the owed opening balance of a credit card for an old purchase', async () => {
    await addWallet('card', 500_000, { type: 'credit_card' });
    await move(fixtures.expense({ amount: rupiah(100_000), walletId: 'card' }));
    expect(await fixtures.wallet('card')).toMatchObject({
      openingBalance: rupiah(-400_000),
      openingDate: earlier,
      balance: rupiah(-500_000),
    });
  });

  it('changes nothing when the move fails', async () => {
    await addWallet('cash', 100_000);
    await data.database.run(`CREATE TRIGGER stop_move BEFORE UPDATE ON wallets
      BEGIN SELECT RAISE(ABORT, 'stopped'); END`);
    await expect(move(fixtures.expense())).rejects.toThrow();
    expect(await getRecord(data, 'coffee')).toBeNull();
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(100_000));
  });

  it('decision 73: compares with the first record when the stored date is later', async () => {
    await addWallet('cash', 100_000);
    await move(fixtures.expense({ amount: rupiah(20_000) }));
    await data.database.run('UPDATE wallets SET opening_date = ?', [today]);
    const before = await fixtures.wallet('cash');
    await saveRecord(data, fixtures.expense({ id: 'tea', amount: rupiah(5_000), date: earlier }));
    const first = fixtures.expense({ id: 'gas', date: parseLocalDate('2026-12-18') });
    await expect(saveRecord(data, first)).rejects.toMatchObject({
      wallets: [{ walletId: 'cash', openingDate: earlier }],
    });
    await saveRecord(data, { ...first, movesOpeningBalance: true });
    expect(await fixtures.wallet('cash')).toMatchObject({ openingDate: '2026-12-18' });
    expect((await fixtures.balanceOf('cash'))?.amount).toBe(
      (before?.balance.amount ?? 0) - rupiah(5_000).amount,
    );
  });
});
