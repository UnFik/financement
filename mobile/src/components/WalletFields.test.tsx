import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Dimensions } from 'react-native';
import type { LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { InputError, type InputProblems } from '@/domain/records/inputError';
import { WalletFields, type WalletValues } from './WalletFields';

const today: LocalDate = '2026-12-21';
const start: WalletValues = {
  name: '',
  type: 'cash',
  shownOpeningBalance: rupiah(0),
  openingDate: today,
};

interface FormProps {
  values?: Partial<WalletValues>;
  problems?: InputProblems;
  latestDate?: LocalDate;
  currentDay?: LocalDate;
  typeLook?: 'chips' | 'choices' | 'change';
}

function Form({
  values,
  problems,
  latestDate,
  currentDay = today,
  typeLook = 'choices',
}: FormProps) {
  const [form, setForm] = useState({ ...start, ...values });
  return (
    <WalletFields
      values={form}
      today={currentDay}
      otherNames={['BCA', 'Tunai']}
      error={problems ? new InputError(problems, latestDate) : null}
      typeLook={typeLook}
      onChange={setForm}
    />
  );
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
const choice = (name: string) => screen.getByRole('radio', { name });

describe('WalletFields', () => {
  it.each([
    [1, '45%'],
    [2, '100%'],
  ])('AKSES-3: with text at %d times, a type takes %s of the row', async (fontScale, flexBasis) => {
    const window = Dimensions.get('window');
    Dimensions.set({ window: { ...window, width: 360, fontScale } });
    await render(<Form typeLook="chips" />);
    for (const name of ['Rekening bank', 'Dompet digital']) {
      expect(button(name).parent).toHaveStyle({ flexBasis });
    }
    Dimensions.set({ window });
  });

  it('starts with Rp 0, the type Tunai and the current day', async () => {
    await render(<Form />);
    expect(button('Saldo awal, Rp\u00a00')).toBeOnTheScreen();
    expect(button('Jenis, Tunai')).toBeOnTheScreen();
    expect(button('Tanggal saldo, 21 Des 2026')).toBeOnTheScreen();
  });

  it('enters the opening balance with the keypad', async () => {
    await render(<Form />);
    await press('Saldo awal, Rp\u00a00');
    await press('5');
    await press('000');
    await press('Simpan');
    expect(button('Saldo awal, Rp\u00a05.000')).toBeOnTheScreen();
  });

  it('CAT-2: shows the problem of an opening balance that is too large', async () => {
    await render(<Form problems={{ amount: 'too_large' }} />);
    expect(screen.getByText(/Nominal terlalu besar/)).toBeOnTheScreen();
  });

  it('CAT-10: asks for the owed amount of a credit card', async () => {
    await render(<Form />);
    await press('Jenis, Tunai');
    for (const name of [
      'Tunai, Uang yang kamu pegang',
      'Rekening bank, Saldo di bank',
      'Dompet digital, Saldo di aplikasi pembayaran',
    ]) {
      expect(choice(name)).toBeEnabled();
    }
    await fireEvent.press(choice('Kartu kredit, Dicatat sebagai utang'));
    expect(button('Saldo awal terutang, Rp\u00a00')).toBeOnTheScreen();
    expect(screen.queryByText('Saldo awal')).toBeNull();
  });

  it('selects the type with one tap for the first wallet', async () => {
    await render(<Form typeLook="chips" />);
    expect(button('Tunai')).toBeSelected();
    await press('Kartu kredit');
    expect(button('Kartu kredit')).toBeSelected();
    expect(button('Tunai')).not.toBeSelected();
    expect(button('Saldo awal terutang, Rp\u00a00')).toBeOnTheScreen();
  });

  it.each([
    ['empty', '  ', 'Isi nama dompet dulu, misalnya Uang harian'],
    ['taken', ' bca ', 'Dompet BCA sudah ada. Pakai nama lain.'],
    [
      'too_long',
      'Tabungan liburan keluarga ke Yogyakarta, tahun 2027',
      'Nama paling panjang 50 huruf',
    ],
  ] as const)('CAT-2: shows the error %s next to the name', async (problem, name, text) => {
    await render(
      <Form
        values={{ name, type: 'bank', shownOpeningBalance: rupiah(100_000) }}
        problems={{ name: problem }}
      />,
    );
    expect(screen.getByRole('alert', { name: `Nama dompet: ${text}` })).toBeOnTheScreen();
    expect(screen.getByLabelText('Nama dompet')).toHaveDisplayValue(name);
    expect(screen.getByLabelText('Nama dompet').props.maxLength).toBeUndefined();
    expect(button('Saldo awal, Rp\u00a0100.000')).toBeOnTheScreen();
    expect(button('Jenis, Rekening bank')).toBeOnTheScreen();
  });

  it('does not permit a day after the current day', async () => {
    await render(<Form />);
    await press('Tanggal saldo, 21 Des 2026');
    expect(button('Selasa, 22 Des 2026')).toBeDisabled();
    await press('Sabtu, 19 Des 2026');
    await press('Pakai 19 Desember');
    expect(button('Tanggal saldo, 19 Des 2026')).toBeOnTheScreen();
  });

  it('shows the latest day when the balance date is after the first record', async () => {
    await render(
      <Form problems={{ date: 'after_first_record' }} latestDate="2026-12-19" typeLook="change" />,
    );
    expect(
      screen.getByText('Paling akhir 19 Des, tanggal catatan pertama dompet ini.'),
    ).toBeOnTheScreen();
    expect(button('Tanggal saldo, 21 Des 2026')).toBeOnTheScreen();
  });

  it('TGL-1, decision 97: the latest day has the year when it is a different year', async () => {
    await render(
      <Form
        problems={{ date: 'after_first_record' }}
        latestDate="2026-12-19"
        currentDay="2027-01-02"
        typeLook="change"
      />,
    );
    expect(
      screen.getByText('Paling akhir 19 Des 2026, tanggal catatan pertama dompet ini.'),
    ).toBeOnTheScreen();
  });

  it('does not permit a change of an ordinary wallet to a credit card', async () => {
    await render(<Form typeLook="change" />);
    await press('Jenis, Tunai');
    expect(
      choice('Kartu kredit, Dicatat sebagai utang, Buat dompet baru untuk kartu kredit.'),
    ).toBeDisabled();
    await fireEvent.press(choice('Dompet digital, Saldo di aplikasi pembayaran'));
    expect(button('Jenis, Dompet digital')).toBeOnTheScreen();
  });

  it('does not permit a change of the type of a credit card', async () => {
    await render(<Form values={{ type: 'credit_card' }} typeLook="change" />);
    expect(screen.queryByRole('button', { name: /^Jenis/ })).toBeNull();
    expect(screen.getByLabelText('Jenis, Kartu kredit')).toBeOnTheScreen();
    expect(screen.getByText('Jenis kartu kredit tidak bisa diganti.')).toBeOnTheScreen();
  });
});
