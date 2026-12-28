import { useMutation } from '@tanstack/react-query';
import type { DataContext } from '@/data/context';
import { useData } from '@/hooks/DataProvider';

export function useWrite<Input, Result>(
  write: (context: DataContext, input: Input) => Promise<Result>,
  onSuccess?: () => void,
) {
  const context = useData();
  return useMutation({ mutationFn: (input: Input) => write(context, input), onSuccess });
}
