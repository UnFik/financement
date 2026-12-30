import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { dueId, paymentId } from '@/data/bills/ids';
import { routinePeriodId } from '@/data/routines/ids';

import { hasFields } from './budgetContent';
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
  receive: { name: string; send: string; stage_4: string[] }[];
};

const changesFolder = join(__dirname, '../../../../openspec/changes');
const read = <Result>(path: string) =>
  JSON.parse(readFileSync(join(changesFolder, path), 'utf8')) as Result;
const one = read<FormatExamples>('add-account-and-sync/examples/format-1.json');
const three = read<Examples>('add-bills/examples/format-3.json');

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

const contentOf = (name: string) => JSON.parse(three.changes[name]!.content) as Content;
const lockedOf = (name: string) => {
  const { header, box, box_hash: boxHash } = three.changes[name]!;
  return { header: fromHex(header), box: fromHex(box), boxHash: fromHex(boxHash) };
};
const sendOf = (name: string): Send => {
  const send = three.sends[name]!;
  return {
    phone: id(send.phone),
    first: send.first,
    hashes: send.hashes.map(fromHex),
    signature: fromHex(send.signature),
    changes: send.changes.map(lockedOf),
  };
};
const correct = three.sends.all!.changes;

describe('the examples of format 3', () => {
  it.each(three.items)(
    'SINK-14, AMAN-9: $type has its type number and item number',
    ({ item, ...ref }) => {
      expect(itemNumber(itemsKey, ref)).toBe(item);
      expect(formatOf(ref.type)).toBe(3);
    },
  );

  it.each(Object.keys(three.changes))('SINK-14, AMAN-9: change %s keeps its bytes', (name) => {
    const { header, box_hash: boxHash, hash } = three.changes[name]!;
    expect(changeHash(fromHex(header), fromHex(boxHash))).toBe(hash);
    const fields = decodeHeader(fromHex(header))!;
    if (!fields.hasTail) expect(toHex(encodeHeader(fields))).toBe(header);
  });

  it.each(correct)('SINK-14, D-1: the app locks %s to the same bytes', async (name) => {
    const example = three.changes[name]!;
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

  it.each(Object.keys(three.sends))('SINK-14, D-1: send %s has the same signature', (name) => {
    const send = sendOf(name);
    const phone = Object.values(one.phones).find(({ id: hex }) => id(hex) === send.phone)!;
    const signature = sign('send', sendMessage(own, send), fromHex(phone.sign_secret));
    expect(toHex(signature)).toBe(toHex(send.signature));
    expect(deriveKey(dataKeys.get(1)!, own.copy, 'items')).toEqual(itemsKey);
  });

  it.each(three.receive)(
    'SINK-14, D-2: the app receives $name',
    async ({ send, stage_4: codes }) => {
      const known: ChainLink[] = [];
      const received = await receiveChanges({
        own,
        list,
        dataKeys,
        readKnown: async () => ({ links: known, emptied: [] }),
        sends: [sendOf(send)],
      });
      expect(received.map(({ code }) => code)).toEqual(codes);
    },
  );

  const values = correct
    .map(contentOf)
    .filter(({ type }) => type !== 'record')
    .map((content) => [content.type, content] as const);

  it.each(values)('D-15: accepts the values of the fixed example of a %s', (_, content) => {
    expect(hasFields(content)).toBe(true);
  });

  it.each(values)('D-15: refuses a %s with a wrong or missing field', (type, content) => {
    if (content.values === null) return expect(type).toBe('payment');
    const found = content.values as Record<string, unknown>;
    const [name] = Object.keys(found);
    const { [name!]: removed, ...missing } = found;

    expect(hasFields({ ...content, values: missing })).toBe(false);
    expect(hasFields({ ...content, values: { ...found, other: 1 } })).toBe(false);
    expect(hasFields({ ...content, values: { ...found, [name!]: {} } })).toBe(false);
  });

  it.each(values)('D-15: permits a removal only for a payment, not for a %s', (type, content) => {
    expect(hasFields({ ...content, values: null })).toBe(type === 'payment');
  });

  it('D-15: refuses a bill with a term that is not complete', () => {
    const bill = contentOf('bill');
    const found = bill.values as { terms: Record<string, unknown>[] };
    const { day, ...term } = found.terms[0]!;

    expect(hasFields({ ...bill, values: { ...found, terms: [term] } })).toBe(false);
    expect(hasFields({ ...bill, values: { ...found, terms: [] } })).toBe(false);
  });

  it('SINK-5: the app makes the calculated ids of the design', () => {
    const due = contentOf('due').values as { bill_id: string; due_key: `${number}-${number}` };
    expect(dueId(due.bill_id, due.due_key)).toBe(contentOf('due').id);
    const payment = contentOf('payment').values as { record_id: string };
    expect(paymentId(payment.record_id)).toBe(contentOf('payment').id);
    const period = contentOf('routine-period').values as {
      routine_id: string;
      period_key: `${number}-${number}`;
    };
    expect(routinePeriodId(period.routine_id, period.period_key)).toBe(
      contentOf('routine-period').id,
    );
  });
});
