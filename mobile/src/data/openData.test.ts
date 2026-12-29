import { randomUUID } from 'expo-crypto';
import { getItemAsync } from 'expo-secure-store';
import { createNodeDriver } from '@/test/nodeDriver';
import { todayOf } from './context';
import { openData, phoneTimeZone, replaceData, startNewData, toHex } from './openData';

const mockConnect = jest.fn();
let mockTimeZone: string | null = 'Asia/Jakarta';

jest.mock('./database/expoDriver', () => ({
  connectExpo: (name: string) => mockConnect(name),
}));
jest.mock('expo-crypto', () => ({
  getRandomBytesAsync: jest.fn(),
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));
jest.mock('expo-localization', () => ({ getCalendars: () => [{ timeZone: mockTimeZone }] }));
jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn() }));

describe('openData', () => {
  beforeEach(() => {
    mockConnect.mockImplementation(async () => createNodeDriver());
    mockTimeZone = 'Asia/Jakarta';
  });

  it('opens the database with the tables, the clock, the ids and the time zone', async () => {
    const { context, isEncrypted } = await openData();
    expect(isEncrypted).toBe(false);
    expect(await context.database.all('SELECT * FROM wallets')).toEqual([]);
    expect(Math.abs(context.now() - Date.now())).toBeLessThan(1_000);
    expect(context.timeZone()).toBe('Asia/Jakarta');
    expect(context.newId()).not.toBe(context.newId());
    expect(context.newId()).toHaveLength(randomUUID().length);
    await context.database.close();
  });

  it('refuses a new file without encryption', async () => {
    await expect(startNewData()).rejects.toThrow('encryption_missing');
    await expect(replaceData()).rejects.toThrow('encryption_missing');
  });

  it('SINK-9: a problem with the old files does not stop the start', async () => {
    jest.mocked(getItemAsync).mockRejectedValueOnce(new Error('locked'));
    const { context } = await openData();
    expect(getItemAsync).toHaveBeenCalledWith('database-files-to-delete');
    await context.database.close();
  });

  it('follows the time zone of the phone', () => {
    mockTimeZone = 'Asia/Jayapura';
    expect(phoneTimeZone()).toBe('Asia/Jayapura');
    mockTimeZone = null;
    expect(phoneTimeZone()).toBe('Asia/Jakarta');
  });

  it('TGL-1: gives the local date of the phone at 00.30', () => {
    const now = () => Date.UTC(2026, 11, 31, 17, 30);
    expect(todayOf({ now, timeZone: phoneTimeZone })).toBe('2027-01-01');
  });

  it('makes a key text of two digits for each byte', () => {
    expect(toHex(Uint8Array.from([0, 15, 255]))).toBe('000fff');
  });
});
