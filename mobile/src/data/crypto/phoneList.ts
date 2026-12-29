import { sha256 } from '@noble/hashes/sha2.js';

import {
  ByteReader,
  fromHex,
  idToBytes,
  join,
  toHex,
  toUtf8,
  u16,
  u32,
  u8,
  ZERO_HASH,
  ZERO_ID,
  type Bytes,
} from './bytes';
import { type ChainEnd, hasPhone, lastCheckpoint } from './checkpoints';
import { type CopyIdentity, isSigned, isWeakSignKey, type PublicKeys } from './keys';

export type EntryKind = 'start' | 'add' | 'newKeys' | 'leave';
export type ListedPhone = PublicKeys & { id: string };
export type Checkpoint = ChainEnd & { phone: string };
export type SignedEntry = { entry: Bytes; signature: Bytes; codeSignature: Bytes | null };

export type EntryFields = {
  kind: number;
  account: string;
  copy: string;
  number: number;
  previous: string;
  signer: string;
  key: number;
  keyCheck: string;
  code: PublicKeys;
  phones: ListedPhone[];
  checkpoints: Checkpoint[];
};
export type ListEntry = EntryFields & { hash: string };

export type ListRefusal =
  | 'checkpoint_bad'
  | 'code_signature_bad'
  | 'entry_bad'
  | 'order_bad'
  | 'rule_bad'
  | 'signature_bad'
  | 'signer_unknown'
  | 'wrong_copy';

export const KINDS: Record<EntryKind, number> = { start: 1, add: 2, newKeys: 3, leave: 4 };
export const MAX_PHONES = 20;

const MAGIC = 'FNCL';
const ENTRY_FORMAT = 1;
const FIXED_BYTES = 192;
const PHONE_BYTES = 80;
const CHECKPOINT_BYTES = 52;

export function encodeEntry(fields: EntryFields) {
  return join(
    toUtf8(MAGIC),
    u16(ENTRY_FORMAT),
    u8(fields.kind),
    idToBytes(fields.account),
    idToBytes(fields.copy),
    u32(fields.number),
    fromHex(fields.previous),
    idToBytes(fields.signer),
    u32(fields.key),
    fromHex(fields.keyCheck),
    fromHex(fields.code.signKey),
    fromHex(fields.code.boxKey),
    u8(fields.phones.length),
    ...fields.phones.flatMap((phone) => [
      idToBytes(phone.id),
      fromHex(phone.signKey),
      fromHex(phone.boxKey),
    ]),
    u8(fields.checkpoints.length),
    ...fields.checkpoints.flatMap((point) => [
      idToBytes(point.phone),
      u32(point.number),
      fromHex(point.hash),
    ]),
  );
}

export function decodeEntry(bytes: Bytes): ListEntry | null {
  if (bytes.length <= FIXED_BYTES || entryFormat(bytes) !== ENTRY_FORMAT) return null;
  const reader = new ByteReader(bytes);
  reader.take(6);
  const fixed = {
    kind: reader.number(1),
    account: reader.id(),
    copy: reader.id(),
    number: reader.number(4),
    previous: reader.hex(),
    signer: reader.id(),
    key: reader.number(4),
    keyCheck: reader.hex(),
    code: { signKey: reader.hex(), boxKey: reader.hex() },
  };
  const phoneCount = reader.number(1);
  if (phoneCount > MAX_PHONES || reader.left <= PHONE_BYTES * phoneCount) return null;
  const phones = Array.from({ length: phoneCount }, () => ({
    id: reader.id(),
    signKey: reader.hex(),
    boxKey: reader.hex(),
  }));
  const pointCount = reader.number(1);
  if (reader.left !== CHECKPOINT_BYTES * pointCount) return null;
  const checkpoints = Array.from({ length: pointCount }, () => ({
    phone: reader.id(),
    number: reader.number(4),
    hash: reader.hex(),
  }));
  return { ...fixed, phones, checkpoints, hash: toHex(sha256(bytes)) };
}

export function needsNewApp({ entry }: Pick<SignedEntry, 'entry'>) {
  return entryFormat(entry) > ENTRY_FORMAT;
}

function entryFormat(bytes: Bytes) {
  if (bytes.length < 6) return 0;
  const reader = new ByteReader(bytes);
  return reader.text(4) === MAGIC ? reader.number(2) : 0;
}

export type CheckedList = { code: 'ok'; list: ListEntry[] } | { code: ListRefusal };

export function extendList(
  list: readonly ListEntry[],
  received: readonly SignedEntry[],
  own: CopyIdentity,
): CheckedList {
  const next = [...list];
  for (const signed of received) {
    const checked = checkEntry(next, signed, own);
    if (checked.code !== 'ok') return checked;
    next.push(checked.entry);
  }
  return { code: 'ok', list: next };
}

export function checkEntry(
  list: readonly ListEntry[],
  signed: SignedEntry,
  own: CopyIdentity,
): { code: 'ok'; entry: ListEntry } | { code: ListRefusal } {
  const entry = decodeEntry(signed.entry);
  if (!entry) return { code: 'entry_bad' };
  const code = refusalOf(list, entry, signed, own);
  return code ? { code } : { code: 'ok', entry };
}

function refusalOf(
  list: readonly ListEntry[],
  entry: ListEntry,
  signed: SignedEntry,
  own: CopyIdentity,
): ListRefusal | null {
  if (entry.account !== own.account || entry.copy !== own.copy) return 'wrong_copy';
  const before = list.at(-1);
  if (entry.number !== (before?.number ?? 0) + 1) return 'order_bad';
  if (entry.previous !== (before?.hash ?? ZERO_HASH)) return 'order_bad';
  const signKey = signerKey(entry, before);
  if (!signKey) return 'signer_unknown';
  if (!isSigned('list', signed.entry, signed.signature, signKey)) return 'signature_bad';
  if (!followsRules(list, entry)) return 'rule_bad';
  if (!hasCorrectCodeSignature(entry, signed)) return 'code_signature_bad';
  return hasCorrectCheckpoints(list, entry) ? null : 'checkpoint_bad';
}

function signerKey(entry: ListEntry, before: ListEntry | undefined) {
  if (entry.signer === ZERO_ID) {
    return before && entry.kind === KINDS.add ? before.code.signKey : null;
  }
  return (before ?? entry).phones.find(({ id }) => id === entry.signer)?.signKey ?? null;
}

function followsRules(list: readonly ListEntry[], entry: ListEntry) {
  if (new Set(entry.phones.map(({ id }) => id)).size !== entry.phones.length) return false;
  if (entry.phones.some(({ signKey }) => isWeakSignKey(signKey))) return false;
  const before = list.at(-1);
  if (!before) return entry.kind === KINDS.start && entry.phones.length === 1 && entry.key === 1;
  switch (entry.kind) {
    case KINDS.add:
      return keepsKeys(before, entry) && addsOneNewPhone(list, before, entry);
    case KINDS.newKeys:
      return (
        hasNewKeys(before, entry) &&
        hasPhone(entry, entry.signer) &&
        samePhones(
          entry.phones,
          before.phones.filter(({ id }) => hasPhone(entry, id)),
        )
      );
    case KINDS.leave:
      return (
        keepsKeys(before, entry) &&
        samePhones(
          entry.phones,
          before.phones.filter(({ id }) => id !== entry.signer),
        )
      );
    default:
      return false;
  }
}

function keepsKeys(before: ListEntry, entry: ListEntry) {
  return (
    entry.key === before.key &&
    entry.keyCheck === before.keyCheck &&
    entry.code.signKey === before.code.signKey &&
    entry.code.boxKey === before.code.boxKey
  );
}

function hasNewKeys(before: ListEntry, entry: ListEntry) {
  return (
    entry.key === before.key + 1 &&
    entry.keyCheck !== before.keyCheck &&
    entry.code.signKey !== before.code.signKey &&
    entry.code.boxKey !== before.code.boxKey
  );
}

function addsOneNewPhone(list: readonly ListEntry[], before: ListEntry, entry: ListEntry) {
  const added = entry.phones.at(-1);
  return (
    added !== undefined &&
    samePhones(entry.phones.slice(0, -1), before.phones) &&
    !wasListed(list, added)
  );
}

export function wasListed(list: readonly ListEntry[], phone: ListedPhone) {
  return list.some(({ phones }) =>
    phones.some(
      ({ id, signKey, boxKey }) =>
        id === phone.id || signKey === phone.signKey || boxKey === phone.boxKey,
    ),
  );
}

function samePhones(phones: readonly ListedPhone[], expected: readonly ListedPhone[]) {
  return (
    phones.length === expected.length &&
    phones.every((phone, i) => {
      const other = expected[i]!;
      return (
        phone.id === other.id && phone.signKey === other.signKey && phone.boxKey === other.boxKey
      );
    })
  );
}

function hasCorrectCodeSignature(entry: ListEntry, { entry: bytes, codeSignature }: SignedEntry) {
  if (entry.kind !== KINDS.start && entry.kind !== KINDS.newKeys) return codeSignature === null;
  return codeSignature !== null && isSigned('code', bytes, codeSignature, entry.code.signKey);
}

function hasCorrectCheckpoints(list: readonly ListEntry[], entry: ListEntry) {
  const phones = list.at(-1)?.phones ?? [];
  if (entry.checkpoints.length !== phones.length) return false;
  return entry.checkpoints.every((point, i) => {
    const earlier = lastCheckpoint(list, point.phone);
    if (point.phone !== phones[i]!.id) return false;
    if ((point.number === 0) !== (point.hash === ZERO_HASH)) return false;
    if (point.number === earlier.number) return point.hash === earlier.hash;
    return point.number > earlier.number && entry.signer !== ZERO_ID;
  });
}
