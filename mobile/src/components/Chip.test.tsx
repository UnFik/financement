import { fireEvent, render, screen } from '@testing-library/react-native';
import { AddChip, Chip } from './Chip';
import { iconPaths } from './iconPaths';

const drawnPaths = () =>
  screen.container.queryAll(({ type }) => type === 'RNSVGPath').map(({ props }) => props.d);

describe('Chip', () => {
  it('AKSES-1: is 48 in height, and shows its state with a mark and not only with a colour', async () => {
    await render(<Chip label="Tunai" onPress={jest.fn()} />);
    const chip = screen.getByRole('button', { name: 'Tunai' });
    expect(chip).toHaveStyle({ minHeight: 48 });
    expect(chip).not.toBeSelected();
    expect(drawnPaths()).toEqual([]);

    await screen.rerender(<Chip label="Tunai" isSelected onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Tunai' })).toBeSelected();
    expect(drawnPaths()).toEqual([iconPaths.check]);
  });

  it('calls its action, but not when it is off', async () => {
    const onPress = jest.fn();
    await render(<Chip label="Tunai" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button'));
    await screen.rerender(<Chip label="Tunai" isDisabled onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('has a different chip to add a choice', async () => {
    const onPress = jest.fn();
    await render(<AddChip label="Tambah" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Tambah' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(drawnPaths()).toEqual([iconPaths.add]);
  });
});
