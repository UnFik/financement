import { screen } from '@testing-library/react-native';
import { saveStartDay } from '@/data/budgets/startDay';
import { addCategory, archiveCategory } from '@/data/categories/categoryRepository';
import { builtInCategoryNames } from '@/i18n';
import { choose, enterText, expectPath, press, pressKeys, startApp } from '@/test/startApp';
import { pressTogether } from '@/test/pressTogether';
import { createBudgetApp } from '@/test/startBudgets';
import { nextStart } from '@/test/budgetFixtures';

type App = Awaited<ReturnType<typeof createBudgetApp>>;

async function openForm(prepare?: (app: App) => Promise<unknown>) {
  const app = await createBudgetApp();
  await prepare?.(app);
  await startApp(app.data, '/bills');
  await press('Tambah tagihan');
  await screen.findByLabelText('Nama');
  return app;
}

async function typeAmount(field: string, ...keys: string[]) {
  await press(field);
  await pressKeys(...keys, 'Simpan');
}

async function selectBudget(current: string, next: RegExp) {
  await press(current);
  await choose(next);
}

const bills = (app: App) => app.rows('SELECT id FROM bills');

describe('"Tambah tagihan"', () => {
  it('adds a monthly bill without a record', async () => {
    const app = await openForm();

    await typeAmount('Nominal, Tetap · Rp 0', '3', '5', '0', '000');
    await enterText('Nama', 'Internet');
    await press(/^Jadwal/);
    await choose(/^Bulanan/);
    await choose('Tanggal 25');
    await press('Pakai tanggal 25');
    expect(screen.getByLabelText('Pengingat, Sekitar 3 hari sebelumnya')).toBeOnTheScreen();
    await press('Simpan');

    await expectPath(/^\/bills$/);
    expect(
      await screen.findByLabelText('Internet, 25 Des · Langganan bulanan, Rp 350.000'),
    ).toBeOnTheScreen();
    expect(await app.rows('SELECT id FROM records')).toHaveLength(0);
  });

  it('shows the number of payments only for a monthly bill', async () => {
    await openForm();
    const payments = 'Jumlah pembayaran, Terus berulang';
    expect(screen.getByRole('button', { name: payments })).toBeOnTheScreen();

    await press(/^Jadwal/);
    await choose(/^Sekali/);
    await press(/^Pakai /);
    expect(screen.queryByRole('button', { name: payments })).toBeNull();

    await press(/^Jadwal/);
    await choose(/^Tahunan/);
    await press(/^Pakai /);
    expect(screen.queryByRole('button', { name: payments })).toBeNull();
  });

  it('saves nothing without a name and an amount, and keeps the other input', async () => {
    const app = await openForm();

    await press('Simpan');

    expect(await screen.findByText('Isi nama tagihannya.')).toBeOnTheScreen();
    expect(screen.getByText('Isi nominal tagihannya.')).toBeOnTheScreen();
    await enterText('Nama', 'Listrik');
    await press('Simpan');

    expect(await screen.findByText('Isi nominal tagihannya.')).toBeOnTheScreen();
    expect(screen.queryByText('Isi nama tagihannya.')).toBeNull();
    expect(screen.getByLabelText('Nama').props.value).toBe('Listrik');
    expect(await bills(app)).toHaveLength(0);
  });

  it('asks for a different name when the category exists', async () => {
    const app = await openForm();
    const name = builtInCategoryNames.transport;

    await typeAmount('Nominal, Tetap · Rp 0', '5', '000');
    await enterText('Nama', name);
    await press('Simpan');

    expect(
      await screen.findByText(`Kategori ${name} sudah ada. Ganti nama atau pilih pos lain.`),
    ).toBeOnTheScreen();
    expect(await bills(app)).toHaveLength(0);

    await selectBudget(`Pos anggaran · baru, ${name}`, /Kategori yang sudah ada$/);
    expect(screen.getByText(`Pembayaran masuk kategori ${name} yang sudah ada.`)).toBeOnTheScreen();
  });

  it('makes one bill and one budget after two fast taps', async () => {
    const app = await openForm();
    const categories = () => app.rows('SELECT id FROM categories');
    const before = (await categories()).length;
    await typeAmount('Nominal, Tetap · Rp 0', '5', '000');
    await enterText('Nama', 'Internet');

    await pressTogether('Simpan', 'Simpan');

    await expectPath(/^\/bills$/);
    expect(await bills(app)).toHaveLength(1);
    expect(await categories()).toHaveLength(before + 1);
  });

  it('shows the estimate of a changing bill', async () => {
    await openForm();
    await enterText('Nama', 'Listrik');

    await press('Nominal, Tetap · Rp 0');
    await choose(/^Berubah/);
    await press('Isi perkiraan, Perkiraan · boleh dilewati');
    await pressKeys('6', '2', '0', '000', 'Simpan');
    await press('Simpan');

    expect(
      screen.getByLabelText('Nominal · perkiraan Rp 620.000, Berubah setiap bulan'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Pos baru · Perkiraan Rp 620.000, Listrik')).toBeOnTheScreen();
  });

  it('saves a changing bill without an estimate', async () => {
    const app = await openForm();
    await enterText('Nama', 'Air');

    await press('Nominal, Tetap · Rp 0');
    await choose(/^Berubah/);
    expect(
      screen.getByText('Kalau dilewati, pos belum punya batas sampai nominal pertama diisi.'),
    ).toBeOnTheScreen();
    await press('Simpan');

    expect(screen.getByLabelText('Pos baru · belum ada batas, Air')).toBeOnTheScreen();
    await press('Simpan');
    await expectPath(/^\/bills$/);
    expect(await bills(app)).toHaveLength(1);
  });

  it('has no estimate for a credit card bill', async () => {
    await openForm();
    await selectBudget('Pos anggaran · baru, Pos baru, sama dengan nama tagihan', /^Kartu kredit/);
    expect(screen.getByText('Belanjanya sudah dihitung saat terjadi.')).toBeOnTheScreen();

    await press('Nominal, Tetap · Rp 0');
    await choose(/^Berubah/);

    expect(screen.queryByText('Perkiraan · boleh dilewati')).toBeNull();
  });
});

describe('the question about the limit', () => {
  async function fillElectricity() {
    const app = await openForm(({ limit }) => limit('house', 1_000_000));
    await typeAmount('Nominal, Tetap · Rp 0', '4', '8', '5', '000');
    await enterText('Nama', 'Listrik');
    await selectBudget('Pos anggaran · baru, Listrik', /^Rumah/);
    expect(await screen.findByText('Masuk pos Rumah')).toBeOnTheScreen();
    expect(screen.getByText('Tambah batas 1–31 Des?')).toBeOnTheScreen();
    expect(screen.getByLabelText('Dari, Rp 1.000.000')).toBeOnTheScreen();
    expect(screen.getByLabelText('Ke, Rp 1.485.000')).toBeOnTheScreen();
    return app;
  }

  it.each([
    ['Tambah batas', 1_485_000],
    ['Tetap Rp 1.000.000', 1_000_000],
  ])('keeps the answer "%s" for this period and the next one', async (answer, limit) => {
    const app = await fillElectricity();

    await press(answer);
    await press('Simpan');

    await expectPath(/^\/bills$/);
    expect(await app.card('house')).toMatchObject({ limit });
    expect(await app.card('house', nextStart)).toMatchObject({ limit: 485_000 });
    await app.limit('house', 1_000_000, nextStart);
    expect(await app.card('house', nextStart)).toMatchObject({ limit });
  });

  it('does not ask for a budget without a limit of the user', async () => {
    await openForm();
    await typeAmount('Nominal, Tetap · Rp 0', '5', '000');

    await selectBudget('Pos anggaran · baru, Pos baru, sama dengan nama tagihan', /^Rumah/);

    expect(screen.queryByText('Masuk pos Rumah')).toBeNull();
    expect(screen.getByLabelText('Pos anggaran, Rumah')).toBeOnTheScreen();
  });
});

describe('the panels of the schedule and the reminder', () => {
  it('offers three schedules', async () => {
    await openForm();

    await press(/^Jadwal/);

    expect(screen.getByRole('radio', { name: 'Sekali, Satu kali bayar, tidak berulang' }));
    expect(screen.getByRole('radio', { name: 'Bulanan, Setiap bulan, termasuk cicilan' }));
    expect(screen.getByRole('radio', { name: 'Tahunan, Contoh: pajak kendaraan' }));
  });

  it('adds a one-time bill with the reminder of one day', async () => {
    await openForm();

    await press(/^Jadwal/);
    await choose(/^Sekali/);
    await choose(/23 Des(ember)? 2026/);
    await press('Pakai 23 Desember');

    expect(screen.getByLabelText('Jadwal · 2 hari lagi, Sekali · 23 Des 2026')).toBeOnTheScreen();
    await press('Pengingat, Sekitar 1 hari sebelumnya');
    expect(
      screen.getByRole('radio', { name: 'Sekitar 3 hari sebelumnya, Sudah lewat, 20 Des' }),
    ).toBeDisabled();
  });

  it('explains day 31 and a short month', async () => {
    await openForm();

    await press(/^Jadwal/);
    await choose(/^Bulanan/);
    await choose('Tanggal 31');

    expect(
      screen.getByText('Di bulan yang lebih pendek, tanggal 29 sampai 31 memakai hari terakhir.'),
    ).toBeOnTheScreen();
    await press('Pakai tanggal 31');
    expect(
      screen.getByLabelText('Jadwal · bulan pendek: hari terakhir, Bulanan · tanggal 31'),
    ).toBeOnTheScreen();
  });

  it('shows the full yearly amount in its period', async () => {
    await openForm();
    await typeAmount('Nominal, Tetap · Rp 0', '1', '2', '0', '0', '000');

    await press(/^Jadwal/);
    await choose(/^Tahunan/);
    await choose('Januari');
    await choose('Tanggal 15');
    await press('Pakai 15 Januari');

    expect(
      screen.getByLabelText('Masuk penuh, tidak dibagi 12. Rp 1.200.000 di 1–31 Jan'),
    ).toBeOnTheScreen();
  });
});

describe('the scenarios of the budget of a new bill', () => {
  const noon = (date: string) => `${date}T12:00:00+07:00`;

  async function openOn(date: string, prepare?: (app: App) => Promise<unknown>) {
    return openForm(async (app) => {
      app.data.setNow(noon('2026-11-01'));
      await saveStartDay(app.data, 25);
      app.data.setNow(noon(date));
      await prepare?.(app);
    });
  }

  it('makes the budget of "Listrik" in the period of 19 December, and pays into it', async () => {
    const app = await openOn('2026-12-01');
    await typeAmount('Nominal, Tetap · Rp 0', '4', '8', '5', '000');
    await enterText('Nama', 'Listrik');
    await press(/^Jadwal/);
    await choose(/^Bulanan/);
    await choose('Tanggal 19');
    await press('Pakai tanggal 19');
    await press('Simpan');
    await expectPath(/^\/bills$/);

    await screen.unmount();
    await startApp(app.data, '/budgets');
    expect(await screen.findByText('25 Nov – 24 Des')).toBeOnTheScreen();
    expect(screen.getByText('Batas Rp 485.000')).toBeOnTheScreen();

    await screen.unmount();
    await startApp(app.data, '/bills');
    await press(/^Listrik, /);
    await press(/^Sudah dibayar /);
    await screen.findByLabelText('Dari dompet, Tunai');
    expect(screen.getByLabelText('Pos anggaran, Listrik')).toBeOnTheScreen();
    await press('Catat pembayaran');
    await screen.findByText(/^Lunas · dibayar/);

    await screen.unmount();
    await startApp(app.data, '/budgets');
    expect(
      await screen.findByLabelText(/^Listrik, .*Terpakai Rp.485\.000, dari Rp.485\.000/),
    ).toBeOnTheScreen();
  });

  it('puts the full yearly amount in 25 December to 24 January only', async () => {
    const app = await openOn('2027-01-02');
    await typeAmount('Nominal, Tetap · Rp 0', '1', '2', '0', '0', '000');
    await enterText('Nama', 'Pajak kendaraan');
    await press(/^Jadwal/);
    await choose(/^Tahunan/);
    await choose('Januari');
    await choose('Tanggal 15');
    await press('Pakai 15 Januari');

    expect(
      screen.getByLabelText('Masuk penuh, tidak dibagi 12. Rp 1.200.000 di 25 Des – 24 Jan'),
    ).toBeOnTheScreen();
    await press('Simpan');
    await expectPath(/^\/bills$/);

    await screen.unmount();
    await startApp(app.data, '/budgets');
    expect(await screen.findByText('Batas Rp 1.200.000')).toBeOnTheScreen();
    await press('Periode berikutnya');
    expect(await screen.findByText('25 Jan – 24 Feb')).toBeOnTheScreen();
    expect(screen.getByText('Belum ada batas')).toBeOnTheScreen();
    expect(screen.queryByText('Batas Rp 1.200.000')).toBeNull();
    expect(screen.queryByLabelText(/^Pajak kendaraan, /)).toBeNull();
  });

  it.each(['active', 'archived'])(
    'makes no second category "Internet" when one is %s',
    async (state) => {
      const app = await openForm(async ({ data }) => {
        await addCategory(
          data,
          { id: 'own', type: 'expense', name: 'Internet', icon: 'other' },
          builtInCategoryNames,
        );
        if (state === 'archived') await archiveCategory(data, 'own');
      });
      const categories = () => app.rows('SELECT id FROM categories');
      const before = (await categories()).length;
      await typeAmount('Nominal, Tetap · Rp 0', '3', '5', '0', '000');
      await enterText('Nama', 'Internet');
      await press('Simpan');

      expect(
        await screen.findByText('Kategori Internet sudah ada. Ganti nama atau pilih pos lain.'),
      ).toBeOnTheScreen();
      expect(await categories()).toHaveLength(before);
      expect(await bills(app)).toHaveLength(0);
    },
  );
});
