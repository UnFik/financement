import { getRandomBytesAsync, randomUUID } from 'expo-crypto';
import { getCalendars } from 'expo-localization';
import { getItemAsync, setItemAsync } from 'expo-secure-store';
import type { DataContext } from './context';
import { connectExpo } from './database/expoDriver';
import {
  openDatabase,
  startNewDatabase,
  type OpenedDatabase,
  type OpenOptions,
} from './database/openDatabase';
import { migrations } from './migrations';

export interface OpenedData {
  context: DataContext;
  isEncrypted: boolean;
}

const KEY_BYTES = 32;

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function phoneTimeZone(): string {
  return getCalendars()[0]?.timeZone ?? 'Asia/Jakarta';
}

const options: OpenOptions = {
  connect: connectExpo,
  isRelease: !__DEV__,
  keyStore: {
    read: (name) => getItemAsync(name),
    save: (name, value) => setItemAsync(name, value),
  },
  migrations,
  newKey: async () => toHex(await getRandomBytesAsync(KEY_BYTES)),
};

const toData = ({ database, isEncrypted }: OpenedDatabase): OpenedData => ({
  context: { database, now: Date.now, newId: randomUUID, timeZone: phoneTimeZone },
  isEncrypted,
});

export async function openData(): Promise<OpenedData> {
  return toData(await openDatabase(options));
}

export async function startNewData(): Promise<OpenedData> {
  return toData(await startNewDatabase(options));
}
