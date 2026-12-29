import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { decodeSymbols, encodeSymbols } from '@/domain/sync/recoveryCode';

import { idToBytes, join, label, type Bytes } from './bytes';
import { type CopyIdentity, KEY_BYTES, publicKeys, type SecretKeys } from './keys';
import { randomBytes } from './native';
import { KINDS, type ListEntry } from './phoneList';

export const CODE_BYTES = 16;

export const newRecoveryCode = () => randomBytes(CODE_BYTES);

export function showRecoveryCode(code: Bytes) {
  const check = sha256(join(label('code-check'), code));
  return encodeSymbols(join(code, Uint8Array.of(check[0]!, check[1]! & 0xf0)));
}

export function readRecoveryCode(text: string): Bytes | null {
  const bytes = decodeSymbols(text);
  if (!bytes) return null;
  const code = bytes.slice(0, CODE_BYTES);
  return showRecoveryCode(code) === encodeSymbols(bytes) ? code : null;
}

export function recoveryKeys(code: Bytes, { account, copy }: CopyIdentity): SecretKeys {
  const salt = join(idToBytes(account), idToBytes(copy));
  const keys = new Uint8Array(hkdf(sha256, code, salt, label('code-keys'), 2 * KEY_BYTES));
  return { signSecret: keys.slice(0, KEY_BYTES), boxSecret: keys.slice(KEY_BYTES) };
}

export function isCurrentCode(list: readonly ListEntry[], keys: SecretKeys) {
  const { signKey, boxKey } = publicKeys(keys);
  const newest = list.findLast(({ kind }) => kind === KINDS.start || kind === KINDS.newKeys);
  return newest?.code.signKey === signKey && newest.code.boxKey === boxKey;
}
