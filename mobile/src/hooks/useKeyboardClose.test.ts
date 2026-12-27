import { renderHook } from '@testing-library/react-native';
import { Keyboard } from 'react-native';
import { useKeyboardClose } from './useKeyboardClose';

describe('useKeyboardClose', () => {
  it('tells the caller when the keyboard of the phone closes', async () => {
    const remove = jest.fn();
    const listen = jest
      .spyOn(Keyboard, 'addListener')
      .mockReturnValue({ remove } as unknown as ReturnType<typeof Keyboard.addListener>);
    const onClose = jest.fn();
    const { unmount } = await renderHook(() => useKeyboardClose(onClose));
    const [event, tell] = listen.mock.calls[0] ?? [];
    expect(event).toBe('keyboardDidHide');
    tell?.({} as Parameters<NonNullable<typeof tell>>[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
    await unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
