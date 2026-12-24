import { fireEvent, render, screen } from '@testing-library/react-native';
import type { LocalDate } from '@/domain/localDate';
import { DatePicker, type DatePickerProps } from './DatePicker';

const onSelect = jest.fn();
const onClose = jest.fn();
const day = (name: string) => screen.getByRole('button', { name });
const tap = (name: string) => fireEvent.press(day(name));

const picker = (props: Partial<DatePickerProps> = {}) => (
  <DatePicker
    isOpen
    value="2026-12-21"
    today="2026-12-21"
    onSelect={onSelect}
    onClose={onClose}
    {...props}
  />
);

describe('DatePicker', () => {
  beforeEach(() => jest.clearAllMocks());

  it('TGL-1: gives the local date of the selected day after the confirmation', async () => {
    await render(picker());
    expect(screen.getByText('Pilih hari ini atau hari sebelumnya.')).toBeOnTheScreen();
    await tap('Sabtu, 19 Des 2026');
    expect(onSelect).not.toHaveBeenCalled();
    await tap('Pakai 19 Desember');
    expect(onSelect).toHaveBeenCalledWith('2026-12-19');
  });

  it('TGL-1: does not select a day after the current day', async () => {
    await render(picker());
    const tomorrow = day('Selasa, 22 Des 2026');
    expect(tomorrow).toBeDisabled();
    await fireEvent.press(tomorrow);
    await tap('Pakai 21 Desember');
    expect(onSelect).toHaveBeenCalledWith('2026-12-21');
    expect(screen.queryByRole('button', { name: 'Bulan berikutnya' })).toBeNull();
  });

  it('AKSES-5: gives the current day and the selected day different names', async () => {
    await render(picker({ value: '2026-12-19' }));
    expect(day('Senin, 21 Des 2026, hari ini')).not.toBeSelected();
    expect(day('Sabtu, 19 Des 2026, dipilih')).toBeSelected();
    await tap('Senin, 21 Des 2026, hari ini');
    expect(day('Senin, 21 Des 2026, hari ini, dipilih')).toBeSelected();
    expect(day('Sabtu, 19 Des 2026')).not.toBeSelected();
  });

  it('keeps the selected day when the month changes', async () => {
    await render(picker());
    await tap('Bulan sebelumnya');
    expect(screen.getByText('November 2026')).toBeOnTheScreen();
    await tap('Pakai 21 Desember');
    expect(onSelect).toHaveBeenLastCalledWith('2026-12-21');
    await tap('Senin, 30 Nov 2026');
    await tap('Bulan berikutnya');
    expect(screen.getByText('Desember 2026')).toBeOnTheScreen();
    await tap('Pakai 30 November');
    expect(onSelect).toHaveBeenLastCalledWith('2026-11-30');
  });

  it('moves over the end of a year and shows a leap day', async () => {
    await render(picker({ value: '2028-03-01', today: '2028-03-01' }));
    await tap('Bulan sebelumnya');
    expect(day('Selasa, 29 Feb 2028')).toBeEnabled();
    await tap('Bulan sebelumnya');
    await tap('Bulan sebelumnya');
    expect(screen.getByText('Desember 2027')).toBeOnTheScreen();
    await tap('Bulan berikutnya');
    expect(screen.getByText('Januari 2028')).toBeOnTheScreen();
  });

  it.each<[LocalDate, number]>([
    ['2026-06-01', 0],
    ['2026-11-01', 6],
    ['2026-12-01', 1],
  ])('starts the week of %s on the correct weekday', async (date, emptyDays) => {
    await render(picker({ value: date }));
    const first = screen.getByText('1');
    const cell = first.parent?.parent;
    const week = cell?.parent;
    expect(week?.children.findIndex((child) => child === cell)).toBe(emptyDays);
  });

  it('TGL-1: opens a new current day when the day changes', async () => {
    const { rerender } = await render(picker());
    await rerender(picker({ today: '2026-12-22' }));
    expect(day('Senin, 21 Des 2026, dipilih')).toBeSelected();
    await tap('Selasa, 22 Des 2026, hari ini');
    await tap('Pakai 22 Desember');
    expect(onSelect).toHaveBeenCalledWith('2026-12-22');
  });

  it('does not select a day after the latest day of the screen', async () => {
    const text = 'Paling akhir 19 Des, tanggal catatan pertama dompet ini.';
    await render(
      picker({ title: 'Tanggal saldo', text, value: '2026-12-10', latest: '2026-12-19' }),
    );
    expect(screen.getByRole('header', { name: 'Tanggal saldo' })).toBeOnTheScreen();
    expect(screen.getByText(text)).toBeOnTheScreen();
    expect(day('Sabtu, 19 Des 2026')).toBeEnabled();
    expect(day('Minggu, 20 Des 2026')).toBeDisabled();
  });

  it('TGL-1: does not give a date after the current day when the value is later', async () => {
    await render(picker({ value: '2027-01-01', today: '2026-12-31' }));
    expect(screen.getByText('Desember 2026')).toBeOnTheScreen();
    await tap('Pakai 31 Desember');
    expect(onSelect).toHaveBeenCalledWith('2026-12-31');
  });

  it('forgets a day that the user did not confirm', async () => {
    const { rerender } = await render(picker());
    await tap('Sabtu, 19 Des 2026');
    await tap('Tutup');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
    await rerender(picker({ isOpen: false }));
    expect(screen.queryByText('Tanggal')).toBeNull();
    await rerender(picker());
    expect(day('Pakai 21 Desember')).toBeOnTheScreen();
  });
});
