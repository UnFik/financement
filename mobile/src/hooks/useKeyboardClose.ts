import { useEffect, useEffectEvent } from 'react';
import { Keyboard } from 'react-native';

export function useKeyboardClose(onClose: () => void): void {
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => close());
    return () => subscription.remove();
  }, []);
}
