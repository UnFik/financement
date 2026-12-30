import { fireEvent, render, screen } from '@testing-library/react-native';
import { PageHeader } from './PageHeader';
import { gap, margin, touchTarget } from '@/theme';

describe('PageHeader', () => {
  it('AKSES-5: has a name for the back button and for the action', async () => {
    const goBack = jest.fn();
    const openTrash = jest.fn();
    await render(
      <PageHeader
        title="Transaksi"
        back={{ label: 'Kembali', onPress: goBack }}
        action={{ icon: 'trash', label: 'Tempat sampah', onPress: openTrash }}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Kembali' }));
    expect(goBack).toHaveBeenCalledTimes(1);
    expect(openTrash).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Tempat sampah' }));
    expect(openTrash).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Kembali' })).toHaveStyle({ width: 48, height: 48 });
  });

  it('AKSES-3: keeps a long title complete', async () => {
    const title = 'Ubah kategori Belanja Harian untuk Keluarga Besar';
    await render(<PageHeader title={title} />);
    const header = screen.getByRole('header', { name: title });
    expect(header.props.numberOfLines).toBeUndefined();
    expect(header).toHaveStyle({ flex: 1 });
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('AKSES-3: keeps the word "Pengembalian" complete at 360 dp', async () => {
    const wordWidthAtScaleOne = 131.8;
    const titleWidth = 360 - 2 * margin.button - 2 * touchTarget - 2 * gap.inline;
    await render(
      <PageHeader title="Pengembalian dana" back={{ label: 'Kembali', onPress() {} }} />,
    );
    const { maxFontSizeMultiplier } = screen.getByRole('header').props;
    expect(wordWidthAtScaleOne * maxFontSizeMultiplier).toBeLessThan(titleWidth);
  });
});
