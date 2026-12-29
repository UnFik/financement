import { listHistory } from '@/data/records/history';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { InputError } from '@/domain/records/inputError';
import { fromShownBalance } from '@/domain/wallets/walletType';
import { createTestData, type TestData } from '@/test/createTestData';
import {
  changeWallet,
  createWallet,
  getFirstRecordDate,
  getWallet,
  listWallets,
  type WalletInput,
} from './walletRepository';

const today = parseLocalDate('2026-12-21');
const wallet = (values: Partial<WalletInput> = {}): WalletInput => ({
  id: 'bca',
  name: 'BCA',
  type: 'bank',
  shownOpeningBalance: rupiah(100_000),
  openingDate: today,
  ...values,
});

const problemsOf = async (write: Promise<unknown>) => {
  const error = await write.then(
    () => null,
    (reason: unknown) => reason,
  );
  if (!(error instanceof InputError)) throw new Error('The write gave no input error.');
  return error;
};

async function addRecord(data: TestData, id: string, date: string, columns = {}) {
  const values = {
    id,
    type: 'adjustment',
    amount: 100,
    currency: 'IDR',
    wallet_id: 'bca',
    local_date: date,
    time_zone: 'Asia/Jakarta',
    created_at: 1,
    updated_at: 1,
    ...columns,
  };
  const names = Object.keys(values);
  await data.database.run(
    `INSERT INTO records (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
    Object.values(values),
  );
}

describe('walletRepository', () => {
  let data: TestData;
  const names = async () => (await listWallets(data)).map(({ name }) => name);

  beforeEach(async () => {
    data = await createTestData();
  });

  it('PRD 2.1: accepts Rp 0 and gives the wallets in the order of creation', async () => {
    await createWallet(data, wallet({ shownOpeningBalance: rupiah(0) }));
    await createWallet(data, wallet({ id: 'cash', name: ' Tunai ', type: 'cash' }));
    expect(await names()).toEqual(['BCA', 'Tunai']);
    expect(await getWallet(data, 'bca')).toEqual({
      id: 'bca',
      name: 'BCA',
      type: 'bank',
      openingBalance: rupiah(0),
      openingDate: today,
      balance: rupiah(0),
      isArchived: false,
    });
    expect(await getWallet(data, 'none')).toBeNull();
  });

  it('CAT-8: makes one wallet after two saves with one id', async () => {
    await Promise.all([createWallet(data, wallet()), createWallet(data, wallet())]);
    expect(await names()).toEqual(['BCA']);
    expect(await listHistory(data, 'wallet', 'bca')).toHaveLength(1);
  });

  it('CAT-10: keeps the owed amount of a credit card as a balance below zero', async () => {
    const card = wallet({ type: 'credit_card', shownOpeningBalance: rupiah(500_000) });
    await createWallet(data, card);
    expect((await getWallet(data, 'bca'))?.openingBalance).toEqual(rupiah(-500_000));
  });

  it('CAT-2: gives all problems together and makes no wallet', async () => {
    const input = wallet({
      name: ' ',
      openingDate: parseLocalDate('2026-12-22'),
      shownOpeningBalance: rupiah(1_000_000_000_000),
    });
    const { problems } = await problemsOf(createWallet(data, input));
    expect(problems).toEqual({ amount: 'too_large', name: 'empty', date: 'after_today' });
    expect(await names()).toEqual([]);
  });

  it.each(['bank', 'credit_card'] as const)(
    'CAT-2: a %s with an opening balance over the limit gets a new name',
    async (type) => {
      await createWallet(data, wallet({ type }));
      const amount = rupiah(1_500_000_000_000);
      await data.database.run('UPDATE wallets SET opening_balance = ?', [
        fromShownBalance(type, amount).amount,
      ]);
      const large = wallet({ type, shownOpeningBalance: amount });
      await changeWallet(data, { ...large, name: 'Tabungan' });
      expect(await names()).toEqual(['Tabungan']);
      const larger = { ...large, shownOpeningBalance: rupiah(1_500_000_000_001) };
      expect((await problemsOf(changeWallet(data, larger))).problems).toEqual({
        amount: 'too_large',
      });
    },
  );

  it('TGL-1: an opening date of "tomorrow" stays after a change of the time zone', async () => {
    const openingDate = parseLocalDate('2026-12-22');
    data.setNow('2026-12-22T00:30:00+09:00');
    data.setTimeZone('Asia/Jayapura');
    await createWallet(data, wallet({ openingDate }));
    data.setTimeZone('Asia/Jakarta');
    await changeWallet(data, wallet({ openingDate, name: 'Tabungan' }));
    expect(await names()).toEqual(['Tabungan']);
    const later = wallet({ openingDate: parseLocalDate('2026-12-23') });
    expect((await problemsOf(changeWallet(data, later))).problems).toEqual({ date: 'after_today' });
  });

  it('decision 71: accepts a name of 50 characters and refuses 51', async () => {
    const longest = 'Tabungan liburan keluarga ke Yogyakarta tahun 2027';
    const tooLong = 'Tabungan liburan keluarga ke Yogyakarta, tahun 2027';
    await createWallet(data, wallet({ name: longest }));
    const error = await problemsOf(createWallet(data, wallet({ id: 'b', name: tooLong })));
    expect(error.problems.name).toBe('too_long');
    expect(await names()).toEqual([longest]);
  });

  it('decision 69: refuses the name of an active or archived wallet', async () => {
    await createWallet(data, wallet());
    const second = wallet({ id: 'second', name: ' bca ' });
    expect((await problemsOf(createWallet(data, second))).problems).toEqual({ name: 'taken' });
    await data.database.run('UPDATE wallets SET archived_at = 1');
    expect((await problemsOf(createWallet(data, second))).problems).toEqual({ name: 'taken' });
    await createWallet(data, wallet({ id: 'second', name: 'Tunai' }));
    expect((await problemsOf(changeWallet(data, second))).problems).toEqual({ name: 'taken' });
  });

  it('decision 69: changes only the capital letters of a name', async () => {
    await createWallet(data, wallet({ name: 'bca' }));
    await changeWallet(data, wallet({ name: 'BCA' }));
    expect(await names()).toEqual(['BCA']);
  });

  it('decision 69: keeps a credit card and an ordinary wallet apart', async () => {
    await createWallet(data, wallet({ id: 'cash', name: 'Tunai', type: 'cash' }));
    await createWallet(data, wallet({ id: 'card', name: 'Kartu', type: 'credit_card' }));
    const toCard = wallet({ id: 'cash', name: 'Tunai', type: 'credit_card' });
    const toCash = wallet({ id: 'card', name: 'Kartu', type: 'cash' });
    expect((await problemsOf(changeWallet(data, toCard))).problems).toEqual({ type: 'fixed' });
    expect((await problemsOf(changeWallet(data, toCash))).problems).toEqual({ type: 'fixed' });
    await changeWallet(data, wallet({ id: 'cash', name: 'Tunai', type: 'digital' }));
    expect((await getWallet(data, 'cash'))?.type).toBe('digital');
  });

  it('UMUM-5: stores the values before and after a change', async () => {
    await createWallet(data, wallet());
    data.setNow('2026-12-21T10:00:00+07:00');
    await changeWallet(data, wallet({ shownOpeningBalance: rupiah(125_500) }));
    const [created, changed] = await listHistory(data, 'wallet', 'bca');
    expect(created).toMatchObject({ valueBefore: null, valueAfter: { name: 'BCA' } });
    expect(changed).toMatchObject({
      changedAt: Date.parse('2026-12-21T10:00:00+07:00'),
      valueBefore: { opening_balance: rupiah(100_000).amount },
      valueAfter: { opening_balance: rupiah(125_500).amount },
    });
  });

  it('decision 73: refuses a balance date after the first record', async () => {
    await createWallet(data, wallet({ openingDate: parseLocalDate('2026-12-01') }));
    await addRecord(data, 'deleted', '2026-12-05', { deleted_at: 1, deleted_date: '2026-12-06' });
    await addRecord(data, 'first', '2026-12-19');
    const late = wallet({ openingDate: parseLocalDate('2026-12-20') });
    const error = await problemsOf(changeWallet(data, late));
    expect(error.problems).toEqual({ date: 'after_first_record' });
    expect(error.latestDate).toBe('2026-12-19');
    await changeWallet(data, wallet({ openingDate: parseLocalDate('2026-12-19') }));
    expect((await getWallet(data, 'bca'))?.openingDate).toBe('2026-12-19');
    expect(await getFirstRecordDate(data, 'bca')).toBe('2026-12-19');
  });

  it('decision 73: counts the two sides of a transfer', async () => {
    await createWallet(data, wallet({ openingDate: parseLocalDate('2026-12-01') }));
    await createWallet(data, wallet({ id: 'cash', name: 'Tunai', type: 'cash' }));
    await addRecord(data, 'transfer', '2026-12-10', {
      type: 'transfer',
      name: 'Tarik tunai',
      wallet_id: 'cash',
      destination_wallet_id: 'bca',
    });
    const error = await problemsOf(changeWallet(data, wallet()));
    expect(error.latestDate).toBe('2026-12-10');
  });

  it.each([
    ['an expense', { type: 'expense', name: 'Kopi' }],
    ['an income', { type: 'income', name: 'Gaji', category_id: 'salary' }],
    ['an adjustment', { type: 'adjustment' }],
    ['a transfer from it', { type: 'transfer', name: 'Tarik', destination_wallet_id: 'cash' }],
    [
      'a transfer to it',
      { type: 'transfer', name: 'Tarik', wallet_id: 'cash', destination_wallet_id: 'bca' },
    ],
  ])(
    'decision 73: the date is never after %s, and a record in the trash does not count',
    async (_, columns) => {
      await createWallet(data, wallet());
      await createWallet(data, wallet({ id: 'cash', name: 'Tunai', type: 'cash' }));
      await data.database.run(
        `INSERT INTO categories (id, type, name, icon, position, created_at, updated_at)
       VALUES ('salary', 'income', 'Gaji', 'coffee', 0, 1, 1)`,
      );
      const dateOf = async () => (await getWallet(data, 'bca'))?.openingDate;
      await addRecord(data, 'later', '2026-12-22', columns);
      expect(await dateOf()).toBe(today);
      await addRecord(data, 'first', '2026-12-10', columns);
      expect(await dateOf()).toBe('2026-12-10');
      expect((await getWallet(data, 'bca'))?.openingBalance).toEqual(rupiah(100_000));
      await data.database.run(
        "UPDATE records SET deleted_at = 1, deleted_date = '2026-12-21' WHERE id = 'first'",
      );
      expect(await dateOf()).toBe(today);
    },
  );

  it('decision 73: a save without a new date keeps the stored date', async () => {
    await createWallet(data, wallet());
    await addRecord(data, 'first', '2026-12-10');
    const stored = async () =>
      (await data.database.first<{ date: string }>('SELECT opening_date AS date FROM wallets'))
        ?.date;
    const shown = parseLocalDate('2026-12-10');
    await changeWallet(data, wallet({ name: 'BCA Utama', openingDate: shown }));
    expect(await stored()).toBe(today);
    const change = (await listHistory(data, 'wallet', 'bca')).at(-1);
    expect(change?.valueAfter).toMatchObject({ name: 'BCA Utama', opening_date: today });
    await changeWallet(data, wallet({ openingDate: parseLocalDate('2026-12-09') }));
    expect(await stored()).toBe('2026-12-09');
  });

  it('PRIV-1: gives an error without a name and without an amount', async () => {
    await createWallet(data, wallet());
    const second = wallet({ id: 'second', shownOpeningBalance: rupiah(1_000_000_000_000) });
    const error = await problemsOf(createWallet(data, second));
    const text = `${JSON.stringify(error)} ${error.message} ${String(error)}`;
    expect(text).not.toContain('BCA');
    expect(text).not.toMatch(/\d{3}/);
  });

  it('refuses a change of a wallet that is not there or that is archived', async () => {
    await expect(changeWallet(data, wallet())).rejects.toMatchObject({ code: 'wallet_not_found' });
    await createWallet(data, wallet());
    await data.database.run('UPDATE wallets SET archived_at = 1');
    await expect(changeWallet(data, wallet())).rejects.toMatchObject({ code: 'wallet_archived' });
  });
});
