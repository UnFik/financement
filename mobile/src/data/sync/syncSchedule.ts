import type { SyncOutcome } from './syncNow';

export const AFTER_WRITE = 2_000;
export const WHILE_OPEN = 60_000;
export const LONGEST_WAIT = 300_000;
const FIRST_WAIT = 2_000;
const RANDOM_PART = 0.25;
const unreachable = ['no_connection', 'no_answer', 'answer_not_correct', 'server_error'];

export interface PhoneSignals {
  readonly isOnline: () => Promise<boolean>;
  readonly isInFront: () => boolean;
  readonly onOnlineChange: (listener: (isOnline: boolean) => void) => () => void;
  readonly onFrontChange: (listener: (isInFront: boolean) => void) => () => void;
}

export type SyncTrouble = 'no_internet' | 'server_not_reached' | 'refused';

export interface SyncActivity {
  readonly isRunning: boolean;
  readonly trouble: SyncTrouble | null;
  readonly reason: string | null;
}

export interface SyncScheduleOptions {
  readonly sync: () => Promise<SyncOutcome>;
  readonly signals: PhoneSignals;
  readonly onChange: (activity: SyncActivity) => void;
  readonly onSynced: () => void;
  readonly random?: () => number;
}

export interface SyncSchedule {
  readonly getActivity: () => SyncActivity;
  readonly syncNow: () => Promise<SyncOutcome>;
  readonly noteWrite: () => void;
  readonly stop: () => void;
}

export function waitAfter(failures: number, random: number): number {
  const longest = Math.min(FIRST_WAIT * 2 ** (failures - 1), LONGEST_WAIT);
  return Math.round(longest * (1 - RANDOM_PART * random));
}

export function startSyncSchedule({
  sync,
  signals,
  onChange,
  onSynced,
  random = Math.random,
}: SyncScheduleOptions): SyncSchedule {
  let isOnline = true;
  let isKnown = false;
  let isStopped = false;
  let isWritten = false;
  let failures = 0;
  let retryAt = 0;
  let serverWaitsUntil = 0;
  let nextAt = Infinity;
  let failure: string | null = null;
  let running: Promise<SyncOutcome> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let activity: SyncActivity = { isRunning: false, trouble: null, reason: null };

  const findTrouble = (): SyncTrouble | null => {
    if (!isOnline) return 'no_internet';
    if (!failure) return null;
    return unreachable.includes(failure) ? 'server_not_reached' : 'refused';
  };

  const show = () => {
    const next = { isRunning: running !== null, trouble: findTrouble(), reason: failure };
    const isEqual =
      next.isRunning === activity.isRunning &&
      next.trouble === activity.trouble &&
      next.reason === activity.reason;
    if (isStopped || isEqual) return;
    activity = next;
    onChange(activity);
  };

  const forgetTimer = () => {
    clearTimeout(timer);
    nextAt = Infinity;
  };

  const plan = (delay: number) => {
    if (isStopped || running || !isOnline || !signals.isInFront()) return;
    const time = Math.max(Date.now() + delay, retryAt, serverWaitsUntil);
    if (time >= nextAt) return;
    clearTimeout(timer);
    nextAt = time;
    timer = setTimeout(() => void run(), time - Date.now());
  };

  const planFresh = () => {
    failures = 0;
    retryAt = 0;
    plan(0);
  };

  const finish = (outcome: SyncOutcome) => {
    running = null;
    if (outcome.code === 'failed') {
      failures += 1;
      failure = outcome.reason;
      retryAt = Date.now() + waitAfter(failures, random());
      serverWaitsUntil = Date.now() + (outcome.waitSeconds ?? 0) * 1_000;
    } else {
      failures = 0;
      failure = null;
      retryAt = 0;
      serverWaitsUntil = 0;
    }
    show();
    if (!isStopped && outcome.code !== 'not_ready') onSynced();
    plan(outcome.code === 'failed' ? 0 : isWritten ? AFTER_WRITE : WHILE_OPEN);
  };

  const attempt = async () => {
    const outcome = await sync().catch((): SyncOutcome => ({
      code: 'failed',
      reason: 'app_error',
      waitSeconds: null,
    }));
    finish(outcome);
    return outcome;
  };

  const run = () => {
    if (running) return running;
    forgetTimer();
    isWritten = false;
    running = attempt();
    show();
    return running;
  };

  const removeOnline = signals.onOnlineChange((next) => {
    isKnown = true;
    if (next === isOnline) return;
    isOnline = next;
    if (isOnline) planFresh();
    else forgetTimer();
    show();
  });
  const removeFront = signals.onFrontChange((isInFront) => {
    if (isInFront) planFresh();
    else forgetTimer();
  });

  void signals.isOnline().then(
    (answer) => {
      if (!isKnown) isOnline = answer;
      show();
      plan(0);
    },
    () => plan(0),
  );

  return {
    getActivity: () => activity,
    syncNow: () => run(),
    noteWrite: () => {
      isWritten = true;
      plan(AFTER_WRITE);
    },
    stop: () => {
      isStopped = true;
      forgetTimer();
      removeOnline();
      removeFront();
    },
  };
}
