import { DatabaseSync } from 'node:sqlite';
import type { Driver } from '@/data/database/types';

export function createNodeDriver(connection = new DatabaseSync(':memory:')): Driver {
  return {
    execute: async (source) => connection.exec(source),
    run: async (source, params = []) => {
      const { changes } = connection.prepare(source).run(...params);
      return { changes: Number(changes) };
    },
    first: async <Row>(source: string, params: readonly (string | number | null)[] = []) =>
      (connection.prepare(source).get(...params) as Row | undefined) ?? null,
    all: async <Row>(source: string, params: readonly (string | number | null)[] = []) =>
      connection.prepare(source).all(...params) as Row[],
    close: async () => connection.close(),
  };
}
