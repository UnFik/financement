import { deleteDatabaseAsync, openDatabaseAsync } from 'expo-sqlite';
import type { Driver } from './types';

export async function connectExpo(name: string): Promise<Driver> {
  const connection = await openDatabaseAsync(name, { useNewConnection: true });
  return {
    execute: (source) => connection.execAsync(source),
    run: async (source, params = []) => {
      const { changes } = await connection.runAsync(source, [...params]);
      return { changes };
    },
    first: (source, params = []) => connection.getFirstAsync(source, [...params]),
    all: (source, params = []) => connection.getAllAsync(source, [...params]),
    close: () => connection.closeAsync(),
  };
}

export async function deleteExpoFile(name: string): Promise<void> {
  const connection = await openDatabaseAsync(name, { useNewConnection: true });
  await connection.closeAsync();
  await deleteDatabaseAsync(name);
}
