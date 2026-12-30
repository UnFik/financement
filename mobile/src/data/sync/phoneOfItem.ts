import type { Sql } from '@/data/database/types';
import type { ItemRef } from './outbox';
import { readState } from './syncState';
import { readVersions } from './versionRows';

export interface PhoneOfChange {
  readonly phoneName: string | null;
  readonly isThisPhone: boolean;
}

export type PhoneOf = (phone: string) => PhoneOfChange;

export async function readPhoneNames(sql: Sql): Promise<PhoneOf> {
  const state = await readState(sql);
  const names = await sql.all<{ id: string; name: string | null }>(
    'SELECT phone_id AS id, name FROM sync_phones',
  );
  return (phone) => ({
    phoneName: names.find((entry) => entry.id === phone)?.name ?? null,
    isThisPhone: phone === state?.phone_id,
  });
}

async function readPhoneIdOfItem(sql: Sql, item: ItemRef): Promise<string | null> {
  const isUnsent = await sql.first('SELECT 1 FROM sync_outbox WHERE type = ? AND item_id = ?', [
    item.type,
    item.id,
  ]);
  const shown = isUnsent ? null : (await readVersions(sql, item)).resolution.shown;
  return shown?.phone ?? null;
}

export async function readPhoneOfItem(
  sql: Sql,
  phoneOf: PhoneOf,
  item: ItemRef,
): Promise<PhoneOfChange> {
  const phone = await readPhoneIdOfItem(sql, item);
  return phone === null ? { phoneName: null, isThisPhone: true } : phoneOf(phone);
}

export async function countPhonesOfItems(sql: Sql, items: readonly ItemRef[]): Promise<number> {
  const thisPhone = (await readState(sql))?.phone_id;
  const phones = new Set<string | undefined>();
  for (const item of items) phones.add((await readPhoneIdOfItem(sql, item)) ?? thisPhone);
  return phones.size;
}
