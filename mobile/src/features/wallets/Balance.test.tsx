import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { saveAdjustment } from '@/data/records/adjustment';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { BalanceScreen } from './BalanceScreen';
import { WalletsScreen } from './WalletsScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
});

const pages = {
  _layout: PageStack,
  'wallets/index': WalletsScreen,
  'wallets/[id]/balance': BalanceScreen,
  'records/[id]': () => <Text>Detail</Text>,
};
async function open(id: string) {
  await renderRouter(pages, { initialUrl: '/wallets', wrapper: createWrapper(context) });
  await testRouter.push(`/wallets/${id}/balance`);
}
const row = (label: string) => screen.findByLabelText(label);
const today = parseLocalDate('2026-12-21');

describe('Hitungan saldo', () => {
  it('CAT-1: shows the opening balance, the change and the record', async () => {
    await fixtures.addWallet('Tunai', 100_000, { openingDate: today });
    await saveRecord(
      context,
      fixtures.expense({ walletId: 'Tunai', name: 'Makan', amount: rupiah(25_500) }),
    );
    await open('Tunai');
    expect(await screen.findByText('Rp\u00a074.500')).toBeOnTheScreen();
    expect(await row('Saldo awal, 21 Des, Rp\u00a0100.000')).toBeOnTheScreen();
    expect(await row('Keluar, −Rp\u00a025.500')).toBeOnTheScreen();
    expect(screen.queryByText('Masuk')).toBeNull();
    expect(screen.queryByText('Penyesuaian')).toBeNull();
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Makan, Makan & Minum, −Rp\u00a025.500' }),
    );
    await waitFor(() => expect(screen).toHavePathname('/records/coffee'));
  });

  it('TGL-1, decision 97: the opening balance of a different year has the year', async () => {
    await fixtures.addWallet('Tunai', 100_000, { openingDate: today });
    context.setNow('2027-01-02T12:00:00+07:00');
    await open('Tunai');
    expect(await row('Saldo awal, 21 Des 2026, Rp\u00a0100.000')).toBeOnTheScreen();
  });

  it('decision 75: shows an adjustment in its own row', async () => {
    await fixtures.addWallet('Tunai', 100_000, { openingDate: today });
    await saveRecord(context, fixtures.expense({ walletId: 'Tunai', amount: rupiah(25_500) }));
    await saveAdjustment(context, {
      id: 'adjustment',
      walletId: 'Tunai',
      shownRealBalance: rupiah(64_500),
    });
    await open('Tunai');
    expect(await screen.findByText('Rp\u00a064.500')).toBeOnTheScreen();
    expect(await row('Keluar, −Rp\u00a025.500')).toBeOnTheScreen();
    expect(await row('Penyesuaian, −Rp\u00a010.000')).toBeOnTheScreen();
    expect(screen.queryByText('Masuk')).toBeNull();
  });

  it('keeps the row of two adjustments that cancel each other', async () => {
    await fixtures.addWallet('Tunai', 100_000);
    for (const [id, amount] of [
      ['first', 90_000],
      ['second', 100_000],
    ] as const) {
      await saveAdjustment(context, { id, walletId: 'Tunai', shownRealBalance: rupiah(amount) });
    }
    await open('Tunai');
    expect(await row('Penyesuaian, Rp\u00a00')).toBeOnTheScreen();
  });

  it('includes transfers in Masuk', async () => {
    await fixtures.addWallet('BCA', 2_000_000, { type: 'bank' });
    await fixtures.addWallet('Tunai', 100_000);
    await saveRecord(
      context,
      fixtures.transfer({
        walletId: 'BCA',
        destinationWalletId: 'Tunai',
        amount: rupiah(1_000_000),
      }),
    );
    await saveRecord(context, fixtures.expense({ walletId: 'Tunai', amount: rupiah(312_000) }));
    await open('Tunai');
    expect(await row('Masuk, +Rp\u00a01.000.000')).toBeOnTheScreen();
    expect(await row('Keluar, −Rp\u00a0312.000')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Tarik tunai, BCA ke Tunai, Rp\u00a01.000.000' }),
    ).toBeOnTheScreen();
  });

  it('shows the calculation of a credit card as a debt', async () => {
    await fixtures.addWallet('Kartu', 500_000, { type: 'credit_card' });
    await fixtures.addWallet('BCA', 900_000, { type: 'bank' });
    await saveRecord(context, fixtures.expense({ walletId: 'Kartu', amount: rupiah(100_000) }));
    await saveRecord(
      context,
      fixtures.transfer({
        walletId: 'BCA',
        destinationWalletId: 'Kartu',
        amount: rupiah(250_000),
      }),
    );
    await saveAdjustment(context, {
      id: 'adjustment',
      walletId: 'Kartu',
      shownRealBalance: rupiah(360_000),
    });
    await open('Kartu');
    expect(await screen.findByText('Terutang sekarang')).toBeOnTheScreen();
    expect(screen.getByText('Rp\u00a0360.000')).toBeOnTheScreen();
    for (const label of [
      'Saldo awal terutang, 1 Des, Rp\u00a0500.000',
      'Utang naik, +Rp\u00a0100.000',
      'Utang turun, −Rp\u00a0250.000',
      'Penyesuaian, +Rp\u00a010.000',
    ]) {
      expect(await row(label)).toBeOnTheScreen();
    }
  });

  it('shows a calm page for an unknown wallet', async () => {
    await open('unknown');
    expect(await screen.findByText('Dompet tidak ditemukan')).toBeOnTheScreen();
  });
});
