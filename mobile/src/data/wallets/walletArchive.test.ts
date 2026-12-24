import { getDefaultWallets } from '@/data/records/defaultWallets';
import { listHistory } from '@/data/records/history';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import {
  activateWallet,
  archiveWallet,
  listArchivedWallets,
  listWallets,
} from './walletRepository';

describe('the archive of wallets', () => {
  let data: TestData;
  let fixtures: RecordFixtures;
  const idsOf = async (list: typeof listWallets) => (await list(data)).map(({ id }) => id);

  beforeEach(async () => {
    data = await createTestData();
    fixtures = await createRecordFixtures(data);
    await fixtures.addWallet('cash', 1_468_000, { name: 'Tunai' });
    await fixtures.addWallet('bank', 1_000_000);
    await saveRecord(data, fixtures.expense());
  });

  it.each([
    ['money', 'cash', 1_450_000],
    ['a balance below zero', 'digital', -15_500],
    ['an owed amount', 'card', -500_000],
  ])('PRD 2.1: refuses a wallet with %s', async (_name, id, balance) => {
    await fixtures.addWallet('digital', -15_500);
    await fixtures.addWallet('card', 500_000, { type: 'credit_card' });
    expect(await fixtures.balanceOf(id)).toEqual(rupiah(balance));
    await expect(archiveWallet(data, id)).rejects.toThrow('wallet_not_empty');
    expect(await idsOf(listArchivedWallets)).toEqual([]);
  });

  it('PRD 2.1: archives an empty wallet and activates it again', async () => {
    await saveRecord(
      data,
      fixtures.transfer({
        amount: rupiah(1_450_000),
        walletId: 'cash',
        destinationWalletId: 'bank',
      }),
    );
    await Promise.all([archiveWallet(data, 'cash'), archiveWallet(data, 'cash')]);
    expect(await idsOf(listWallets)).toEqual(['bank']);
    expect(await listArchivedWallets(data)).toMatchObject([{ id: 'cash', balance: rupiah(0) }]);
    expect((await getDefaultWallets(data)).walletIds.expense).toBe('bank');
    expect(await getRecord(data, 'coffee')).toMatchObject({ wallet: { name: 'Tunai' } });
    await expect(fixtures.addWallet('new', 0, { name: ' tunai ' })).rejects.toHaveProperty(
      'problems.name',
      'taken',
    );
    await activateWallet(data, 'cash');
    await activateWallet(data, 'cash');
    expect(await idsOf(listWallets)).toEqual(['cash', 'bank']);
    expect(await idsOf(listArchivedWallets)).toEqual([]);
    expect(await listHistory(data, 'wallet', 'cash')).toHaveLength(3);
  });

  it('refuses an unknown wallet', async () => {
    await expect(archiveWallet(data, 'none')).rejects.toThrow('wallet_not_found');
    await expect(activateWallet(data, 'none')).rejects.toThrow('wallet_not_found');
  });
});
