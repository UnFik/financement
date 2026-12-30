import {
  addNetworkStateListener,
  getNetworkStateAsync,
  isAirplaneModeEnabledAsync,
  NetworkStateType,
  type NetworkState,
} from 'expo-network';
import { AppState, Platform } from 'react-native';
import type { PhoneSignals } from './syncSchedule';

const isConnected = ({ isConnected: hasNetwork, isInternetReachable }: NetworkState) =>
  hasNetwork !== false && isInternetReachable !== false;

const mayBeLeftover = (state: NetworkState) =>
  Platform.OS === 'android' && isConnected(state) && state.type === NetworkStateType.CELLULAR;

const isAirplaneModeOff = () =>
  isAirplaneModeEnabledAsync().then(
    (isOn) => !isOn,
    () => true,
  );

const findOnline = async (state: NetworkState) =>
  mayBeLeftover(state) ? isAirplaneModeOff() : isConnected(state);

export const phoneSignals: PhoneSignals = {
  isOnline: async () => findOnline(await getNetworkStateAsync()),
  isInFront: () => AppState.currentState === 'active',
  onOnlineChange: (listener) => {
    let latest = 0;
    const subscription = addNetworkStateListener((state) => {
      const turn = ++latest;
      if (!mayBeLeftover(state)) return listener(isConnected(state));
      void isAirplaneModeOff().then((isOnline) => {
        if (turn === latest) listener(isOnline);
      });
    });
    return () => subscription.remove();
  },
  onFrontChange: (listener) => {
    const subscription = AppState.addEventListener('change', (state) =>
      listener(state === 'active'),
    );
    return () => subscription.remove();
  },
};
