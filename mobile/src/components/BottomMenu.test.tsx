import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { useBillsBadge } from '@/hooks/useBillDues';
import { BottomMenu, type MenuPage } from './BottomMenu';

jest.mock('@/hooks/useBillDues', () => ({ useBillsBadge: jest.fn() }));

const labels = {
  home: 'Beranda',
  budgets: 'Anggaran',
  add: 'Catat',
  bills: 'Tagihan',
  reports: 'Laporan',
};
const onSelect = jest.fn();
const onAdd = jest.fn();

const window = Dimensions.get('window');
const setFontScale = (fontScale: number) => Dimensions.set({ window: { ...window, fontScale } });

const menu = (current?: MenuPage, count = 0) => {
  jest.mocked(useBillsBadge).mockReturnValue({ count, label: `${count} terlambat` });
  return <BottomMenu current={current} labels={labels} onSelect={onSelect} onAdd={onAdd} />;
};

describe('BottomMenu', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => Dimensions.set({ window }));

  it.each<[MenuPage, string]>([
    ['home', 'Beranda'],
    ['budgets', 'Anggaran'],
    ['bills', 'Tagihan'],
    ['reports', 'Laporan'],
  ])('AKSES-5: gives only the current page "%s" the state "selected"', async (page, name) => {
    await render(menu(page));
    expect(screen.getByRole('tab', { name })).toBeSelected();
    expect(screen.getAllByRole('tab', { selected: true })).toHaveLength(1);
    expect(screen.getAllByRole('tab')).toHaveLength(4);
  });

  it('opens a page or a new record', async () => {
    await render(menu('home'));
    await fireEvent.press(screen.getByRole('tab', { name: 'Laporan' }));
    expect(onSelect).toHaveBeenCalledWith('reports');
    expect(onAdd).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Catat' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('shows and reads the number of late bills, but not a zero', async () => {
    await render(menu('home'));
    expect(screen.getByRole('tab', { name: 'Tagihan' })).toBeOnTheScreen();
    expect(screen.queryByText('0')).toBeNull();
    await screen.rerender(menu('home', 2));
    expect(screen.getByRole('tab', { name: 'Tagihan, 2 terlambat' })).toBeOnTheScreen();
    expect(screen.getByText('2')).toBeOnTheScreen();
    await screen.rerender(menu('home', 12));
    expect(screen.getByText('9+')).toBeOnTheScreen();
  });

  it('The menu with the largest text: four full names in two rows, and the number after "Tagihan"', async () => {
    setFontScale(2);
    await render(menu('bills', 1));

    const names = screen.getAllByText(/Beranda|Anggaran|Tagihan|Laporan/);
    expect(names.map(({ props }) => props.children)).toEqual([
      'Beranda',
      'Anggaran',
      'Tagihan',
      'Laporan',
    ]);
    for (const name of names) expect(name.props.maxFontSizeMultiplier).toBe(1.8);
    for (const tab of screen.getAllByRole('tab')) {
      expect(StyleSheet.flatten(tab.props.style)).toMatchObject({
        flexDirection: 'row',
        minHeight: 56,
      });
    }
    const bills = screen.getByRole('tab', { name: 'Tagihan, 1 terlambat' });
    expect(bills.children).toHaveLength(3);
    const badge = screen.getByText('1').parent!;
    expect(StyleSheet.flatten(badge.props.style).position).toBeUndefined();
  });

  it('keeps one row with normal text', async () => {
    setFontScale(1);
    await render(menu('home', 1));

    for (const tab of screen.getAllByRole('tab')) {
      expect(StyleSheet.flatten(tab.props.style).flexDirection).toBeUndefined();
    }
  });
});
