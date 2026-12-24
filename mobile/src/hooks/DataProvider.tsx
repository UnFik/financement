import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { createContext, use, useState, type PropsWithChildren } from 'react';
import type { DataContext } from '@/data/context';
import { createQueryClient } from './queryClient';

const Context = createContext<DataContext | null>(null);
const EncryptionContext = createContext(true);

interface DataProviderProps extends PropsWithChildren {
  context: DataContext;
  isEncrypted?: boolean;
  client?: QueryClient;
}

export function DataProvider({ context, isEncrypted = true, client, children }: DataProviderProps) {
  const [ownClient] = useState(() => client ?? createQueryClient());
  return (
    <Context value={context}>
      <EncryptionContext value={isEncrypted}>
        <QueryClientProvider client={ownClient}>{children}</QueryClientProvider>
      </EncryptionContext>
    </Context>
  );
}

export function useData(): DataContext {
  const context = use(Context);
  if (!context) throw new Error('Put this component in a DataProvider.');
  return context;
}

export function useIsEncrypted(): boolean {
  return use(EncryptionContext);
}
