import { useRouter, type Href } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';

export function useGoTo(href: Href | null, allowLeave?: () => void): void {
  const router = useRouter();
  const go = useEffectEvent((target: Href) => {
    allowLeave?.();
    router.dismissTo(target);
  });
  useEffect(() => {
    if (href !== null) go(href);
  }, [href]);
}
