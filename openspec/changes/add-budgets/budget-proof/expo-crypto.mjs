import { createCipheriv, createDecipheriv, createHash, randomFillSync } from 'node:crypto';

export const CryptoDigestAlgorithm = { SHA256: 'sha256' };
export const digest = async (name, bytes) => new Uint8Array(createHash(name).update(bytes).digest()).buffer;
export const getRandomValues = (bytes) => randomFillSync(bytes);
export const AESEncryptionKey = { import: async (bytes) => bytes };
export class AESSealedData {
  constructor(bytes) {
    this.bytes = bytes;
  }
  static fromCombined(bytes) {
    return new AESSealedData(bytes);
  }
  async combined() {
    return this.bytes;
  }
}
export async function aesEncryptAsync(content, key, { nonce, additionalData }) {
  const cipher = createCipheriv('aes-256-gcm', key, nonce.bytes).setAAD(additionalData);
  const locked = [nonce.bytes, cipher.update(content), cipher.final(), cipher.getAuthTag()];
  return new AESSealedData(new Uint8Array(Buffer.concat(locked)));
}
export async function aesDecryptAsync({ bytes }, key, { additionalData }) {
  const open = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12)).setAAD(additionalData);
  open.setAuthTag(bytes.subarray(-16));
  return new Uint8Array(Buffer.concat([open.update(bytes.subarray(12, -16)), open.final()]));
}
