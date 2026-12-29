import { ed25519, x25519 } from '@noble/curves/ed25519.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { type Bytes, fromHex, idToBytes, join, label, toHex } from './bytes';
import { newId, randomBytes } from './native';

export type CopyIdentity = { account: string; copy: string };
export type SecretKeys = { signSecret: Bytes; boxSecret: Bytes };
export type PublicKeys = { signKey: string; boxKey: string };
export type PhoneKeys = SecretKeys & { id: string };
export type DataKeys = ReadonlyMap<number, Bytes>;

export const KEY_BYTES = 32;

export function newPhoneKeys(): PhoneKeys {
  return {
    id: newId(),
    signSecret: randomBytes(KEY_BYTES),
    boxSecret: randomBytes(KEY_BYTES),
  };
}

export function publicKeys({ signSecret, boxSecret }: SecretKeys): PublicKeys {
  return {
    signKey: toHex(ed25519.getPublicKey(signSecret)),
    boxKey: toHex(x25519.getPublicKey(boxSecret)),
  };
}

export function deriveKey(
  secret: Uint8Array,
  copy: string,
  name: 'changes' | 'items' | 'key-check' | 'old-key',
): Bytes {
  return new Uint8Array(hkdf(sha256, secret, idToBytes(copy), label(name), KEY_BYTES));
}

export function keyCheck(dataKey: Bytes, copy: string) {
  return toHex(deriveKey(dataKey, copy, 'key-check'));
}

export function sign(name: 'code' | 'list' | 'send' | 'session', message: Bytes, secret: Bytes) {
  return new Uint8Array(ed25519.sign(join(label(name), message), secret));
}

export function isSigned(
  name: 'code' | 'list' | 'send' | 'session',
  message: Bytes,
  signature: Bytes,
  signKey: string,
) {
  try {
    return ed25519.verify(signature, join(label(name), message), fromHex(signKey), {
      zip215: false,
    });
  } catch {
    return false;
  }
}

export function isWeakSignKey(signKey: string) {
  try {
    return ed25519.Point.fromBytes(fromHex(signKey)).isSmallOrder();
  } catch {
    return true;
  }
}
