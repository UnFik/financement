import { MutationCache, QueryClient } from '@tanstack/react-query';

export function createQueryClient(gcTime?: number): QueryClient {
  const client: QueryClient = new QueryClient({
    mutationCache: new MutationCache({ onSuccess: () => client.invalidateQueries() }),
    defaultOptions: {
      queries: { gcTime, networkMode: 'always', refetchOnMount: 'always', retry: false },
      mutations: { gcTime, networkMode: 'always', retry: false },
    },
  });
  return client;
}
