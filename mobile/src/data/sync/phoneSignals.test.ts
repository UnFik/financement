import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network';
import { AppState } from 'react-native';
import { phoneSignals } from './phoneSignals';

jest.mock('expo-network', () => ({
  addNetworkStateListener: jest.fn(),
  getNetworkStateAsync: jest.fn(),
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

it('only the state "active" is the front', () => {
  const add = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove } as never);
  const listener = jest.fn();
  phoneSignals.onFrontChange(listener);
  const change = add.mock.lastCall?.[1];
  for (const state of ['active', 'inactive', 'background'] as const) change?.(state);
  expect(listener.mock.calls).toEqual([[true], [false], [false]]);
});
