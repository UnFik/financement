import { hasFields } from './budgetContent';
import { toHex, ZERO_HASH, type Bytes } from './bytes';
import { checkpointsOf, closingCheckpoint, hasPhone } from './checkpoints';
import { type Content, hasFormat, itemNumber, unpackContent } from './content';
import { changeHash, decodeHeader, FORMAT, type Header } from './header';
import { requireKey } from './keyBox';
import { type CopyIdentity, type DataKeys, deriveKey, isSigned } from './keys';
import { hashBox, openBox } from './native';
import type { ListEntry } from './phoneList';
import { type LockedChange, MAX_SEND, type Send, sendMessage } from './send';

export type EnvelopeRefusal =
  | 'after_close'
  | 'box_damaged'
  | 'fork'
  | 'header_bad'
  | 'key_wrong'
  | 'list_fork'
  | 'list_missing'
  | 'not_signed'
  | 'phone_unknown'
  | 'signature_bad'
  | 'wait'
  | 'wrong_copy';
export type ContentRefusal =
  'box_bad' | 'content_bad' | 'format_new' | 'header_bad' | 'item_wrong' | 'missing';

export type ChainLink = Pick<Header, 'phone' | 'number' | 'change' | 'previous'> & { hash: string };
export type KnownChanges = { links: ChainLink[]; emptied: string[] };
export type WantedChanges = {
  numbers: Pick<ChainLink, 'phone' | 'number'>[];
  changes: string[];
};

export type ReceivedChange =
  | { code: EnvelopeRefusal; link: null; header: Header | null }
  | { code: ContentRefusal | 'emptied'; link: ChainLink; header: Header }
  | { code: 'accept'; link: ChainLink; header: Header; content: Content };

export type ReceiveInput = {
  own: CopyIdentity;
  list: readonly ListEntry[];
  dataKeys: DataKeys;
  readKnown: (wanted: WantedChanges) => Promise<KnownChanges>;
  sends: readonly Send[];
};

type Incoming = {
  send: Send;
  change: LockedChange;
  header: ReturnType<typeof decodeHeader>;
  boxHash: string;
};
type Envelope = { code: EnvelopeRefusal } | { code: 'ok'; link: ChainLink };

export async function receiveChanges(input: ReceiveInput): Promise<ReceivedChange[]> {
  const incoming = await readIncoming(input.sends);
  const known = await input.readKnown(wantedBy(incoming));
  const envelopes = checkEnvelopes(input, incoming, new Chain(input.list, known.links));
  return checkContents(input, incoming, envelopes, known.emptied);
}

function readIncoming(sends: readonly Send[]): Promise<Incoming[]> {
  return Promise.all(
    sends.flatMap((send) =>
      send.changes.map(async (change) => ({
        send,
        change,
        header: decodeHeader(change.header),
        boxHash: toHex(change.box.length > 0 ? await hashBox(change.box) : change.boxHash),
      })),
    ),
  );
}

function wantedBy(incoming: readonly Incoming[]): WantedChanges {
  const numbers = new Map<string, Pick<ChainLink, 'phone' | 'number'>>();
  const changes = new Set<string>();
  for (const { header } of incoming) {
    if (!header) continue;
    changes.add(header.change);
    for (const number of [header.number - 1, header.number, header.number + 1]) {
      if (number > 0) {
        numbers.set(placeOf(header.phone, number), { phone: header.phone, number });
      }
    }
  }
  return { numbers: [...numbers.values()], changes: [...changes] };
}

const placeOf = (phone: string, number: number) => `${phone}/${number}`;

class Chain {
  private readonly list: readonly ListEntry[];
  private readonly places = new Map<string, ChainLink>();
  private readonly changes = new Map<string, string>();
  private readonly checkpoints = new Map<string, Map<number, string>>();

  constructor(list: readonly ListEntry[], links: readonly ChainLink[]) {
    this.list = list;
    links.forEach((link) => this.add(link));
  }

  add(link: ChainLink) {
    this.places.set(placeOf(link.phone, link.number), link);
    this.changes.set(link.change, link.hash);
  }

  disagrees({ phone, number, change, previous, hash }: ChainLink) {
    const hasOther = (other: string | undefined, value: string) =>
      other !== undefined && other !== value;
    return (
      this.hashesAt(phone, number).some((other) => other !== hash) ||
      this.hashesAt(phone, number - 1).some((other) => other !== previous) ||
      hasOther(this.places.get(placeOf(phone, number + 1))?.previous, hash) ||
      hasOther(this.changes.get(change), hash)
    );
  }

  connects({ phone, number }: ChainLink) {
    return this.hashesAt(phone, number).length > 0 || this.places.has(placeOf(phone, number + 1));
  }

  private hashesAt(phone: string, number: number) {
    const hashes = [
      this.places.get(placeOf(phone, number))?.hash,
      this.checkpointsOf(phone).get(number),
    ];
    return hashes.filter((hash) => hash !== undefined);
  }

  private checkpointsOf(phone: string) {
    let points = this.checkpoints.get(phone);
    if (!points) {
      points = new Map([
        [0, ZERO_HASH],
        ...checkpointsOf(this.list, phone).map(({ number, hash }) => [number, hash] as const),
      ]);
      this.checkpoints.set(phone, points);
    }
    return points;
  }
}

function checkEnvelopes(input: ReceiveInput, incoming: readonly Incoming[], chain: Chain) {
  const newest = input.list.at(-1);
  const signatures = new Map<Send, Map<string, boolean>>();
  const envelopes: Envelope[] = [];
  const waiting: { link: ChainLink; index: number }[] = [];

  incoming.forEach((it, index) => {
    const envelope = checkEnvelope(input, it, chain, signatures);
    envelopes.push(envelope);
    if (envelope.code !== 'ok') return;
    if (newest && hasPhone(newest, envelope.link.phone)) chain.add(envelope.link);
    else waiting.push({ link: envelope.link, index });
  });

  waiting.sort((a, b) => b.link.number - a.link.number);
  for (const { link, index } of waiting) {
    if (chain.disagrees(link)) envelopes[index] = { code: 'fork' };
    else if (chain.connects(link)) chain.add(link);
    else envelopes[index] = { code: 'wait' };
  }
  return envelopes;
}

function checkEnvelope(
  { own, list }: ReceiveInput,
  { send, change, header, boxHash }: Incoming,
  chain: Chain,
  signatures: Map<Send, Map<string, boolean>>,
): Envelope {
  if (!header) return { code: 'header_bad' };
  if (header.account !== own.account || header.copy !== own.copy) return { code: 'wrong_copy' };
  if (boxHash !== toHex(change.boxHash)) return { code: 'box_damaged' };
  const entry = list[header.listNumber - 1];
  if (!entry) return { code: 'list_missing' };
  if (entry.hash !== header.listHash) return { code: 'list_fork' };
  const phone = entry.phones.find(({ id }) => id === header.phone);
  if (!phone) return { code: 'phone_unknown' };
  if (header.key !== entry.key) return { code: 'key_wrong' };

  const hash = changeHash(change.header, change.boxHash);
  const signedHash = send.hashes[header.number - send.first];
  if (send.phone !== header.phone || !signedHash || toHex(signedHash) !== hash) {
    return { code: 'not_signed' };
  }
  if (!isSendSigned(own, send, phone.signKey, signatures)) return { code: 'signature_bad' };

  const closing = closingCheckpoint(list, entry, header.phone);
  if (closing && header.number > closing.number) return { code: 'after_close' };
  const { number, previous } = header;
  const link = { phone: header.phone, number, change: header.change, previous, hash };
  return chain.disagrees(link) ? { code: 'fork' } : { code: 'ok', link };
}

function isSendSigned(
  own: CopyIdentity,
  send: Send,
  signKey: string,
  signatures: Map<Send, Map<string, boolean>>,
) {
  const known = signatures.get(send) ?? new Map<string, boolean>();
  signatures.set(send, known);
  let isCorrect = known.get(signKey);
  if (isCorrect === undefined) {
    isCorrect =
      send.first >= 0 &&
      send.hashes.length <= MAX_SEND &&
      isSigned('send', sendMessage(own, send), send.signature, signKey);
    known.set(signKey, isCorrect);
  }
  return isCorrect;
}

async function checkContents(
  input: ReceiveInput,
  incoming: readonly Incoming[],
  envelopes: readonly Envelope[],
  knownEmptied: readonly string[],
) {
  const { own, dataKeys, list } = input;
  const boxKeys = new Map<number, Bytes>();
  const boxKey = (number: number) => {
    const key = boxKeys.get(number) ?? deriveKey(requireKey(dataKeys, number), own.copy, 'changes');
    boxKeys.set(number, key);
    return key;
  };
  const itemsKey = deriveKey(requireKey(dataKeys, 1), own.copy, 'items');

  const results = await Promise.all(
    incoming.map(async ({ change, header }, i): Promise<ReceivedChange> => {
      const envelope = envelopes[i]!;
      if (!header || envelope.code !== 'ok') {
        return { code: envelope.code as EnvelopeRefusal, link: null, header };
      }
      const { link } = envelope;
      if (header.format > FORMAT) return { code: 'format_new', link, header };
      if (header.hasTail) return { code: 'header_bad', link, header };
      if (change.box.length === 0) return { code: 'missing', link, header };
      const packed = await openBox(change.box, boxKey(header.key), change.header);
      if (!packed) return { code: 'box_bad', link, header };
      const content = unpackContent(packed);
      if (!content) return { code: 'content_bad', link, header };
      if (!hasFormat(content, header.format) || !hasFields(content))
        return { code: 'content_bad', link, header };
      if (itemNumber(itemsKey, content) !== header.item)
        return { code: 'item_wrong', link, header };
      return { code: 'accept', link, header, content };
    }),
  );
  return markEmptied(results, knownEmptied, list.at(-1));
}

function markEmptied(
  results: readonly ReceivedChange[],
  knownEmptied: readonly string[],
  newest: ListEntry | undefined,
) {
  const emptied = new Set(knownEmptied);
  const marked = [...results];
  results.forEach((it) => emptiedBy(it, newest).forEach((id) => emptied.add(id)));
  let isComplete = false;
  while (!isComplete) {
    isComplete = true;
    marked.forEach((it, i) => {
      if (it.code !== 'missing' || !emptied.has(it.link.change)) return;
      marked[i] = { ...it, code: 'emptied' };
      it.header.removes.forEach((id) => emptied.add(id));
      isComplete = false;
    });
  }
  return marked;
}

function emptiedBy(it: ReceivedChange, newest: ListEntry | undefined): string[] {
  if (it.code === 'format_new') return it.header.removes;
  if (it.code !== 'accept') return [];
  const { type, closes } = it.content;
  const isValidNote =
    type === 'note' && Array.isArray(closes) && newest && hasPhone(newest, it.link.phone);
  return isValidNote ? [...it.header.removes, ...closes] : it.header.removes;
}
