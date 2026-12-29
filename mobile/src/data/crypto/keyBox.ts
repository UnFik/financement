import { x25519 } from '@noble/curves/ed25519.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { fromHex, idToBytes, join, label, u32, ZERO_ID, type Bytes } from './bytes';
import { type CopyIdentity, type DataKeys, deriveKey, KEY_BYTES, keyCheck } from './keys';
import { NONCE_BYTES, openBox, randomBytes, sealBox, TAG_BYTES } from './native';
import type { ListEntry } from './phoneList';

export type KeyBox = { key: number; receiver: string; box: Bytes };
export type OldKeyBox = { oldKey: number; newKey: number; box: Bytes };
export type KeyRefusal = 'box_bad' | 'key_missing' | 'key_wrong';

type Opened = { code: 'ok'; key: Bytes } | { code: 'box_bad' | 'key_wrong' };
type Randoms = { ephemeral: Bytes; nonce: Bytes };

const POINT_BYTES = 32;
const OLD_KEY_BOX_BYTES = NONCE_BYTES + KEY_BYTES + TAG_BYTES;
const KEY_BOX_BYTES = POINT_BYTES + OLD_KEY_BOX_BYTES;

export async function lockDataKey(
  own: CopyIdentity,
  dataKey: Bytes,
  target: { key: number; receiver: string; boxKey: string },
  { ephemeral, nonce }: Randoms = {
    ephemeral: randomBytes(KEY_BYTES),
    nonce: randomBytes(NONCE_BYTES),
  },
): Promise<KeyBox> {
  const { key, receiver } = target;
  const boxKey = fromHex(target.boxKey);
  const point = x25519.getPublicKey(ephemeral);
  const context = keyBoxContext(own, { key, receiver }, point, boxKey);
  const secret = sharedKey(ephemeral, boxKey, own, context);
  return { key, receiver, box: join(point, await sealBox(dataKey, secret, context, nonce)) };
}

export function lockDataKeyForList(own: CopyIdentity, entry: ListEntry, dataKey: Bytes) {
  const { key, code, phones } = entry;
  const receivers = [...phones, { id: ZERO_ID, boxKey: code.boxKey }];
  return Promise.all(
    receivers.map(({ id, boxKey }) => lockDataKey(own, dataKey, { key, receiver: id, boxKey })),
  );
}

export async function openKeyBox(
  own: CopyIdentity,
  { key, receiver, box }: KeyBox,
  boxSecret: Bytes,
  expectedCheck: string,
): Promise<Opened> {
  if (box.length !== KEY_BOX_BYTES) return { code: 'box_bad' };
  const point = box.slice(0, POINT_BYTES);
  const context = keyBoxContext(own, { key, receiver }, point, x25519.getPublicKey(boxSecret));
  let secret: Bytes;
  try {
    secret = sharedKey(boxSecret, point, own, context);
  } catch {
    return { code: 'box_bad' };
  }
  return checked(own, await openBox(box.slice(POINT_BYTES), secret, context), expectedCheck);
}

export async function lockOldKey(
  own: CopyIdentity,
  { oldKey, newKey }: Omit<OldKeyBox, 'box'>,
  dataKeys: DataKeys,
  nonce?: Bytes,
): Promise<OldKeyBox> {
  const secret = deriveKey(requireKey(dataKeys, newKey), own.copy, 'old-key');
  const context = oldKeyContext(own, oldKey, newKey);
  return {
    oldKey,
    newKey,
    box: await sealBox(requireKey(dataKeys, oldKey), secret, context, nonce),
  };
}

export async function openOldKey(
  own: CopyIdentity,
  { oldKey, newKey, box }: OldKeyBox,
  newDataKey: Bytes,
  expectedCheck: string,
): Promise<Opened> {
  if (box.length !== OLD_KEY_BOX_BYTES) return { code: 'box_bad' };
  const secret = deriveKey(newDataKey, own.copy, 'old-key');
  return checked(
    own,
    await openBox(box, secret, oldKeyContext(own, oldKey, newKey)),
    expectedCheck,
  );
}

export async function openDataKeys(input: {
  own: CopyIdentity;
  list: readonly ListEntry[];
  receiver: { id: string; boxSecret: Bytes };
  keyBoxes: readonly KeyBox[];
  oldKeyBoxes: readonly OldKeyBox[];
  known?: DataKeys;
}): Promise<{ code: 'ok'; dataKeys: Map<number, Bytes> } | { code: KeyRefusal }> {
  const { own, list, receiver, keyBoxes, oldKeyBoxes, known } = input;
  const newest = list.at(-1)?.key ?? 0;
  const dataKeys = new Map(known);
  for (let number = newest; number > 0; number--) {
    if (dataKeys.has(number)) continue;
    const check = list.find(({ key }) => key === number)?.keyCheck ?? '';
    const newer = dataKeys.get(number + 1);
    let opened: Opened;
    if (number === newest) {
      const box = keyBoxes.find((it) => it.key === number && it.receiver === receiver.id);
      if (!box) return { code: 'key_missing' };
      opened = await openKeyBox(own, box, receiver.boxSecret, check);
    } else {
      const box = oldKeyBoxes.find((it) => it.oldKey === number && it.newKey === number + 1);
      if (!box || !newer) return { code: 'key_missing' };
      opened = await openOldKey(own, box, newer, check);
    }
    if (opened.code !== 'ok') return opened;
    dataKeys.set(number, opened.key);
  }
  return { code: 'ok', dataKeys };
}

export function requireKey(dataKeys: DataKeys, number: number) {
  const key = dataKeys.get(number);
  if (!key) throw new Error(`The data key ${number} is missing`);
  return key;
}

function checked(own: CopyIdentity, key: Bytes | null, expectedCheck: string): Opened {
  if (!key) return { code: 'box_bad' };
  return keyCheck(key, own.copy) === expectedCheck ? { code: 'ok', key } : { code: 'key_wrong' };
}

function sharedKey(secret: Bytes, point: Bytes, { copy }: CopyIdentity, context: Bytes): Bytes {
  const shared = x25519.getSharedSecret(secret, point);
  return new Uint8Array(hkdf(sha256, shared, idToBytes(copy), context, KEY_BYTES));
}

function keyBoxContext(
  { account, copy }: CopyIdentity,
  { key, receiver }: Omit<KeyBox, 'box'>,
  point: Uint8Array,
  boxKey: Uint8Array,
) {
  return join(
    label('key-box'),
    idToBytes(account),
    idToBytes(copy),
    u32(key),
    idToBytes(receiver),
    point,
    boxKey,
  );
}

function oldKeyContext({ account, copy }: CopyIdentity, oldKey: number, newKey: number) {
  return join(label('old-key'), idToBytes(account), idToBytes(copy), u32(oldKey), u32(newKey));
}
