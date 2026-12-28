import { screen, testRouter } from 'expo-router/testing-library';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { completeIntroduction } from '@/data/settings/introduction';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData } from '@/test/createTestData';
import { choose, expectPath, press, startApp } from '@/test/startApp';
import { formStart } from './formStart';

const start = {
  date: parseLocalDate('2026-12-21'),
  walletIds: { expense: 'cash', income: 'cash', transfer: 'cash' },
  destinationWalletId: 'bank',
};
const wallets = ['cash', 'bank', 'digital'].map((id) => ({ id, balance: rupiah(50_000) }));

describe('decision 96: the wallet of the page in the form', () => {
  it('uses the wallet for each type and keeps the last destination', () => {
    expect(formStart(start, wallets, { walletId: 'digital' })).toEqual({
      ...start,
      walletIds: { expense: 'digital', income: 'digital', transfer: 'digital' },
    });
  });

  it('CAT-4: selects a different destination, or none for one wallet', () => {
    const destinationOf = (list: typeof wallets) =>
      formStart(start, list, { walletId: 'bank' }).destinationWalletId;
    expect(destinationOf(wallets)).toBe('cash');
    expect(destinationOf(wallets.slice(1, 2))).toBeNull();
  });

  it('ignores a wallet that is not active', () => {
    expect(formStart(start, wallets, { walletId: 'archived' })).toBe(start);
    expect(formStart(start, wallets, {})).toBe(start);
  });

  it('PRD 2.1: "Catat transaksi" of a wallet opens the form with this wallet', async () => {
    const data = await createTestData();
    const fixtures = await createRecordFixtures(data);
    await completeIntroduction(data, {
      id: 'cash',
      name: 'Tunai',
      type: 'cash',
      shownOpeningBalance: rupiah(200_000),
      openingDate: parseLocalDate('2026-12-01'),
    });
    await fixtures.addWallet('GoPay', 50_000, { type: 'digital' });
    await saveRecord(data, fixtures.expense());
    await startApp(data);
    await testRouter.push('/wallets/GoPay');
    await press('Catat transaksi');
    await expectPath(/^\/records\/new$/);
    expect(await screen.findByRole('button', { name: /^Dompet, GoPay/ })).toBeOnTheScreen();
    await press('Pengeluaran');
    await choose('Pemasukan');
    expect(await screen.findByRole('button', { name: /^Dompet, GoPay/ })).toBeOnTheScreen();
    await press('Pemasukan');
    await choose('Transfer');
    expect(await screen.findByRole('button', { name: /^Dari, GoPay/ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Ke, Tunai/ })).toBeOnTheScreen();
    await press('Tutup');
    await expectPath(/^\/wallets\/GoPay$/);
  });
});
