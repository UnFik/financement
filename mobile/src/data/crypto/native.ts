import {
  AESEncryptionKey,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
  CryptoDigestAlgorithm,
  digest,
  getRandomValues,
} from 'expo-crypto';

import { type Bytes, bytesToId } from './bytes';

export const NONCE_BYTES = 12;
export const TAG_BYTES = 16;

export function randomBytes(length: number): Bytes {
  return getRandomValues(new Uint8Array(length));
}

export function newId() {
  const bytes = randomBytes(16);
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  return bytesToId(bytes);
}

export async function hashBox(box: Bytes): Promise<Bytes> {
  return new Uint8Array(await digest(CryptoDigestAlgorithm.SHA256, box));
}

export async function sealBox(
  content: Bytes,
  key: Bytes,
  additionalData: Bytes,
  nonce = randomBytes(NONCE_BYTES),
): Promise<Bytes> {
  const sealed = await aesEncryptAsync(content, await AESEncryptionKey.import(key), {
    additionalData,
    nonce: { bytes: nonce },
  });
  return new Uint8Array(await sealed.combined());
}

export async function openBox(
  box: Bytes,
  key: Bytes,
  additionalData: Bytes,
): Promise<Bytes | null> {
  if (box.length < NONCE_BYTES + TAG_BYTES) return null;
  const secret = await AESEncryptionKey.import(key);
  try {
    const sealed = AESSealedData.fromCombined(box);
    return new Uint8Array(await aesDecryptAsync(sealed, secret, { additionalData }));
  } catch {
    return null;
  }
}
