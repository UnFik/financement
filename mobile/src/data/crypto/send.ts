import { fromHex, idToBytes, join, u16, u32, type Bytes } from './bytes';
import {
  type ChainEnd,
  checkpointsOf,
  closingCheckpoint,
  hasPhone,
  lastCheckpoint,
} from './checkpoints';
import { type Content, formatOf, itemNumber, packContent } from './content';
import { changeHash, decodeHeader, encodeHeader, type Header } from './header';
import { requireKey } from './keyBox';
import { type CopyIdentity, type DataKeys, deriveKey, type PhoneKeys, sign } from './keys';
import { hashBox, openBox, sealBox } from './native';
import type { ListEntry } from './phoneList';

export type LockedChange = { header: Bytes; box: Bytes; boxHash: Bytes };
export type Send = {
  phone: string;
  first: number;
  hashes: Bytes[];
  signature: Bytes;
  changes: LockedChange[];
};
export type NewChange = { id: string; content: Content; removes?: string[] };

type Access = { own: CopyIdentity; list: readonly ListEntry[]; dataKeys: DataKeys; phone: string };
type Locking = Pick<Header, 'change' | 'item' | 'removes' | 'format'> &
  ({ packed: Bytes; nonce?: Bytes } | { boxHash: Bytes });

export const MAX_SEND = 100;

export function fitsInChange(content: Content) {
  return packContent(content) !== null;
}

export async function lockChanges(
  access: Access,
  last: ChainEnd,
  changes: readonly NewChange[],
): Promise<LockedChange[]> {
  const itemsKey = deriveKey(requireKey(access.dataKeys, 1), access.own.copy, 'items');
  const point = lastCheckpoint(access.list, access.phone);
  return lockChain(
    access,
    point.number > last.number ? point : last,
    changes.map(({ id, content, removes = [] }) => {
      const packed = packContent(content);
      if (!packed) throw new RangeError('The content is too large');
      const item = itemNumber(itemsKey, content);
      return { format: formatOf(content.type), change: id, item, removes, packed };
    }),
  );
}

export async function lockAgain(
  access: Access,
  sent: readonly LockedChange[],
): Promise<{ code: 'ok'; changes: LockedChange[] } | { code: 'box_bad' | 'fork' }> {
  const { own, list, dataKeys, phone } = access;
  const chain = sent.map((change) => {
    const header = decodeHeader(change.header);
    if (!header || header.phone !== phone) throw new Error('This is not an own change');
    return { ...change, fields: header, hash: changeHash(change.header, change.boxHash) };
  });
  const points = checkpointsOf(list, phone);
  const forks = chain.some(({ fields, hash }) =>
    points.some((point) => point.number === fields.number && point.hash !== hash),
  );
  if (forks) return { code: 'fork' };

  const start = chain.findIndex(({ fields }) => {
    const entry = list[fields.listNumber - 1];
    const closing = entry && closingCheckpoint(list, entry, phone);
    return closing && fields.number > closing.number;
  });
  if (start < 0) return { code: 'ok', changes: [] };

  const open: Locking[] = [];
  for (const { header, box, boxHash, fields } of chain.slice(start)) {
    const { format, change, item, removes } = fields;
    if (box.length === 0) {
      open.push({ format, change, item, removes, boxHash });
      continue;
    }
    const key = deriveKey(requireKey(dataKeys, fields.key), own.copy, 'changes');
    const packed = await openBox(box, key, header);
    if (!packed) return { code: 'box_bad' };
    open.push({ format, change, item, removes, packed });
  }
  const { number, previous } = chain[start]!.fields;
  return {
    code: 'ok',
    changes: await lockChain(access, { number: number - 1, hash: previous }, open),
  };
}

export async function lockChain(
  { own, list, dataKeys, phone }: Access,
  last: ChainEnd,
  changes: readonly Locking[],
) {
  const newest = list.at(-1);
  if (!newest || !hasPhone(newest, phone)) throw new Error('This phone is not in the list');
  const key = deriveKey(requireKey(dataKeys, newest.key), own.copy, 'changes');
  const locked: LockedChange[] = [];
  let { number, hash: previous } = last;
  for (const content of changes) {
    const { format, change, item, removes } = content;
    number += 1;
    const header = encodeHeader({
      format,
      account: own.account,
      copy: own.copy,
      change,
      item,
      phone,
      number,
      previous,
      key: newest.key,
      listNumber: newest.number,
      listHash: newest.hash,
      removes,
    });
    const isEmpty = 'boxHash' in content;
    const box = isEmpty
      ? new Uint8Array(0)
      : await sealBox(content.packed, key, header, content.nonce);
    const boxHash = isEmpty ? content.boxHash : await hashBox(box);
    locked.push({ header, box, boxHash });
    previous = changeHash(header, boxHash);
  }
  return locked;
}

export function signSend(
  own: CopyIdentity,
  phone: PhoneKeys,
  changes: readonly LockedChange[],
): Send {
  const links = changes.map(({ header, boxHash }) => {
    const fields = decodeHeader(header);
    if (!fields || fields.phone !== phone.id) throw new Error('This is not an own change');
    return { number: fields.number, hash: changeHash(header, boxHash) };
  });
  const first = links[0]?.number ?? 0;
  if (links.length === 0 || links.length > MAX_SEND) {
    throw new RangeError('A send has 1 to 100 changes');
  }
  if (links.some(({ number }, i) => number !== first + i)) {
    throw new Error('The numbers of a send must be consecutive');
  }
  const hashes = links.map(({ hash }) => fromHex(hash));
  const signature = sign(
    'send',
    sendMessage(own, { phone: phone.id, first, hashes }),
    phone.signSecret,
  );
  return { phone: phone.id, first, hashes, signature, changes: [...changes] };
}

export function sendMessage(
  { account, copy }: CopyIdentity,
  { phone, first, hashes }: Pick<Send, 'phone' | 'first' | 'hashes'>,
) {
  return join(
    idToBytes(account),
    idToBytes(copy),
    idToBytes(phone),
    u32(first),
    u16(hashes.length),
    ...hashes,
  );
}
