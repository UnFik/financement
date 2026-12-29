import { sha256 } from '@noble/hashes/sha2.js';

import { ByteReader, fromHex, idToBytes, join, toHex, toUtf8, u16, u32, type Bytes } from './bytes';

export type Header = {
  format: number;
  account: string;
  copy: string;
  change: string;
  item: string;
  phone: string;
  number: number;
  previous: string;
  key: number;
  listNumber: number;
  listHash: string;
  removes: string[];
};

export const FORMAT = 2;
export const MAX_REMOVES = 4096;

const MAGIC = 'FNCH';
const FIXED_BYTES = 180;

export function encodeHeader(header: Header) {
  if (header.removes.length > MAX_REMOVES) throw new RangeError('The header has too many ids');
  return join(
    toUtf8(MAGIC),
    u16(header.format),
    idToBytes(header.account),
    idToBytes(header.copy),
    idToBytes(header.change),
    fromHex(header.item),
    idToBytes(header.phone),
    u32(header.number),
    fromHex(header.previous),
    u32(header.key),
    u32(header.listNumber),
    fromHex(header.listHash),
    u16(header.removes.length),
    ...header.removes.map(idToBytes),
  );
}

export function decodeHeader(bytes: Bytes): (Header & { hasTail: boolean }) | null {
  if (bytes.length < FIXED_BYTES) return null;
  const reader = new ByteReader(bytes);
  if (reader.text(4) !== MAGIC) return null;
  const fixed = {
    format: reader.number(2),
    account: reader.id(),
    copy: reader.id(),
    change: reader.id(),
    item: reader.hex(),
    phone: reader.id(),
    number: reader.number(4),
    previous: reader.hex(),
    key: reader.number(4),
    listNumber: reader.number(4),
    listHash: reader.hex(),
  };
  const count = reader.number(2);
  if (!fixed.format || !fixed.number || !fixed.key || !fixed.listNumber) return null;
  if (count > MAX_REMOVES || reader.left < 16 * count) return null;
  const removes = Array.from({ length: count }, () => reader.id());
  return { ...fixed, removes, hasTail: reader.left > 0 };
}

export function changeHash(header: Bytes, boxHash: Bytes) {
  return toHex(sha256(join(header, boxHash)));
}
