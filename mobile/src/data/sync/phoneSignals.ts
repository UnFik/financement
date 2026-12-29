import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from 'expo-network';
import { AppState } from 'react-native';
import type { PhoneSignals } from './syncSchedule';

const isConnected = ({ isConnected: hasNetwork, isInternetReachable }: NetworkState) =>
  hasNetwork !== false && isInternetReachable !== false;

export const phoneSignals: PhoneSignals = {
  isOnline: async () => isConnected(await getNetworkStateAsync()),
  isInFront: () => AppState.currentState === 'active',
  onOnlineChange: (listener) => {
    const subscription = addNetworkStateListener((state) => listener(isConnected(state)));
    return () => subscription.remove();
  },
  onFrontChange: (listener) => {
    const subscription = AppState.addEventListener('change', (state) =>
      listener(state === 'active'),
    );
    return () => subscription.remove();
  },
};
