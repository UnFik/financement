import { createQueue, type Queue } from '@/data/database/queue';
import type { DataContext } from '@/data/context';

const turns = new WeakMap<object, Queue>();

export function takeTurn<Result>(
  { database }: Pick<DataContext, 'database'>,
  task: () => Promise<Result>,
): Promise<Result> {
  const queue = turns.get(database) ?? createQueue();
  turns.set(database, queue);
  return queue.add(task);
}
