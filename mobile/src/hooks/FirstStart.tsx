import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useState,
  type PropsWithChildren,
} from 'react';
import type { CodeAnswer } from '@/data/sync/codeQuestion';
import { finishStart } from '@/data/sync/start';
import { SyncError } from '@/data/sync/syncRequest';
import { useSyncSend } from './queries/useSyncState';
import { useSync } from './SyncProvider';

const AFTER_FAILURE = 60_000;

interface FirstStart {
  readonly isWaiting: boolean;
  readonly isSending: boolean;
  readonly send: (answer: CodeAnswer, onError: (error: Error) => void) => void;
  readonly sendAgain: () => void;
}

const Context = createContext<FirstStart>({
  isWaiting: false,
  isSending: false,
  send: () => undefined,
  sendAgain: () => undefined,
});

export function FirstStartProvider({ children }: PropsWithChildren) {
  const { activity, syncNow } = useSync();
  const { send: finish, isPending } = useSyncSend(finishStart);
  const [answer, setAnswer] = useState<CodeAnswer | null>(null);
  const isOffline = activity.trouble === 'no_internet';
  const [wasOffline, setWasOffline] = useState(isOffline);

  const send = (next: CodeAnswer, onError?: (error: Error) => void) => {
    setWasOffline(isOffline);
    finish(next, {
      onSuccess: () => {
        setAnswer(null);
        void syncNow();
      },
      onError: (error) => {
        const isUncertain = error instanceof SyncError && error.isUncertain;
        setAnswer(isUncertain ? next : null);
        if (!isUncertain) onError?.(error);
      },
    });
  };
  const sendAgain = () => {
    if (answer) send(answer);
  };
  const isReady = answer !== null && !isPending && !isOffline;
  const wait = wasOffline ? 0 : AFTER_FAILURE;
  useTimer(sendAgain, isReady ? wait : null);

  return (
    <Context value={{ isWaiting: answer !== null, isSending: isPending, send, sendAgain }}>
      {children}
    </Context>
  );
}

function useTimer(action: () => void, wait: number | null) {
  const run = useEffectEvent(action);
  useEffect(() => {
    if (wait === null) return undefined;
    const timer = setTimeout(run, wait);
    return () => clearTimeout(timer);
  }, [wait]);
}

export const useFirstStart = () => use(Context);
