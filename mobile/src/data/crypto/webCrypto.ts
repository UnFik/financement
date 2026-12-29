import type { AESEncryptOptions } from 'expo-crypto';

type Bytes = Uint8Array<ArrayBuffer>;

const { subtle } = globalThis.crypto;

export const CryptoDigestAlgorithm = { SHA256: 'SHA-256' };

export const digest = jest.fn((algorithm: string, data: Bytes) => subtle.digest(algorithm, data));

export const getRandomValues = jest.fn((bytes: Bytes) => globalThis.crypto.getRandomValues(bytes));

export class AESEncryptionKey {
  readonly key: CryptoKey;

  private constructor(key: CryptoKey) {
    this.key = key;
  }

  static async import(bytes: Bytes) {
    return new AESEncryptionKey(
      await subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']),
    );
  }
}

export class AESSealedData {
  readonly bytes: Bytes;

  private constructor(bytes: Bytes) {
    this.bytes = bytes;
  }

  static fromCombined(bytes: Bytes) {
    return new AESSealedData(bytes);
  }

  async combined() {
    return this.bytes;
  }
}

export async function aesEncryptAsync(
  content: Bytes,
  { key }: AESEncryptionKey,
  options: AESEncryptOptions,
) {
  const { bytes: iv } = options.nonce as { bytes: Bytes };
  const additionalData = options.additionalData as Bytes;
  const locked = await subtle.encrypt({ name: 'AES-GCM', iv, additionalData }, key, content);
  const combined = new Uint8Array(iv.length + locked.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(locked), iv.length);
  return AESSealedData.fromCombined(combined);
}

export async function aesDecryptAsync(
  { bytes }: AESSealedData,
  { key }: AESEncryptionKey,
  { additionalData }: { additionalData: Bytes },
) {
  const algorithm = { name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData };
  return new Uint8Array(await subtle.decrypt(algorithm, key, bytes.slice(12)));
}
