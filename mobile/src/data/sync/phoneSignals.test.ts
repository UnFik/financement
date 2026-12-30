import {
  addNetworkStateListener,
  getNetworkStateAsync,
  isAirplaneModeEnabledAsync,
  NetworkStateType,
  type NetworkState,
} from 'expo-network';
import { AppState, Platform } from 'react-native';
import { phoneSignals } from './phoneSignals';

jest.mock('expo-network', () => ({
  addNetworkStateListener: jest.fn(),
  getNetworkStateAsync: jest.fn(),
  isAirplaneModeEnabledAsync: jest.fn(),
  NetworkStateType: { NONE: 'NONE', WIFI: 'WIFI', CELLULAR: 'CELLULAR' },
}));

const remove = jest.fn();

it.each([
  [{ isConnected: true, isInternetReachable: true }, true],
  [{ isConnected: true, isInternetReachable: false }, false],
  [{ isConnected: false, isInternetReachable: false }, false],
  [{}, true],
])('SINK-4: the network %j gives %s', async (state, expected) => {
  jest.mocked(getNetworkStateAsync).mockResolvedValue(state);
  expect(await phoneSignals.isOnline()).toBe(expected);

  jest.mocked(addNetworkStateListener).mockReturnValue({ remove });
  const listener = jest.fn();
  const stop = phoneSignals.onOnlineChange(listener);
  jest.mocked(addNetworkStateListener).mock.lastCall?.[0](state);
  expect(listener).toHaveBeenCalledWith(expected);
  stop();
  expect(remove).toHaveBeenCalled();
});

describe('SINK-8: airplane mode', () => {
  const connected = { isConnected: true, isInternetReachable: true };
  const mobileData = { ...connected, type: NetworkStateType.CELLULAR };
  const wifi = { ...connected, type: NetworkStateType.WIFI };
  const gone = { isConnected: false, isInternetReachable: false, type: NetworkStateType.NONE };
  const settle = () => new Promise((resolve) => setImmediate(resolve));

  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.mocked(isAirplaneModeEnabledAsync).mockReset().mockResolvedValue(true);
  });

  function listen() {
    jest.mocked(addNetworkStateListener).mockReturnValue({ remove });
    const listener = jest.fn();
    phoneSignals.onOnlineChange(listener);
    const change = jest.mocked(addNetworkStateListener).mock.lastCall![0];
    return { listener, change: (state: NetworkState) => change(state) };
  }

  it('stays without internet while mobile data is still up', async () => {
    const { listener, change } = listen();
    for (const state of [gone, mobileData, mobileData, gone]) change(state);
    await settle();
    expect(listener.mock.calls.flat()).not.toContain(true);
    expect(listener).toHaveBeenLastCalledWith(false);
  });

  it('has no internet at the start when only mobile data is still up', async () => {
    jest.mocked(getNetworkStateAsync).mockResolvedValue(mobileData);
    expect(await phoneSignals.isOnline()).toBe(false);
  });

  it('is online with Wi-Fi that the user turns on', async () => {
    const { listener, change } = listen();
    change(wifi);
    expect(listener).toHaveBeenLastCalledWith(true);
  });

  it('is online with mobile data without airplane mode', async () => {
    jest.mocked(isAirplaneModeEnabledAsync).mockResolvedValue(false);
    const { listener, change } = listen();
    change(mobileData);
    await settle();
    expect(listener.mock.calls).toEqual([[true]]);
  });

  it('keeps the newest state when an older answer is late', async () => {
    let answer = (_: boolean) => {};
    jest
      .mocked(isAirplaneModeEnabledAsync)
      .mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { listener, change } = listen();
    change(mobileData);
    change(gone);
    answer(false);
    await settle();
    expect(listener.mock.calls).toEqual([[false]]);
  });
});

it('only the state "active" is the front', () => {
  const add = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove } as never);
  const listener = jest.fn();
  phoneSignals.onFrontChange(listener);
  const change = add.mock.lastCall?.[1];
  for (const state of ['active', 'inactive', 'background'] as const) change?.(state);
  expect(listener.mock.calls).toEqual([[true], [false], [false]]);
});
