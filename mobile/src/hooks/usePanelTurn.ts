import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

export const CLOSE_LIMIT_MS = 1000;

const shown = new Set<symbol>();
const waiting = new Set<symbol>();
const closing = new Map<symbol, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function showWaiting(): void {
  if (closing.size > 0) return;
  waiting.forEach((id) => shown.add(id));
  waiting.clear();
  listeners.forEach((listener) => listener());
}

function finishClose(id: symbol): void {
  clearTimeout(closing.get(id));
  if (closing.delete(id)) showWaiting();
}

function open(id: symbol): () => void {
  waiting.add(id);
  showWaiting();
  return () => {
    waiting.delete(id);
    if (shown.delete(id) && Platform.OS === 'ios') {
      closing.set(
        id,
        setTimeout(() => finishClose(id), CLOSE_LIMIT_MS),
      );
    }
  };
}

export function usePanelTurn(isOpen: boolean) {
  const [id] = useState(() => Symbol('panel'));
  const isShown = useSyncExternalStore(subscribe, () => shown.has(id));

  useLayoutEffect(() => {
    if (isOpen) return open(id);
  }, [id, isOpen]);

  return { visible: isOpen && isShown, onDismiss: () => finishClose(id) };
}
