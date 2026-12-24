import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { createContext, use, useState, type PropsWithChildren } from 'react';
import type { DataContext } from '@/data/context';
import { createQueryClient } from './queryClient';

const Context = createContext<DataContext | null>(null);

interface DataProviderProps extends PropsWithChildren {
  context: DataContext;
  client?: QueryClient;
}

export function DataProvider({ context, client, children }: DataProviderProps) {
  const [ownClient] = useState(() => client ?? createQueryClient());
  return (
    <Context value={context}>
      <QueryClientProvider client={ownClient}>{children}</QueryClientProvider>
    </Context>
  );
}

export function useData(): DataContext {
  const context = use(Context);
  if (!context) throw new Error('Put this component in a DataProvider.');
  return context;
}
