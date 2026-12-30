import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { limitId, moveId, startDayId, warningId } from '@/data/budgets/ids';

import { bytesToId, fromHex, toHex } from './bytes';
import { type Content, formatOf, itemNumber, packContent } from './content';
import type { FormatExamples } from './formatCases';
import { changeHash, decodeHeader, encodeHeader } from './header';
import { deriveKey, sign } from './keys';
import { extendList } from './phoneList';
import { type ChainLink, receiveChanges } from './receive';
import { lockChain, type Send, sendMessage } from './send';

jest.mock('expo-crypto', () => jest.requireActual('./webCrypto'));

type Change = { header: string; box: string; box_hash: string; hash: string; content: string };
type Examples = {
  types: Record<string, number>;
  items: { type: Content['type']; id: string; item: string }[];
  changes: Record<string, Change>;
  sends: Record<
    string,
    { phone: string; first: number; hashes: string[]; signature: string; changes: string[] }
  >;
  receive: { name: string; send: string; stage_3: string[] }[];
};

const changesFolder = join(__dirname, '../../../../openspec/changes');
const read = <Result>(path: string) =>
  JSON.parse(readFileSync(join(changesFolder, path), 'utf8')) as Result;
const one = read<FormatExamples>('add-account-and-sync/examples/format-1.json');
const two = read<Examples>('add-budgets/examples/format-2.json');

const id = (hex: string) => bytesToId(fromHex(hex));
const own = { account: id(one.account), copy: id(one.copy) };
const dataKeys = new Map(one.data_keys.map(({ number, key }) => [number, fromHex(key)]));
const itemsKey = fromHex(one.items_key);
const firstEntry = one.entries[one.list[0]!.entry]!;
const checked = extendList(
  [],
  [
    {
      entry: fromHex(firstEntry.entry),
      signature: fromHex(firstEntry.signature),
      codeSignature: firstEntry.code_signature ? fromHex(firstEntry.code_signature) : null,
    },
  ],
  own,
);
if (checked.code !== 'ok') throw new Error(checked.code);
const { list } = checked;

const contentOf = (name: string) => JSON.parse(two.changes[name]!.content) as Content;
const lockedOf = (name: string) => {
  const { header, box, box_hash: boxHash } = two.changes[name]!;
  return { header: fromHex(header), box: fromHex(box), boxHash: fromHex(boxHash) };
};
const sendOf = (name: string): Send => {
  const send = two.sends[name]!;
  return {
    phone: id(send.phone),
    first: send.first,
    hashes: send.hashes.map(fromHex),
    signature: fromHex(send.signature),
    changes: send.changes.map(lockedOf),
  };
};
const correct = two.sends.all!.changes;
const newerFormats: Record<string, string[]> = { 'limit-in-format-3': ['content_bad'] };

describe('the examples of format 2', () => {
  it.each(two.items)(
    'SINK-14, AMAN-9: $type has its type number and item number',
    ({ item, ...ref }) => {
      expect(itemNumber(itemsKey, ref)).toBe(item);
      expect(formatOf(ref.type)).toBe(2);
    },
  );

  it.each(Object.keys(two.changes))('SINK-14, AMAN-9: change %s keeps its bytes', (name) => {
    const { header, box_hash: boxHash, hash } = two.changes[name]!;
    expect(changeHash(fromHex(header), fromHex(boxHash))).toBe(hash);
    const fields = decodeHeader(fromHex(header))!;
    if (!fields.hasTail) expect(toHex(encodeHeader(fields))).toBe(header);
  });

  it.each(correct)('SINK-14, D-1: the app locks %s to the same bytes', async (name) => {
    const example = two.changes[name]!;
    const fields = decodeHeader(fromHex(example.header))!;
    const content = contentOf(name);
    const [locked] = await lockChain(
      { own, list, dataKeys, phone: fields.phone },
      { number: fields.number - 1, hash: fields.previous },
      [
        {
          format: formatOf(content.type),
          change: fields.change,
          item: itemNumber(itemsKey, content),
          removes: fields.removes,
          packed: packContent(content)!,
          nonce: fromHex(example.box).slice(0, 12),
        },
      ],
    );
    expect(toHex(locked!.header)).toBe(example.header);
    expect(toHex(locked!.box)).toBe(example.box);
  });

  it.each(Object.keys(two.sends))('SINK-14, D-1: send %s has the same signature', (name) => {
    const send = sendOf(name);
    const phone = Object.values(one.phones).find(({ id: hex }) => id(hex) === send.phone)!;
    const signature = sign('send', sendMessage(own, send), fromHex(phone.sign_secret));
    expect(toHex(signature)).toBe(toHex(send.signature));
    expect(deriveKey(dataKeys.get(1)!, own.copy, 'items')).toEqual(itemsKey);
  });

  it.each(two.receive)(
    'SINK-14, D-2: the app receives $name',
    async ({ name, send, stage_3: codes }) => {
      const known: ChainLink[] = [];
      const received = await receiveChanges({
        own,
        list,
        dataKeys,
        readKnown: async () => ({ links: known, emptied: [] }),
        sends: [sendOf(send)],
      });
      expect(received.map(({ code }) => code)).toEqual(newerFormats[name] ?? codes);
    },
  );

  it('SINK-14, SINK-5: the app makes the fixed ids of the design', () => {
    const limit = contentOf('limit');
    const values = limit.values as {
      category_id: string;
      period_start: Parameters<typeof limitId>[1];
    };
    expect(limitId(values.category_id, values.period_start, '')).toBe(limit.id);
    const move = contentOf('move');
    expect(moveId(move.values as Parameters<typeof moveId>[0])).toBe(move.id);
    expect(startDayId()).toBe(contentOf('start-day').id);
    expect(warningId(limit.id, 80)).toBe(contentOf('warning-given').id);
  });
});
