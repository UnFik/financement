import { sha256 } from '@noble/hashes/sha2.js';

import { type Bytes, idToBytes, join } from './bytes';
import { type CopyIdentity, type PhoneKeys, sign } from './keys';

export function signSession(own: CopyIdentity, phone: PhoneKeys, token: Bytes) {
  return sign('session', sessionMessage(own, phone.id, token), phone.signSecret);
}

export function sessionMessage({ account, copy }: CopyIdentity, phone: string, token: Bytes) {
  return join(idToBytes(account), idToBytes(copy), idToBytes(phone), sha256(token));
}
