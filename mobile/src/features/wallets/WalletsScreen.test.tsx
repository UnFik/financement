import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter, within } from 'expo-router/testing-library';
import { archiveWallet, createWallet, type WalletInput } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { WalletsScreen } from './WalletsScreen';

type Values = Partial<WalletInput> & Pick<WalletInput, 'name' | 'type'>;

const main: Values = {
  name: 'Rekening Utama',
  type: 'bank',
  shownOpeningBalance: rupiah(24_800_000),
};
const digital: Values = {
  name: 'Dompet digital',
  type: 'digital',
  shownOpeningBalance: rupiah(2_150_000),
};
const cash: Values = { name: 'Tunai', type: 'cash', shownOpeningBalance: rupiah(1_450_000) };
const card: Values = {
  name: 'Kartu pribadi',
  type: 'credit_card',
  shownOpeningBalance: rupiah(500_000),
};

let context: TestData;
beforeEach(async () => {
  context = await createTestData();
});

const add = (values: Values) =>
  createWallet(context, {
    id: values.name,
    shownOpeningBalance: rupiah(0),
    openingDate: '2026-12-21',
    ...values,
  });
async function show(...wallets: Values[]) {
  for (const wallet of wallets) await add(wallet);
  await open();
}
async function open() {
  const Page = () => null;
  await renderRouter(
    {
      wallets: WalletsScreen,
      'wallets/new': Page,
      'wallets/archived': Page,
      'wallets/[id]': Page,
      'later/[part]': Page,
    },
    { initialUrl: '/wallets', wrapper: createWrapper(context) },
  );
}
const button = (name: string) => screen.getByRole('button', { name });
const names = () =>
  screen.getAllByRole('button').map(({ props }) => props.accessibilityLabel as string);

describe('WalletsScreen', () => {
  it('PRD 2.1: shows the total, the number and each wallet in the order of creation', async () => {
    await show(main, digital, cash);
    expect(await screen.findByText('Rp\u00a028.400.000')).toBeOnTheScreen();
    expect(screen.getByText('3 dompet')).toBeOnTheScreen();
    expect(names()).toEqual([
      'Kembali',
      'Kekayaan pribadi, Aset dikurangi utang',
      'Rekening bank, Rekening Utama, Rp\u00a024.800.000',
      'Dompet digital, Dompet digital, Rp\u00a02.150.000',
      'Tunai, Tunai, Rp\u00a01.450.000',
      'Tambah dompet',
      'Dompet bersama, Di luar saldo pribadi',
    ]);
    expect(screen.queryByText('Diarsipkan')).toBeNull();
  });

  it.each([
    [
      [24_800_000, 2_150_000, 1_450_000],
      ['87%', '8%', '5%'],
    ],
    [
      [100_000, 100_000, 100_000],
      ['34%', '33%', '33%'],
    ],
    [
      [24_800_000, 10_000, 0],
      ['100%', 'Kurang dari 1%', '0%'],
    ],
  ])('UANG-7, AKSES-7: the shares of %j have the texts %j', async (amounts, shares) => {
    await show(
      ...[main, digital, cash].map((wallet, index) => ({
        ...wallet,
        shownOpeningBalance: rupiah(amounts[index] ?? 0),
      })),
    );
    await screen.findByText('Saldo pribadi');
    for (const [index, { name }] of [main, digital, cash].entries()) {
      expect(
        within(screen.getByLabelText(`${name}, ${shares[index]}`)).getByText(shares[index] ?? ''),
      ).toBeOnTheScreen();
    }
  });

  it('CAT-10, KAY-1: a credit card shows the owed amount and has no share', async () => {
    await show(cash, card);
    expect(
      await screen.findByLabelText('Kartu kredit, Kartu pribadi, Terutang Rp\u00a0500.000'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Tunai, 100%')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Kartu pribadi,/)).toBeNull();
    expect(
      screen.getByText('Utang kartu kredit tidak mengurangi Saldo pribadi.'),
    ).toBeOnTheScreen();
  });

  it('CAT-10: a credit card with too much money shows it', async () => {
    await show(cash, { ...card, shownOpeningBalance: rupiah(-50_000) });
    expect(
      await screen.findByLabelText('Kartu kredit, Kartu pribadi, Lebih bayar Rp\u00a050.000'),
    ).toBeOnTheScreen();
  });

  it.each([
    ['the total is Rp 0', [{ ...cash, shownOpeningBalance: rupiah(0) }]],
    ['a wallet is below zero', [main, { ...digital, shownOpeningBalance: rupiah(-15_500) }]],
  ])('UANG-7: shows no share when %s', async (_, wallets) => {
    await show(...wallets);
    await screen.findByText('Saldo pribadi');
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it('UMUM-3: explains one next step when there is no wallet', async () => {
    await show();
    expect(await screen.findByText('Belum ada dompet')).toBeOnTheScreen();
    expect(screen.getByText('Mulai dengan saldo yang kamu miliki.')).toBeOnTheScreen();
    await fireEvent.press(button('Tambah dompet'));
    expect(screen).toHavePathname('/wallets/new');
  });

  it('keeps the row "Diarsipkan" when each wallet is archived', async () => {
    await add({ name: 'Uang harian', type: 'cash' });
    await archiveWallet(context, 'Uang harian');
    await open();
    expect(await screen.findByText('Belum ada dompet')).toBeOnTheScreen();
    await fireEvent.press(button('Diarsipkan, 1 dompet'));
    expect(screen).toHavePathname('/wallets/archived');
  });

  it('UMUM-7: opens a wallet and the parts of later stages', async () => {
    await show(cash);
    await screen.findByText('Saldo pribadi');
    for (const [name, path] of [
      ['Tunai, Tunai, Rp\u00a01.450.000', '/wallets/Tunai'],
      ['Kekayaan pribadi, Aset dikurangi utang', '/later/wealth'],
      ['Dompet bersama, Di luar saldo pribadi', '/later/sharedWallets'],
    ] as const) {
      await fireEvent.press(button(name));
      expect(screen).toHavePathname(path);
      await testRouter.back('/wallets');
    }
  });
});
