import { act, cleanup, renderHook } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { CLOSE_LIMIT_MS, usePanelTurn } from './usePanelTurn';

type Panel = 'first' | 'second' | null;

const showPanels = (open: Panel) =>
  renderHook(
    (props: { open: Panel }) => ({
      second: usePanelTurn(props.open === 'second'),
      first: usePanelTurn(props.open === 'first'),
    }),
    { initialProps: { open } },
  );

describe('usePanelTurn', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'ios');
  });
  afterEach(async () => {
    await cleanup();
    await act(() => jest.runAllTimers());
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('shows a panel at once when no panel closes', async () => {
    const { result } = await showPanels('first');
    expect(result.current.first.visible).toBe(true);
    expect(result.current.second.visible).toBe(false);
  });

  it('shows the next panel only after the iPhone closed the panel before it', async () => {
    const { result, rerender } = await showPanels('first');
    await rerender({ open: 'second' });
    expect(result.current.first.visible).toBe(false);
    expect(result.current.second.visible).toBe(false);

    await act(() => result.current.first.onDismiss());
    expect(result.current.second.visible).toBe(true);
  });

  it('shows a panel again after its own close', async () => {
    const { result, rerender } = await showPanels('first');
    await rerender({ open: null });
    await rerender({ open: 'first' });
    expect(result.current.first.visible).toBe(false);

    await act(() => result.current.first.onDismiss());
    expect(result.current.first.visible).toBe(true);
  });

  it('shows the next panel after a limit when the iPhone gives no answer', async () => {
    const { result, rerender } = await showPanels('first');
    await rerender({ open: 'second' });
    await act(() => jest.advanceTimersByTime(CLOSE_LIMIT_MS));
    expect(result.current.second.visible).toBe(true);
  });

  it('waits for a panel that left the page while it was open', async () => {
    const page = await showPanels('first');
    await page.unmount();
    const { result } = await showPanels('second');
    expect(result.current.second.visible).toBe(false);

    await act(() => jest.advanceTimersByTime(CLOSE_LIMIT_MS));
    expect(result.current.second.visible).toBe(true);
  });

  it('does not show a panel that closed before its turn', async () => {
    const { result, rerender } = await showPanels('first');
    await rerender({ open: 'second' });
    await rerender({ open: null });
    await act(() => jest.advanceTimersByTime(CLOSE_LIMIT_MS));
    expect(result.current.second.visible).toBe(false);
  });

  it('lets a panel open above a panel that stays open', async () => {
    const editor = await renderHook(() => usePanelTurn(true));
    const { result } = await showPanels('first');
    expect(editor.result.current.visible).toBe(true);
    expect(result.current.first.visible).toBe(true);
  });

  it('does not wait on Android, which gives no event for a close', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const { result, rerender } = await showPanels('first');
    await rerender({ open: 'second' });
    expect(result.current.second.visible).toBe(true);
  });
});
