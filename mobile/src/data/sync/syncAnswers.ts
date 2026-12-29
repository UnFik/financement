import type { Bytes } from '@/data/crypto/bytes';
import type { OldKeyBox } from '@/data/crypto/keyBox';
import type { SignedEntry } from '@/data/crypto/phoneList';
import { fromBase64, textToId } from './base64';
import { SyncError } from './syncRequest';

export interface AccountAnswer {
  readonly copyId: string | null;
  readonly listNumber: number;
  readonly generation: string;
}

export interface KeysAnswer {
  readonly copyId: string;
  readonly list: readonly SignedEntry[];
  readonly keyBox: Bytes | null;
  readonly codeKeyBox: Bytes | null;
  readonly oldKeys: readonly OldKeyBox[];
  readonly newerNumber: number | null;
}

export interface IncomingChange {
  readonly phone: string;
  readonly first: number;
  readonly hashes: string;
  readonly signature: string;
  readonly header: string;
  readonly box: string;
  readonly boxHash: string;
  readonly place: number;
}

export interface OwnAnswer {
  readonly nextNumber: number;
  readonly missing: readonly { first: number; last: number }[];
  readonly repairs: readonly number[];
}

export interface PageAnswer {
  readonly generation: string;
  readonly listNumber: number;
  readonly lastPlace: number;
  readonly more: boolean;
  readonly changes: readonly IncomingChange[];
  readonly own: OwnAnswer;
}

type Fields = Record<string, unknown>;

const wrong = () => new SyncError('answer_not_correct');

function fieldsOf(value: unknown): Fields {
  if (typeof value !== 'object' || value === null) throw wrong();
  return value as Fields;
}

function textOf(value: unknown): string {
  if (typeof value !== 'string') throw wrong();
  return value;
}

function numberOf(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw wrong();
  return value;
}

function listOf<Entry>(value: unknown, read: (fields: Fields) => Entry): Entry[] {
  if (!Array.isArray(value)) throw wrong();
  return value.map((entry) => read(fieldsOf(entry)));
}

const orNull = <Value>(value: unknown, read: (value: unknown) => Value) =>
  value === null || value === undefined ? null : read(value);

function bytesOf(value: unknown): Bytes {
  try {
    return fromBase64(textOf(value));
  } catch {
    throw wrong();
  }
}

function idOf(value: unknown): string {
  const text = textOf(value);
  if (!/^[\w-]{22}$/.test(text)) throw wrong();
  return textToId(text);
}

export function toAccount(answer: unknown): AccountAnswer {
  const fields = fieldsOf(answer);
  return {
    copyId: orNull(fields.copy_id, idOf),
    listNumber: numberOf(fields.list_number),
    generation: textOf(fields.generation),
  };
}

export function toKeys(answer: unknown): KeysAnswer {
  const fields = fieldsOf(answer);
  return {
    copyId: idOf(fields.copy_id),
    list: listOf(fields.list, (entry) => ({
      entry: bytesOf(entry.entry),
      signature: bytesOf(entry.signature),
      codeSignature: orNull(entry.code_signature, bytesOf),
    })),
    keyBox: orNull(fields.key_box, bytesOf),
    codeKeyBox: orNull(fields.code_key_box, bytesOf),
    oldKeys: listOf(fields.old_keys, (box) => ({
      oldKey: numberOf(box.old_number),
      newKey: numberOf(box.new_number),
      box: bytesOf(box.box),
    })),
    newerNumber: orNull(fields.newer_list, (newer) => numberOf(fieldsOf(newer).number)),
  };
}

export function toPage(answer: unknown): PageAnswer {
  const fields = fieldsOf(answer);
  const own = fieldsOf(fields.own);
  const sends = listOf(fields.sends, (send) => ({
    phone: idOf(send.phone_id),
    first: numberOf(send.first),
    hashes: textOf(send.hashes),
    signature: textOf(send.signature),
  }));
  return {
    generation: textOf(fields.generation),
    listNumber: numberOf(fields.list_number),
    lastPlace: numberOf(fields.last_place),
    more: fields.more === true,
    changes: listOf(fields.changes, (change) => {
      const send = sends[numberOf(change.send)];
      if (!send) throw wrong();
      return {
        ...send,
        header: textOf(change.header),
        box: textOf(change.box),
        boxHash: textOf(change.box_hash),
        place: numberOf(change.place),
      };
    }),
    own: {
      nextNumber: numberOf(own.next_number),
      missing: listOf(own.missing, ({ first, last }) => ({
        first: numberOf(first),
        last: numberOf(last),
      })),
      repairs: Array.isArray(own.repairs) ? own.repairs.map(numberOf) : [],
    },
  };
}

export function toPlaces(answer: unknown): number[] {
  const { places } = fieldsOf(answer);
  if (!Array.isArray(places)) throw wrong();
  return places.map(numberOf);
}

export const toListNumber = (answer: unknown) => numberOf(fieldsOf(answer).list_number);

export function toJoin(answer: unknown): { expiresAt: number; approval: Bytes | null } {
  const { expires_at: expiresAt, approval } = fieldsOf(answer);
  return { expiresAt: numberOf(expiresAt), approval: orNull(approval, bytesOf) };
}

export const toPermission = (answer: unknown) => textOf(fieldsOf(answer).permission);
