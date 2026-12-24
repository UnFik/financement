import { fireEvent, render, screen } from '@testing-library/react-native';
import { EmptyState } from './EmptyState';
import { emptyPictures, type PictureName } from './emptyPictures';

const texts = { title: 'Belum ada catatan', text: 'Catat transaksi pertamamu.' };
const names = Object.keys(emptyPictures) as PictureName[];

describe('EmptyState', () => {
  it('UMUM-3: gives the next step as a button', async () => {
    const onPress = jest.fn();
    await render(<EmptyState {...texts} action={{ label: 'Catat', onPress }} />);
    expect(screen.getByRole('header', { name: texts.title })).toBeOnTheScreen();
    expect(screen.getByText(texts.text)).toBeOnTheScreen();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Catat' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('can have a second step', async () => {
    const reset = jest.fn();
    await render(
      <EmptyState
        {...texts}
        picture="search"
        action={{ label: 'Ubah filter', onPress: jest.fn() }}
        secondAction={{ label: 'Hapus filter', onPress: reset }}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Hapus filter' }));
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it.each(names)('draws the picture "%s" and hides it from the screen reader', async (picture) => {
    await render(
      <EmptyState {...texts} picture={picture} action={{ label: 'Catat', onPress: jest.fn() }} />,
    );
    const shapes = screen.container.queryAll(({ type }) =>
      ['RNSVGPath', 'RNSVGRect'].includes(String(type)),
    );
    expect(shapes).toHaveLength(emptyPictures[picture].length);
    const hidden = screen.container.queryAll(({ props }) => props['aria-hidden'] === true);
    expect(hidden).toHaveLength(1);
  });
});
