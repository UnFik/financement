import { skipToken, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

const key = ['syncWarned'];
const NONE: readonly string[] = [];

export function addSyncWarned(client: QueryClient, categoryIds: readonly string[]) {
  client.setQueryDefaults(key, { gcTime: Infinity });
  client.setQueryData<readonly string[]>(key, (ids = NONE) => [
    ...new Set([...ids, ...categoryIds]),
  ]);
}

export function useSyncWarned() {
  const client = useQueryClient();
  const { data = NONE } = useQuery<readonly string[]>({
    queryKey: key,
    queryFn: skipToken,
    gcTime: Infinity,
  });
  return { ids: data, clear: () => client.setQueryData(key, NONE) };
}
