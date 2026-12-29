import { act } from '@testing-library/react-native';
import type { PhoneSignals } from '@/data/sync/syncSchedule';

type Listener = (isOn: boolean) => void;

const mockPhone = {
  isOnline: true,
  online: new Set<Listener>(),
  front: new Set<Listener>(),
};

jest.mock('@/data/sync/phoneSignals', () => {
  const listen = (listeners: Set<Listener>) => (listener: Listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const phoneSignals: PhoneSignals = {
    isOnline: async () => mockPhone.isOnline,
    isInFront: () => true,
    onOnlineChange: listen(mockPhone.online),
    onFrontChange: listen(mockPhone.front),
  };
  return { phoneSignals };
});

const tell = (listeners: Set<Listener>, isOn: boolean) =>
  act(async () => listeners.forEach((listener) => listener(isOn)));

export function setInternetBeforeStart(isOnline: boolean) {
  mockPhone.isOnline = isOnline;
}

export function setInternet(isOnline: boolean) {
  mockPhone.isOnline = isOnline;
  return tell(mockPhone.online, isOnline);
}

export const openAgain = () => tell(mockPhone.front, true);
