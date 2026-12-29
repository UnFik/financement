import {
  AFTER_WRITE,
  LONGEST_WAIT,
  startSyncSchedule,
  waitAfter,
  WHILE_OPEN,
  type SyncSchedule,
} from './syncSchedule';
import type { SyncOutcome } from './syncNow';

const done: SyncOutcome = { code: 'done' };
const failed = (reason = 'no_connection', waitSeconds: number | null = null): SyncOutcome => ({
  code: 'failed',
  reason,
  waitSeconds,
});

let schedule: SyncSchedule | null = null;

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  schedule?.stop();
  jest.useRealTimers();
});

async function open({ isOnline = true, outcome = done, isAutomatic = true } = {}) {
  const phone = { isOnline, isInFront: true, outcome };
  const listeners = { online: (_: boolean) => {}, front: (_: boolean) => {} };
  let answer = (_: SyncOutcome) => {};
  const sync = jest.fn(() =>
    isAutomatic
      ? Promise.resolve(phone.outcome)
      : new Promise<SyncOutcome>((resolve) => (answer = resolve)),
  );
  const onChange = jest.fn();
  const onSynced = jest.fn();
  const removeOnline = jest.fn();
  const removeFront = jest.fn();
  const started = startSyncSchedule({
    sync,
    onChange,
    onSynced,
    random: () => 0,
    signals: {
      isOnline: () => Promise.resolve(phone.isOnline),
      isInFront: () => phone.isInFront,
      onOnlineChange: (listener) => {
        listeners.online = listener;
        return removeOnline;
      },
      onFrontChange: (listener) => {
        listeners.front = listener;
        return removeFront;
      },
    },
  });
  schedule = started;
  const pass = (time: number) => jest.advanceTimersByTimeAsync(time);
  await pass(0);
  return {
    ...started,
    phone,
    sync,
    onChange,
    onSynced,
    removeOnline,
    removeFront,
    pass,
    answer: (outcomeOfSync: SyncOutcome) => answer(outcomeOfSync),
    setOnline: async (next: boolean) => {
      phone.isOnline = next;
      listeners.online(next);
      await pass(0);
    },
    setFront: async (next: boolean) => {
      phone.isInFront = next;
      listeners.front(next);
      await pass(0);
    },
  };
}

it('SINK-3: syncs at the start and each 60 s while the app is open', async () => {
  const { sync, pass, onSynced } = await open();
  expect(sync).toHaveBeenCalledTimes(1);
  await pass(WHILE_OPEN - 1);
  expect(sync).toHaveBeenCalledTimes(1);
  await pass(1);
  expect(sync).toHaveBeenCalledTimes(2);
  expect(onSynced).toHaveBeenCalledTimes(2);
});

it('SINK-3: syncs 2 s after the first of some writes, and again for a write during the sync', async () => {
  const { sync, pass, noteWrite, answer } = await open({ isAutomatic: false });
  answer(done);
  await pass(0);
  noteWrite();
  await pass(1_000);
  noteWrite();
  await pass(AFTER_WRITE - 1_001);
  expect(sync).toHaveBeenCalledTimes(1);
  await pass(1);
  expect(sync).toHaveBeenCalledTimes(2);

  noteWrite();
  await pass(10_000);
  expect(sync).toHaveBeenCalledTimes(2);
  answer(done);
  await pass(AFTER_WRITE);
  expect(sync).toHaveBeenCalledTimes(3);
});

it('SINK-3: does nothing in the background and syncs when the app comes to the front', async () => {
  const { sync, pass, setFront, noteWrite } = await open();
  await setFront(false);
  noteWrite();
  await pass(10 * WHILE_OPEN);
  expect(sync).toHaveBeenCalledTimes(1);
  await setFront(true);
  expect(sync).toHaveBeenCalledTimes(2);
});

it('SINK-4: without internet waits for the internet and tells the user', async () => {
  const { sync, pass, setOnline, getActivity, noteWrite } = await open({ isOnline: false });
  noteWrite();
  await pass(10 * WHILE_OPEN);
  expect(sync).not.toHaveBeenCalled();
  expect(getActivity()).toEqual({ isRunning: false, trouble: 'no_internet', reason: null });
  await setOnline(true);
  expect(sync).toHaveBeenCalledTimes(1);
  expect(getActivity()).toEqual({ isRunning: false, trouble: null, reason: null });
});

it('SINK-4: "Sinkronkan sekarang" without internet tries one time and still tells "no internet"', async () => {
  const phone = await open({ isOnline: false, outcome: failed() });
  expect(await phone.syncNow()).toEqual(failed());
  expect(phone.getActivity()).toMatchObject({ trouble: 'no_internet' });
  await phone.pass(LONGEST_WAIT);
  expect(phone.sync).toHaveBeenCalledTimes(1);
});

it('waits 2, 4, 8 s and up to 5 minutes after errors, also after a write', async () => {
  const { sync, pass, noteWrite, getActivity, phone } = await open({ outcome: failed() });
  expect(getActivity()).toEqual({
    isRunning: false,
    trouble: 'server_not_reached',
    reason: 'no_connection',
  });
  let count = 1;
  for (const wait of [2, 4, 8, 16, 32, 64, 128, 256, 300, 300]) {
    noteWrite();
    await pass(wait * 1_000 - 1);
    expect(sync).toHaveBeenCalledTimes(count);
    await pass(1);
    count += 1;
    expect(sync).toHaveBeenCalledTimes(count);
  }
  phone.outcome = done;
  await pass(LONGEST_WAIT);
  expect(getActivity()).toMatchObject({ trouble: null });
  await pass(WHILE_OPEN);
  expect(sync).toHaveBeenCalledTimes(count + 2);
});

it('has a random part that never makes a wait longer than 5 minutes', () => {
  expect([0, 0.5, 1].map((random) => waitAfter(1, random))).toEqual([2_000, 1_750, 1_500]);
  expect(waitAfter(50, 0)).toBe(LONGEST_WAIT);
  expect(waitAfter(50, 1)).toBe(LONGEST_WAIT * 0.75);
});

it('obeys the wait of the server, but "Sinkronkan sekarang" does not wait', async () => {
  const phone = await open({ outcome: failed('too_many_requests', 600) });
  expect(phone.getActivity()).toMatchObject({ trouble: 'refused', reason: 'too_many_requests' });
  await phone.setFront(false);
  await phone.setFront(true);
  await phone.pass(599_999);
  expect(phone.sync).toHaveBeenCalledTimes(1);
  phone.phone.outcome = done;
  expect(await phone.syncNow()).toEqual(done);
  expect(phone.sync).toHaveBeenCalledTimes(2);
  await phone.pass(WHILE_OPEN);
  expect(phone.sync).toHaveBeenCalledTimes(3);
});

it('a second tap joins the sync that runs', async () => {
  const { sync, pass, syncNow, getActivity, onChange, answer } = await open({ isAutomatic: false });
  expect(getActivity().isRunning).toBe(true);
  const taps = [syncNow(), syncNow()];
  answer(done);
  expect(await Promise.all(taps)).toEqual([done, done]);
  expect(sync).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls.map(([{ isRunning }]) => isRunning)).toEqual([true, false]);
  await pass(0);
});

it('a phone without an account reads nothing again', async () => {
  const { onSynced, onChange, getActivity } = await open({ outcome: { code: 'not_ready' } });
  expect(onSynced).not.toHaveBeenCalled();
  expect(getActivity().trouble).toBeNull();
  expect(onChange).toHaveBeenCalledTimes(2);
});

it('PRIV-1: an error of the app has only a code', async () => {
  const phone = await open();
  phone.sync.mockRejectedValueOnce(new Error('Kopi 20000'));
  expect(await phone.syncNow()).toEqual(failed('app_error'));
  expect(JSON.stringify(phone.onChange.mock.calls)).not.toContain('Kopi');
});

it('stops all timers and listeners', async () => {
  const phone = await open();
  phone.stop();
  phone.noteWrite();
  await phone.pass(10 * WHILE_OPEN);
  expect(phone.sync).toHaveBeenCalledTimes(1);
  expect(phone.removeOnline).toHaveBeenCalledTimes(1);
  expect(phone.removeFront).toHaveBeenCalledTimes(1);
});
