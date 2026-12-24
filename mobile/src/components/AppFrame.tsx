import type { PropsWithChildren } from 'react';
import { DataProvider } from '@/hooks/DataProvider';
import { useAppStart } from '@/hooks/useAppStart';
import { StartError } from './StartError';

export function AppFrame({ children }: PropsWithChildren) {
  const start = useAppStart();
  if (start.status === 'loading') return null;
  if (start.status === 'failed') return <StartError {...start} />;
  return <DataProvider {...start.data}>{children}</DataProvider>;
}
