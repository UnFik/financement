import { getRandomBytesAsync, randomUUID } from 'expo-crypto';
import { getCalendars } from 'expo-localization';
import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store';
import type { DataContext } from './context';
import { connectExpo, deleteExpoFile } from './database/expoDriver';
import {
  deleteOldFiles,
  openDatabase,
  replaceDatabase,
  startNewDatabase,
  type FillDatabase,
  type OpenedDatabase,
  type ReplaceOptions,
} from './database/openDatabase';
import { migrations } from './migrations';

export interface OpenedData {
  context: DataContext;
  isEncrypted: boolean;
}

export interface ReplacedData extends OpenedData {
  deleteOld: () => Promise<void>;
}

const KEY_BYTES = 32;

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function phoneTimeZone(): string {
  return getCalendars()[0]?.timeZone ?? 'Asia/Jakarta';
}

const options: ReplaceOptions = {
  connect: connectExpo,
  isRelease: !__DEV__,
  keyStore: {
    read: (name) => getItemAsync(name),
    save: (name, value) => setItemAsync(name, value),
    remove: (name) => deleteItemAsync(name),
  },
  deleteFile: deleteExpoFile,
  migrations,
  newKey: async () => toHex(await getRandomBytesAsync(KEY_BYTES)),
};

const toData = ({ database, isEncrypted }: OpenedDatabase): OpenedData => ({
  context: { database, now: Date.now, newId: randomUUID, timeZone: phoneTimeZone },
  isEncrypted,
});

export async function openData(): Promise<OpenedData> {
  await deleteOldFiles(options).catch(() => undefined);
  return toData(await openDatabase(options));
}

export async function startNewData(): Promise<OpenedData> {
  return toData(await startNewDatabase(options));
}

export async function replaceData(fill?: FillDatabase): Promise<ReplacedData> {
  const opened = toData(await replaceDatabase(options, fill));
  return { ...opened, deleteOld: () => deleteOldFiles(options) };
}
