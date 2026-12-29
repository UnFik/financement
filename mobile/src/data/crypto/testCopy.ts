import { toHex } from './bytes';
import { addPhone, listedPhone, startList } from './changeList';
import type { ChainEnd, ChainEnds } from './checkpoints';
import type { Content } from './content';
import { changeHash, decodeHeader } from './header';
import { type CopyIdentity, type DataKeys, newPhoneKeys, type PhoneKeys } from './keys';
import { newId } from './native';
import type { ListEntry } from './phoneList';
import { type ChainLink, receiveChanges } from './receive';
import { newRecoveryCode, recoveryKeys } from './recoveryCode';
import { lockChanges, type LockedChange, type Send, signSend } from './send';

export type TestCopy = { own: CopyIdentity; list: ListEntry[]; dataKeys: DataKeys };

export function accepted<T extends { code: string }>(result: T) {
  if (result.code !== 'ok') throw new Error(`The result is ${result.code}`);
  return result as Extract<T, { code: 'ok' }>;
}

export async function startCopy() {
  const own = { account: newId(), copy: newId() };
  const phone = newPhoneKeys();
  const code = newRecoveryCode();
  const started = accepted(await startList(own, phone, recoveryKeys(code, own)));
  return { ...started, own, phone, code };
}

export async function withPhone(copy: TestCopy, signer: PhoneKeys, chainEnds = noChanges) {
  const phone = newPhoneKeys();
  const added = accepted(await addPhone(copy, listedPhone(phone), { phone: signer, chainEnds }));
  return { ...added, phone };
}

export const noChanges: ChainEnds = new Map();

export function testContent(name = 'Kopi'): Content {
  return { type: 'record', id: newId(), parents: [], seen: [], values: { name }, history: [] };
}

export async function lock(
  { own, list, dataKeys }: TestCopy,
  phone: PhoneKeys,
  last: ChainEnd,
  count = 1,
  removes?: string[],
) {
  const changes = Array.from({ length: count }, () => ({
    id: newId(),
    content: testContent(),
    removes,
  }));
  return lockChanges({ own, list, dataKeys, phone: phone.id }, last, changes);
}

export function endOf(changes: readonly LockedChange[]): ChainEnd {
  const { header, boxHash } = changes.at(-1)!;
  return { number: decodeHeader(header)!.number, hash: changeHash(header, boxHash) };
}

export const sendOf = ({ own }: TestCopy, phone: PhoneKeys, changes: readonly LockedChange[]) =>
  signSend(own, phone, changes);

export function newReceiver({ own, dataKeys }: TestCopy) {
  const links: ChainLink[] = [];
  return async (list: readonly ListEntry[], sends: readonly Send[]) => {
    const received = await receiveChanges({
      own,
      list,
      dataKeys,
      readKnown: async () => ({ links: [...links], emptied: [] }),
      sends,
    });
    links.push(...received.flatMap(({ link }) => link ?? []));
    return received;
  };
}

export const codesOf = (received: readonly { code: string }[]) => received.map(({ code }) => code);
export const hexOf = (changes: readonly LockedChange[]) =>
  changes.map(({ header, box }) => [toHex(header), toHex(box)]);
