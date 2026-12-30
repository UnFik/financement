import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { levelFor } from '@/domain/sync/contentSize';

import {
  ByteReader,
  idToBytes,
  isId,
  join,
  label,
  toHex,
  toUtf8,
  u32,
  u8,
  type Bytes,
} from './bytes';

const ITEM_TYPES = {
  wallet: 1,
  category: 2,
  record: 3,
  favorite: 4,
  phone: 5,
  note: 6,
  limit: 7,
  move: 8,
  start_day: 9,
  refund: 10,
  warning: 11,
  bill: 12,
  due: 13,
  payment: 14,
  routine: 15,
  routine_period: 16,
} as const;
const LENGTH_BYTES = 4;

export type ItemType = keyof typeof ITEM_TYPES;
export type Content = { type: ItemType; id: string; [field: string]: unknown };

export function formatOf(type: ItemType) {
  if (ITEM_TYPES[type] <= ITEM_TYPES.note) return 1;
  return ITEM_TYPES[type] <= ITEM_TYPES.warning ? 2 : 3;
}

export const hasFormat = ({ type }: Content, format: number) => format === formatOf(type);

export function itemNumber(itemsKey: Bytes, { type, id }: Pick<Content, 'type' | 'id'>) {
  return toHex(hmac(sha256, itemsKey, join(label('item'), u8(ITEM_TYPES[type]), idToBytes(id))));
}

export function packContent(content: Content): Bytes | null {
  const json = toUtf8(JSON.stringify(content));
  const level = levelFor(LENGTH_BYTES + json.length);
  if (level === null) return null;
  const packed = new Uint8Array(level);
  packed.set(u32(json.length));
  packed.set(json, LENGTH_BYTES);
  return packed;
}

export function unpackContent(packed: Bytes): Content | null {
  if (packed.length < LENGTH_BYTES) return null;
  const reader = new ByteReader(packed);
  const length = reader.number(LENGTH_BYTES);
  if (levelFor(LENGTH_BYTES + length) !== packed.length) return null;
  const json = reader.take(length);
  if (reader.take(reader.left).some((byte) => byte !== 0)) return null;
  const content = parse(json);
  return isContent(content) ? content : null;
}

function parse(json: Bytes): unknown {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(json));
  } catch {
    return null;
  }
}

function isContent(value: unknown): value is Content {
  if (typeof value !== 'object' || value === null) return false;
  const { type, id } = value as Partial<Content>;
  return typeof type === 'string' && Object.hasOwn(ITEM_TYPES, type) && isId(id);
}
