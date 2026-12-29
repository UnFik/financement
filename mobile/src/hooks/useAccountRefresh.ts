import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';
import { checkAccount } from '@/data/server/accountRepository';
import { useData } from './DataProvider';
import { useReplaceData } from './useReplaceData';
import { accountKey, useAccount } from './queries/useAccount';

const AFTER_FAILURE = 60_000;
const DURING_PROOF = 30_000;

export function useAccountRefresh(): void {
  const context = useData();
  const replace = useReplaceData();
  const client = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const { data: account } = useAccount();
  const isWatched =
    account != null && (!account.endReason || account.endReason === 'account_deleted');

  const isDeleting = Boolean(account?.deletionChoice && !account.endReason);

  const check = useEffectEvent(async (): Promise<number | null> => {
    try {
      const result = await checkAccount(context, replace);
      if (result === 'no_session') return null;
      await client.invalidateQueries({ queryKey: result === 'ended' ? undefined : accountKey });
      if (result === 'ended' && !/^\/(account|password-reset)/.test(pathname))
        router.navigate('/account');
      return result === 'waits_for_proof' ? DURING_PROOF : null;
    } catch {
      return AFTER_FAILURE;
    }
  });

  useEffect(() => {
    if (!isWatched) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isStopped = false;
    const update = async () => {
      clearTimeout(timer);
      const delay = await check();
      clearTimeout(timer);
      if (!isStopped && delay && AppState.currentState !== 'background') {
        timer = setTimeout(() => void update(), delay);
      }
    };
    void update();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void update();
      else clearTimeout(timer);
    });
    return () => {
      isStopped = true;
      clearTimeout(timer);
      subscription.remove();
    };
  }, [isWatched, isDeleting]);
}
