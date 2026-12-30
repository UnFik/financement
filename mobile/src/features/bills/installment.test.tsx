import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { saveBill, type NewBill } from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { saveStartDay } from '@/data/budgets/startDay';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { saveRecord } from '@/data/records/recordRepository';
import { completeIntroduction } from '@/data/settings/introduction';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createBudgetFixtures } from '@/test/budgetFixtures';
import { press, pressKeys, startApp } from '@/test/startApp';

const AFTERNOON = 'T14:00:00+07:00';

const motorcycle: NewBill = {
  id: 'motorcycle',
  name: 'Cicilan motor',
  isChanging: false,
  amount: rupiah(620_000),
  budget: { type: 'new', categoryId: 'motorcycle-category' },
  addsToLimit: false,
  reminder: 1,
  schedule: { kind: 'monthly', day: 31 },
  payments: 12,
};

const PAGE = '/bills/motorcycle';

const KEYS: readonly MonthKey[] = [
  '2026-09',
  '2026-10',
  '2026-11',
  '2026-12',
  '2027-01',
  '2027-02',
  '2027-03',
  '2027-04',
  '2027-05',
  '2027-06',
  '2027-07',
  '2027-08',
];

const DATES = [
  '2026-09-30',
  '2026-10-31',
  '2026-11-30',
  '2026-12-31',
  '2027-01-31',
  '2027-02-28',
  '2027-03-31',
  '2027-04-30',
  '2027-05-31',
  '2027-06-30',
  '2027-07-31',
  '2027-08-31',
];

async function createMotorcycle(paid: number, today = '2026-12-21', startDay = 1) {
  const fixtures = await createBudgetFixtures();
  const { data } = fixtures;
  await completeIntroduction(data, {
    id: 'main',
    name: 'Rekening Utama',
    type: 'bank',
    shownOpeningBalance: rupiah(20_000_000),
    openingDate: parseLocalDate('2026-09-01'),
  });
  data.setNow(`2026-09-01${AFTERNOON}`);
  if (startDay !== 1) await saveStartDay(data, startDay);
  await saveBill(data, motorcycle, builtInIcons);

  const pay = async (index: number, on = DATES[index]!) => {
    data.setNow(`${on}${AFTERNOON}`);
    await payBillDue(data, {
      billId: 'motorcycle',
      key: KEYS[index]!,
      recordId: `payment-${index + 1}`,
      walletId: 'main',
      cardWalletId: null,
      amount: rupiah(620_000),
      total: null,
    });
  };
  for (let index = 0; index < paid; index += 1) await pay(index);
  data.setNow(`${today}${AFTERNOON}`);

  return { ...fixtures, pay, open: (path = PAGE) => startApp(data, path) };
}

async function payOnPage() {
  await press(/^Sudah dibayar /);
  await screen.findByLabelText('Dari dompet, Rekening Utama');
  await press('Catat pembayaran');
  await waitFor(() => expect(screen.queryByText('Catat pembayaran Cicilan motor?')).toBeNull());
}

describe('the page of an installment', () => {
  it('shows installment 4 of 12', async () => {
    const { open } = await createMotorcycle(3);
    await open();

    expect(await screen.findByText('Cicilan ke-4 dari 12')).toBeOnTheScreen();
    expect(screen.getByText('3 lunas, 9 belum')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Cicilan ke-4 dari 12, Rp.620\.000$/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Jatuh tempo, 31 Des 2026')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Sudah dibayar bulan ini, Rp.0$/)).toBeOnTheScreen();
  });

  it('shows the next installment after installment 4 is paid', async () => {
    const { open } = await createMotorcycle(3);
    await open(`${PAGE}?key=2026-12`);
    await screen.findByText('Cicilan ke-4 dari 12');

    await payOnPage();

    expect(await screen.findByText('Cicilan ke-5 dari 12')).toBeOnTheScreen();
    expect(screen.getByText('4 lunas, 8 belum')).toBeOnTheScreen();
    expect(screen.getByLabelText('Cicilan ke-4, Lunas 21 Des')).toBeOnTheScreen();
    expect(screen.getByLabelText('Jatuh tempo, 31 Jan 2027')).toBeOnTheScreen();
  });

  it('shows a part as partly paid', async () => {
    const { open } = await createMotorcycle(3);
    await open(`${PAGE}?key=2026-12`);
    await press('Bayar sebagian');
    await screen.findByLabelText('Dompet, Rekening Utama');
    await press(/^Dibayar/);
    await pressKeys('3', '0', '0', '000', 'Simpan');
    await press('Catat sebagian');

    expect(await screen.findByText('Sisa cicilan ke-4 dari 12')).toBeOnTheScreen();
    expect(screen.getByText('3 lunas, 1 sebagian, 8 belum')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Sudah dibayar bulan ini, Rp.300\.000$/)).toBeOnTheScreen();
    expect(screen.getByText('Bayar sisa Rp 320.000')).toBeOnTheScreen();
  });

  it('A lower amount: installment 4 is not paid and has the rest left', async () => {
    const { pay, open } = await createMotorcycle(3);
    await pay(3, '2026-12-21');
    await open('/records/payment-4/edit');

    await press(/^Nominal, /);
    for (let digit = 0; digit < 6; digit += 1) await press('Hapus angka');
    await pressKeys('6', '0', '0', '000', 'Simpan');
    await press('Simpan perubahan');
    await screen.findByText('Detail transaksi');
    await screen.unmount();
    await open(`${PAGE}?key=2026-12`);

    expect(await screen.findByText('Bayar sisa Rp 20.000')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Sisa cicilan ke-4 dari 12, Rp.20\.000$/)).toBeOnTheScreen();
    expect(screen.getByText('3 lunas, 1 sebagian, 8 belum')).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/^Cicilan ke-4, sebagian, 21 Des, Rp.600\.000$/),
    ).toBeOnTheScreen();
  });

  it('has no new due date after the last payment', async () => {
    const { open } = await createMotorcycle(11, '2027-08-31');
    await open(`${PAGE}?key=2027-08`);
    await screen.findByText('Cicilan ke-12 dari 12');

    await payOnPage();

    expect(await screen.findByText('12 lunas, 0 belum')).toBeOnTheScreen();
    expect(screen.getByText('Lunas semua')).toBeOnTheScreen();
    expect(screen.getByLabelText('Dibayar terakhir, 31 Agu 2027')).toBeOnTheScreen();
    expect(screen.getByLabelText('Jatuh tempo, Tidak ada lagi')).toBeOnTheScreen();
    expect(
      screen.getByText('Cicilan selesai. Tidak ada tagihan dan pengingat lagi.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Ubah tagihan')).toBeNull();

    await screen.unmount();
    await open('/bills');
    expect(await screen.findByText('Selesai')).toBeOnTheScreen();
    expect(screen.queryByText('Akan jatuh tempo')).toBeNull();
  });

  it('opens the last installment again when its payment is taken back', async () => {
    const { open } = await createMotorcycle(12, '2027-08-31');
    await open();
    await screen.findByText('12 lunas, 0 belum');

    const takeBack = () => screen.findAllByRole('button', { name: /^Batalkan tanda bayar / });
    await fireEvent.press((await takeBack())[0]!);
    await screen.findByText(/^Cicilan motor kembali belum dibayar/);
    await press('Batalkan tanda bayar');

    expect(await screen.findByText('11 lunas, 1 belum')).toBeOnTheScreen();
    expect(screen.getByLabelText('Jatuh tempo, 31 Agu 2027')).toBeOnTheScreen();
  });
});

describe('the full amount of an installment', () => {
  it('explains the full amount and shows no interest and no principal', async () => {
    const { open } = await createMotorcycle(3);
    await open();

    expect(
      await screen.findByText('Cicilan dihitung penuh: Rp 620.000 masuk anggaran dan Keluar.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/bunga|Pokok/)).toBeNull();
  });

  it('uses the budget with the full amount', async () => {
    const { pay, open } = await createMotorcycle(3, '2026-12-31');
    await pay(3, '2026-12-31');
    await open('/budgets/motorcycle-category');
    expect(
      await screen.findByLabelText(
        /^Cicilan motor, Terpakai 100%, Dibayar 31 Des, Sisa Rp.0, Terpakai Rp.620\.000 dari Rp.620\.000$/,
      ),
    ).toBeOnTheScreen();
  });

  it('counts the full amount in "Keluar"', async () => {
    const { data, expense, pay, open } = await createMotorcycle(2, '2026-11-30', 25);
    await saveRecord(
      data,
      expense({
        id: 'other',
        amount: rupiah(5_508_000),
        date: parseLocalDate('2026-11-30'),
        walletId: 'main',
      }),
    );
    await pay(2);
    await open('/');
    expect(
      await screen.findByLabelText(/25 Nov . 24 Des, .*Keluar Rp.6\.128\.000$/),
    ).toBeOnTheScreen();
  });
});
