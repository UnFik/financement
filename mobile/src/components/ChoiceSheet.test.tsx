import { fireEvent, render, screen } from '@testing-library/react-native';
import { ChoiceSheet } from './ChoiceSheet';

const onSelect = jest.fn();
const onClose = jest.fn();
const split = jest.fn();

const sheet = (isOpen = true) => (
  <ChoiceSheet
    isOpen={isOpen}
    title="Pilih kategori"
    closeLabel="Tutup"
    choices={[
      { value: 'food', title: 'Makan & Minum', detail: 'Kategori', icon: 'food', tone: 'rose' },
      { value: 'house', title: 'Rumah', icon: 'house' },
    ]}
    selected="house"
    action={{ title: 'Bagi ke beberapa kategori', icon: 'split', onPress: split }}
    onSelect={onSelect}
    onClose={onClose}
  />
);

describe('ChoiceSheet', () => {
  beforeEach(() => jest.clearAllMocks());

  it('AKSES-1: gives the selected row the state "selected" and a mark', async () => {
    await render(sheet());
    expect(screen.getByRole('radio', { name: 'Rumah' })).toBeSelected();
    expect(screen.getByRole('radio', { name: 'Rumah' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Makan & Minum, Kategori' })).not.toBeSelected();
    expect(screen.getAllByRole('radio', { selected: true })).toHaveLength(1);
  });

  it('AKSES-1: shows a row that is not possible, with its reason, and does not select it', async () => {
    await render(
      <ChoiceSheet
        isOpen
        title="Transfer ke"
        closeLabel="Tutup"
        choices={[
          {
            value: 'main',
            title: 'Rekening Utama',
            detail: 'Bank',
            disabledReason: 'Sudah dipakai di Dari',
          },
          { value: 'cash', title: 'Tunai' },
        ]}
        onSelect={onSelect}
        onClose={onClose}
      />,
    );
    const row = screen.getByRole('radio', { name: 'Rekening Utama, Bank, Sudah dipakai di Dari' });
    expect(row).toBeDisabled();
    expect(screen.getByText('Sudah dipakai di Dari')).toBeOnTheScreen();
    await fireEvent.press(row);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Tunai' })).toBeEnabled();
  });

  it('gives the value of the row that the user taps', async () => {
    await render(sheet());
    await fireEvent.press(screen.getByRole('radio', { name: 'Makan & Minum, Kategori' }));
    expect(onSelect).toHaveBeenCalledWith('food');
    await fireEvent.press(screen.getByRole('button', { name: 'Bagi ke beberapa kategori' }));
    expect(split).toHaveBeenCalledTimes(1);
  });

  it('closes with the back button of the phone and with a tap outside', async () => {
    await render(sheet());
    const [modal] = screen.container.queryAll(({ props }) => 'onRequestClose' in props);
    if (!modal) throw new Error('The modal is not there');
    await fireEvent(modal, 'requestClose');
    expect(onClose).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Tutup' }));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('shows nothing when it is closed', async () => {
    await render(sheet(false));
    expect(screen.queryByText('Pilih kategori')).toBeNull();
  });
});
