import { addBuiltInCategories, listCategories } from '@/data/categories/categoryRepository';
import type { EntryInput } from '@/data/types';
import { createWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { getDefaultWallets } from './defaultWallets';
import { saveRecord } from './recordRepository';

const today = parseLocalDate('2026-12-21');

describe('defaultWallets', () => {
  let data: TestData;
  const addWallet = (id: string) =>
    createWallet(data, {
      id,
      name: id,
      type: 'cash',
      shownOpeningBalance: rupiah(100_000),
      openingDate: today,
    });
  const save = async (type: EntryInput['type'], walletId: string, values = {}) => {
    const { expense, income } = await listCategories(data);
    await saveRecord(data, {
      id: data.newId(),
      type,
      amount: rupiah(1_000),
      name: 'Catatan',
      date: today,
      walletId,
      categoryId: { expense: expense[0]?.id, income: income[0]?.id, transfer: undefined }[type],
      ...values,
    } as EntryInput);
  };

  beforeEach(async () => {
    data = await createTestData();
    await addBuiltInCategories(data);
  });

  it('gives no wallet when there is no wallet', async () => {
    expect(await getDefaultWallets(data)).toEqual({
      walletIds: { expense: null, income: null, transfer: null },
      destinationWalletId: null,
    });
  });

  it('PRD 4.3: gives no destination when there is one wallet', async () => {
    await addWallet('bank');
    expect(await getDefaultWallets(data)).toEqual({
      walletIds: { expense: 'bank', income: 'bank', transfer: 'bank' },
      destinationWalletId: null,
    });
  });

  it('PRD 2.1: gives the last wallet of each type, and the first wallet without a record', async () => {
    for (const id of ['bank', 'cash', 'digital']) await addWallet(id);
    await save('expense', 'digital');
    await save('expense', 'cash');
    expect(await getDefaultWallets(data)).toEqual({
      walletIds: { expense: 'cash', income: 'bank', transfer: 'bank' },
      destinationWalletId: 'cash',
    });
    await save('income', 'bank');
    await save('transfer', 'cash', { destinationWalletId: 'digital', fee: rupiah(500) });
    expect(await getDefaultWallets(data)).toEqual({
      walletIds: { expense: 'cash', income: 'bank', transfer: 'cash' },
      destinationWalletId: 'digital',
    });
  });

  it('gives the first wallet when the last wallet is archived', async () => {
    for (const id of ['bank', 'cash']) await addWallet(id);
    await save('expense', 'cash');
    await save('transfer', 'cash', { destinationWalletId: 'bank', fee: null });
    await data.database.run("UPDATE wallets SET archived_at = 1 WHERE id = 'cash'");
    expect(await getDefaultWallets(data)).toEqual({
      walletIds: { expense: 'bank', income: 'bank', transfer: 'bank' },
      destinationWalletId: null,
    });
  });
});
