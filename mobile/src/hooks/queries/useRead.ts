import { useQuery, type QueryKey } from '@tanstack/react-query';
import type { DataContext } from '@/data/context';
import { useData } from '@/hooks/DataProvider';

export function useRead<Result>(
  queryKey: QueryKey,
  read: (context: DataContext) => Promise<Result>,
) {
  const context = useData();
  return useQuery({ queryKey, queryFn: () => read(context) });
}
