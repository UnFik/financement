import { fireEvent, render, screen } from '@testing-library/react-native';
import { BottomMenu, type MenuPage } from './BottomMenu';

const labels = {
  home: 'Beranda',
  budgets: 'Anggaran',
  add: 'Catat',
  bills: 'Tagihan',
  reports: 'Laporan',
};
const onSelect = jest.fn();
const onAdd = jest.fn();

const menu = (current?: MenuPage, count = 0) => (
  <BottomMenu
    current={current}
    labels={labels}
    billsBadge={{ count, label: `${count} terlambat` }}
    onSelect={onSelect}
    onAdd={onAdd}
  />
);

describe('BottomMenu', () => {
  beforeEach(() => jest.clearAllMocks());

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
});
