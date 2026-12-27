import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { iconPaths } from './iconPaths';
import { Notice, type NoticeKind } from './Notice';

const text = 'Isi nominal dulu.';

describe('Notice', () => {
  it.each<[NoticeKind, string]>([
    ['info', 'polite'],
    ['warning', 'polite'],
    ['success', 'polite'],
    ['error', 'assertive'],
  ])('AKSES-5: the screen reader reads a new notice of the kind "%s"', async (kind, region) => {
    await render(<Notice kind={kind} title="Periksa lagi" text={text} />);
    const message = screen.getByLabelText(`Periksa lagi. ${text}`);
    expect(message.props.accessibilityLiveRegion).toBe(region);
  });

  it('AKSES-1: shows an error with a mark and with the role "alert"', async () => {
    await render(<Notice kind="error" text={text} />);
    expect(screen.getByRole('alert', { name: text })).toBeOnTheScreen();
    const [path] = screen.container.queryAll(({ type }) => type === 'RNSVGPath');
    expect(path?.props.d).toBe(iconPaths.warning);
  });

  it('can have one action', async () => {
    const onPress = jest.fn();
    await render(
      <Notice kind="success" text="Tersimpan" action={{ label: 'Urungkan', onPress }} />,
    );
    const button = screen.getByRole('button', { name: 'Urungkan' });
    expect(button).toHaveStyle({ minHeight: 48 });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['error', ['Belum tersimpan. Isianmu masih ada.']],
    ['success', ['Belum tersimpan. Isianmu masih ada.']],
    ['info', []],
  ] as const)('AKSES-5: on iPhone, %s says %j', async (kind, said) => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
    announce.mockReset();
    await render(<Notice kind={kind} title="Belum tersimpan" text="Isianmu masih ada." />);
    expect(announce.mock.calls.map(([text]) => text)).toEqual(said);
  });
});
