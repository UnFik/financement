import type { PropsWithChildren } from 'react';
import { DataProvider } from '@/hooks/DataProvider';
import { useAppStart } from '@/hooks/useAppStart';
import { useDayStart } from '@/hooks/useToday';
import { StartError } from './StartError';

function DayStart({ children }: PropsWithChildren) {
  useDayStart();
  return children;
}

export function AppFrame({ children }: PropsWithChildren) {
  const start = useAppStart();
  if (start.status === 'loading') return null;
  if (start.status === 'failed') return <StartError {...start} />;
  return (
    <DataProvider {...start.data}>
      <DayStart>{children}</DayStart>
    </DataProvider>
  );
}
