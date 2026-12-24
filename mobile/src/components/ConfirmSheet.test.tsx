import { fireEvent, render, screen } from '@testing-library/react-native';
import { ConfirmSheet } from './ConfirmSheet';

const onConfirm = jest.fn();
const onCancel = jest.fn();

const sheet = (isBusy = false) => (
  <ConfirmSheet
    isOpen
    icon="delete"
    question="Hapus catatan?"
    effect="Bisa dipulihkan selama 30 hari."
    confirmLabel="Hapus"
    cancelLabel="Batal"
    isDanger
    isBusy={isBusy}
    onConfirm={onConfirm}
    onCancel={onCancel}
  />
);

const isInButton = (element: ReturnType<typeof screen.getByText>): boolean =>
  element.props.accessibilityRole === 'button' ||
  (element.parent !== null && isInButton(element.parent));

const pressEverythingOutsideButtons = async () => {
  const outside = screen.container.queryAll((element) => !isInButton(element));
  for (const element of outside) await fireEvent.press(element);
  return outside.length;
};

describe('ConfirmSheet', () => {
  beforeEach(() => jest.clearAllMocks());

  it('does nothing after a tap outside its two buttons', async () => {
    await render(sheet());
    expect(await pressEverythingOutsideButtons()).toBeGreaterThan(5);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(screen.getByRole('header', { name: 'Hapus catatan?' })).toBeOnTheScreen();
    expect(screen.getByText('Bisa dipulihkan selama 30 hari.')).toBeOnTheScreen();
  });

  it('has one button to confirm and one button to cancel', async () => {
    await render(sheet());
    await fireEvent.press(screen.getByRole('button', { name: 'Batal' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Hapus' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('CAT-8: cannot start or stop when it is busy', async () => {
    await render(sheet(true));
    for (const button of screen.getAllByRole('button')) await fireEvent.press(button);
    const [modal] = screen.container.queryAll(({ props }) => 'onRequestClose' in props);
    if (modal) await fireEvent(modal, 'requestClose');
    expect(modal).toBeDefined();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });
});
