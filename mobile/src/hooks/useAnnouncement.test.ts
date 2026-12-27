import { renderHook } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { useAnnouncement } from './useAnnouncement';

describe('useAnnouncement', () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
  const show = (first: string | undefined, saysFirst = false) =>
    renderHook(({ text }: { text?: string }) => useAnnouncement(text, { saysFirst }), {
      initialProps: { text: first },
    });
  const said = () => announce.mock.calls.map(([text]) => text);

  beforeEach(() => {
    announce.mockReset();
    jest.replaceProperty(Platform, 'OS', 'ios');
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('AKSES-5: says a new text one time on iPhone', async () => {
    const { rerender } = await show('Sisa Rp 100.000 belum dibagi');
    expect(said()).toEqual([]);
    await rerender({ text: 'Sisa Rp 30.000 belum dibagi' });
    await rerender({ text: 'Sisa Rp 30.000 belum dibagi' });
    expect(said()).toEqual(['Sisa Rp 30.000 belum dibagi']);
  });

  it('AKSES-5: says an error again after it went away', async () => {
    const { rerender } = await show(undefined);
    await rerender({ text: 'Isi nominal di atas nol' });
    await rerender({ text: undefined });
    await rerender({ text: 'Isi nominal di atas nol' });
    expect(said()).toEqual(['Isi nominal di atas nol', 'Isi nominal di atas nol']);
  });

  it('says the first text only when the caller asks for it', async () => {
    await show('Belum tersimpan', true);
    expect(said()).toEqual(['Belum tersimpan']);
  });

  it('AKSES-5: says nothing on Android, because the live region does it', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const { rerender } = await show('one', true);
    await rerender({ text: 'two' });
    expect(said()).toEqual([]);
  });
});
