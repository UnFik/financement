import { fireEvent, render, screen } from '@testing-library/react-native';
import { CategoryPanel, categoryChoice, type CategoryPanelProps } from './CategoryPanel';

const onSelect = jest.fn();
const onSplit = jest.fn();
const onClose = jest.fn();

const shared = { isOpen: true, onSelect, onClose };
const expense: CategoryPanelProps = {
  ...shared,
  type: 'expense',
  categories: [
    { id: 'c1', name: 'Makan & Minum', icon: 'food' },
    { id: 'c2', name: 'Rumah', icon: 'house' },
  ],
  onSplit,
};
const income: CategoryPanelProps = {
  ...shared,
  type: 'income',
  categories: [{ id: 'c3', name: 'Gaji', icon: 'salary' }],
};
const SPLIT = 'Bagi ke beberapa kategori, Untuk satu belanja campuran';

describe('CategoryPanel', () => {
  beforeEach(() => jest.clearAllMocks());

  it('CAT-13: gives one category after a tap', async () => {
    await render(<CategoryPanel {...expense} selectedId="c2" />);
    expect(screen.getByRole('radio', { selected: true })).toHaveAccessibleName('Rumah, Kategori');
    await fireEvent.press(screen.getByRole('radio', { name: 'Makan & Minum, Kategori' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('c1');
  });

  it('CAT-13: changes nothing after a close', async () => {
    await render(<CategoryPanel {...expense} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Tutup' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
    expect(onSplit).not.toHaveBeenCalled();
  });

  it('R-4.1: opens the split only from the panel of an expense', async () => {
    const { rerender } = await render(<CategoryPanel {...expense} />);
    expect(screen.getByText('Dipakai untuk anggaran dan laporan.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: SPLIT }));
    expect(onSplit).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();

    await rerender(<CategoryPanel {...income} />);
    expect(screen.getByRole('header', { name: 'Kategori pemasukan' })).toBeOnTheScreen();
    expect(screen.getByText('Dipakai untuk laporan pemasukan.')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Gaji, Kategori pemasukan' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: SPLIT })).toBeNull();
  });

  it('shows the general icon for an unknown icon name', () => {
    expect(categoryChoice({ id: 'c4', name: 'Olahraga', icon: 'unknown' }, 'Kategori')).toEqual({
      value: 'c4',
      title: 'Olahraga',
      detail: 'Kategori',
      icon: 'category',
      tone: 'lilac',
    });
  });
});
