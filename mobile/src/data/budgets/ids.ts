import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToId, join, toHex, toUtf8 } from '@/data/crypto/bytes';
import type { LocalDate } from '@/domain/localDate';
import { comparisonKey } from '@/domain/sync/values';
import type { MoveValues } from '@/domain/budgets/budgetValues';

const ID_BYTES = 16;
const TAG_BYTES = 8;

export function namedId(name: string, text: string, version: 'v2' | 'v3' = 'v2'): string {
  const bytes = sha256(
    join(toUtf8(`financement/${version}/${name}`), new Uint8Array(1), toUtf8(text)),
  ).slice(0, ID_BYTES);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x80;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  return bytesToId(new Uint8Array(bytes));
}

export const limitId = (categoryId: string, periodStart: LocalDate, tag: string) =>
  namedId('limit', `${categoryId}\n${periodStart}\n${tag}`);

export const moveId = ({ source_id, target_id, amount, bases }: MoveValues) =>
  namedId('move', comparisonKey('move', { source_id, target_id, amount, bases }));

export const warningId = (limit: string, threshold: 80 | 100) =>
  namedId('warning', `${limit}\n${threshold}`);

export const startDayId = () => namedId('start-day', '');

export const planTag = (text: string) => toHex(sha256(toUtf8(text)).slice(0, TAG_BYTES));
