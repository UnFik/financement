import { bytesToHex, concatBytes, hexToBytes } from '@noble/curves/utils.js';

export type Bytes = Uint8Array<ArrayBuffer>;

type LabelName =
  | 'approval'
  | 'changes'
  | 'code'
  | 'code-check'
  | 'code-keys'
  | 'item'
  | 'items'
  | 'key-box'
  | 'key-check'
  | 'list'
  | 'old-key'
  | 'send'
  | 'session';

export const ZERO_ID = '00000000-0000-0000-0000-000000000000';
export const ZERO_HASH = '0'.repeat(64);

const ID_FORM = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export const join = (...parts: Uint8Array[]): Bytes => new Uint8Array(concatBytes(...parts));
export const toHex = (bytes: Uint8Array) => bytesToHex(bytes);
export const fromHex = (text: string): Bytes => new Uint8Array(hexToBytes(text));
export const toUtf8 = (text: string): Bytes => new Uint8Array(new TextEncoder().encode(text));

export function isId(value: unknown): value is string {
  return typeof value === 'string' && ID_FORM.test(value);
}

export function idToBytes(id: string) {
  if (!isId(id)) throw new TypeError('The id has a wrong form');
  return fromHex(id.replaceAll('-', ''));
}

export function bytesToId(bytes: Uint8Array) {
  const text = toHex(bytes);
  return [
    text.slice(0, 8),
    text.slice(8, 12),
    text.slice(12, 16),
    text.slice(16, 20),
    text.slice(20),
  ].join('-');
}

function unsigned(value: number, size: number): Bytes {
  if (!Number.isInteger(value) || value < 0 || value >= 256 ** size) {
    throw new RangeError('The number does not fit');
  }
  return Uint8Array.from({ length: size }, (_, i) => Math.floor(value / 256 ** (size - 1 - i)));
}

export const u8 = (value: number) => unsigned(value, 1);
export const u16 = (value: number) => unsigned(value, 2);
export const u32 = (value: number) => unsigned(value, 4);

export const label = (name: LabelName) => join(toUtf8(`financement/v1/${name}`), u8(0));

export class ByteReader {
  private readonly bytes: Uint8Array;
  private offset = 0;

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
  }

  get left() {
    return this.bytes.length - this.offset;
  }

  take(length: number): Bytes {
    if (length > this.left) throw new RangeError('The data is too short');
    this.offset += length;
    return this.bytes.slice(this.offset - length, this.offset) as Bytes;
  }

  number(size: number) {
    return this.take(size).reduce((value, byte) => value * 256 + byte, 0);
  }

  hex(length = 32) {
    return toHex(this.take(length));
  }

  id() {
    return bytesToId(this.take(16));
  }

  text(length: number) {
    return String.fromCharCode(...this.take(length));
  }
}
