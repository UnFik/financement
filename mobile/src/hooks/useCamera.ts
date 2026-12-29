import { useCameraPermissions } from 'expo-camera';
import { useEffect, useEffectEvent, useRef } from 'react';
import { AppState } from 'react-native';

export function useCamera(): boolean | null {
  const [permission, ask, read] = useCameraPermissions();
  const isAsked = useRef(false);
  const isAllowed = permission?.granted ?? null;
  const canAsk = permission?.canAskAgain === true;

  useEffect(() => {
    if (isAllowed !== false || !canAsk || isAsked.current) return;
    isAsked.current = true;
    void ask();
  }, [isAllowed, canAsk, ask]);

  const readAgain = useEffectEvent(() => void read());
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') readAgain();
    });
    return () => subscription.remove();
  }, []);

  return isAllowed;
}
