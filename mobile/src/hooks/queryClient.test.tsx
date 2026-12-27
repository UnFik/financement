import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createTestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { useData } from './DataProvider';

function useCounts() {
  const { database } = useData();
  const client = useQueryClient();
  const count = () => database.first<{ total: number }>('SELECT count(*) AS total FROM settings');
  const first = useQuery({ queryKey: ['first'], queryFn: count });
  const second = useQuery({ queryKey: ['second'], queryFn: count });
  const add = useMutation({
    mutationFn: (key: string) => database.run('INSERT INTO settings VALUES (?, ?)', [key, 'x']),
  });
  return { totals: [first.data?.total, second.data?.total], add, client };
}

describe('query client', () => {
  it('CAT-5: reads all queries again before a write is complete', async () => {
    const wrapper = createWrapper(await createTestData());
    const { result } = await renderHook(useCounts, { wrapper });
    await waitFor(() => expect(result.current.totals).toEqual([0, 0]));
    await act(async () => {
      await result.current.add.mutateAsync('a');
      const { client } = result.current;
      expect(client.getQueryData(['first'])).toEqual({ total: 1 });
      expect(client.getQueryData(['second'])).toEqual({ total: 1 });
    });
    await waitFor(() => expect(result.current.totals).toEqual([1, 1]));
  });

  it('gives the error of a failed write one time', async () => {
    const wrapper = createWrapper(await createTestData());
    const { result } = await renderHook(useCounts, { wrapper });
    await act(async () => {
      await result.current.add.mutateAsync('a');
      await expect(result.current.add.mutateAsync('a')).rejects.toThrow('UNIQUE');
    });
    await waitFor(() => expect(result.current.totals).toEqual([1, 1]));
  });
});
