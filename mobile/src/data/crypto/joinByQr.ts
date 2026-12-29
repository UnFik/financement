import { equalBytes } from '@noble/curves/utils.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { ByteReader, type Bytes, fromHex, idToBytes, join, label, u32 } from './bytes';
import { addPhone, type AddedPhone, type ListAccess, listedPhone } from './changeList';
import type { ChainEnds } from './checkpoints';
import { type KeyBox, type KeyRefusal, type OldKeyBox, openDataKeys } from './keyBox';
import { type CopyIdentity, type DataKeys, isWeakSignKey, type PhoneKeys } from './keys';
import { newId, randomBytes } from './native';
import {
  extendList,
  KINDS,
  type ListedPhone,
  type ListEntry,
  type ListRefusal,
  type SignedEntry,
  wasListed,
} from './phoneList';

export type JoinRequest = { id: string; secret: Bytes; phone: ListedPhone };
export type QrRefusal = 'account_other' | 'key_weak' | 'qr_expired' | 'qr_unknown' | 'qr_used';

const MAGIC = 'FIN1';
const QR_FORM = /^FIN1[A-Za-z0-9_-]{192}$/;
const SECRET_BYTES = 16;

export function newJoinRequest(phone: PhoneKeys): JoinRequest {
  return { id: newId(), secret: randomBytes(SECRET_BYTES), phone: listedPhone(phone) };
}

export function showJoinQr({ account, copy }: CopyIdentity, { id, secret, phone }: JoinRequest) {
  const bytes = join(
    idToBytes(account),
    idToBytes(copy),
    idToBytes(id),
    idToBytes(phone.id),
    fromHex(phone.signKey),
    fromHex(phone.boxKey),
    secret,
  );
  const text = btoa(String.fromCharCode(...bytes));
  return MAGIC + text.replaceAll('+', '-').replaceAll('/', '_');
}

export function readJoinQr(
  text: string,
  own: CopyIdentity,
  list: readonly ListEntry[],
): { code: 'ok'; request: JoinRequest } | { code: QrRefusal } {
  if (!QR_FORM.test(text)) return { code: 'qr_unknown' };
  const binary = atob(text.slice(MAGIC.length).replaceAll('-', '+').replaceAll('_', '/'));
  const reader = new ByteReader(Uint8Array.from(binary, (symbol) => symbol.charCodeAt(0)));
  if (reader.id() !== own.account || reader.id() !== own.copy) return { code: 'account_other' };
  const id = reader.id();
  const phone = { id: reader.id(), signKey: reader.hex(), boxKey: reader.hex() };
  if (isWeakSignKey(phone.signKey)) return { code: 'key_weak' };
  if (wasListed(list, phone)) return { code: 'qr_used' };
  return { code: 'ok', request: { id, secret: reader.take(SECRET_BYTES), phone } };
}

export function checkJoinState(
  state: { expiresAt: number; isUsed: boolean },
  now: number,
): 'ok' | 'qr_expired' | 'qr_used' {
  if (state.isUsed) return 'qr_used';
  return now < state.expiresAt ? 'ok' : 'qr_expired';
}

export async function approveJoin(
  access: ListAccess,
  request: JoinRequest,
  signer: { phone: PhoneKeys; chainEnds: ChainEnds },
): Promise<(AddedPhone & { approval: Bytes }) | { code: ListRefusal }> {
  const added = await addPhone(access, request.phone, signer);
  if (added.code !== 'ok') return added;
  return { ...added, approval: approvalOf(access.own, request, added.list.at(-1)!) };
}

export async function finishJoin(input: {
  own: CopyIdentity;
  request: JoinRequest;
  phone: PhoneKeys;
  approval: Bytes;
  entries: readonly SignedEntry[];
  keyBoxes: readonly KeyBox[];
  oldKeyBoxes: readonly OldKeyBox[];
}): Promise<
  | { code: 'ok'; list: ListEntry[]; dataKeys: DataKeys }
  | { code: 'approval_bad' | KeyRefusal | ListRefusal }
> {
  const { own, request, phone, approval, entries, keyBoxes, oldKeyBoxes } = input;
  const checked = extendList([], entries, own);
  if (checked.code !== 'ok') return checked;
  const { list } = checked;
  const added = list.find(
    ({ kind, phones }) => kind === KINDS.add && phones.at(-1)?.id === request.phone.id,
  );
  if (!added || !equalBytes(approval, approvalOf(own, request, added))) {
    return { code: 'approval_bad' };
  }
  const receiver = { id: phone.id, boxSecret: phone.boxSecret };
  const opened = await openDataKeys({ own, list, receiver, keyBoxes, oldKeyBoxes });
  return opened.code === 'ok' ? { ...opened, list } : opened;
}

export function approvalOf(
  { account, copy }: CopyIdentity,
  { id, secret }: Pick<JoinRequest, 'id' | 'secret'>,
  entry: Pick<ListEntry, 'number' | 'hash'>,
): Bytes {
  const message = join(
    label('approval'),
    idToBytes(account),
    idToBytes(copy),
    idToBytes(id),
    u32(entry.number),
    fromHex(entry.hash),
  );
  return new Uint8Array(hmac(sha256, secret, message));
}
