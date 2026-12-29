import { digest } from 'expo-crypto';

import { fromHex, idToBytes, join, toHex, toUtf8, u32 } from './bytes';
import { NO_CHANGE } from './checkpoints';
import { packContent, unpackContent } from './content';
import { decodeHeader, encodeHeader } from './header';
import { isWeakSignKey } from './keys';
import { newId, sealBox } from './native';
import { fitsInChange, lockChain, lockChanges, signSend } from './send';
import {
  codesOf,
  endOf,
  lock,
  newReceiver,
  sendOf,
  startCopy,
  testContent,
  type TestCopy,
} from './testCopy';

jest.mock('expo-crypto', () => jest.requireActual('./webCrypto'));

const SMALL_ORDER_KEYS = [
  `01${'0'.repeat(62)}`,
  '0'.repeat(64),
  `ec${'f'.repeat(60)}7f`,
  'c7176a703d4dd84fba3c0b760d10670f2a2053fa2c39ccc64ec7fd7792ac037a',
];

const packed = (json: Uint8Array, level = 2048) => {
  const bytes = new Uint8Array(level);
  bytes.set(join(u32(json.length), json));
  return bytes;
};

describe('the header', () => {
  const header = (count: number) => {
    const start = encodeHeader({
      format: 1,
      account: newId(),
      copy: newId(),
      change: newId(),
      item: '1'.repeat(64),
      phone: newId(),
      number: 1,
      previous: '0'.repeat(64),
      key: 1,
      listNumber: 1,
      listHash: '2'.repeat(64),
      removes: [],
    });
    start.set([count >> 8, count & 0xff], 178);
    return join(start, ...Array.from({ length: count }, () => idToBytes(newId())));
  };

  it('SINK-14: accepts 4,096 removed ids and refuses 4,097', () => {
    const largest = decodeHeader(header(4096))!;
    expect(largest.removes).toHaveLength(4096);
    expect(largest.hasTail).toBe(false);
    expect(decodeHeader(header(4097))).toBeNull();
    expect(() => encodeHeader({ ...largest, removes: [...largest.removes, newId()] })).toThrow(
      RangeError,
    );
  });

  it('SINK-14: refuses a number that does not fit in its field', () => {
    const fields = decodeHeader(header(0))!;
    expect(() => encodeHeader({ ...fields, number: 2 ** 32 })).toThrow(RangeError);
    expect(() => encodeHeader({ ...fields, phone: 'Redmi 13' })).toThrow(TypeError);
  });
});

describe('the content', () => {
  it('SINK-14: fills each level and refuses a content above the last level', () => {
    const content = { ...testContent(), values: '' };
    const room = 262_144 - 4 - JSON.stringify(content).length;
    const largest = { ...content, values: 'x'.repeat(room) };
    expect(packContent(largest)).toHaveLength(262_144);
    expect(unpackContent(packContent(largest)!)).toEqual(largest);
    expect(fitsInChange(largest)).toBe(true);
    expect(fitsInChange({ ...content, values: 'x'.repeat(room + 1) })).toBe(false);
    expect(packContent(testContent())).toHaveLength(2048);
  });

  it('SINK-14: refuses text that is not UTF-8 and names from the object prototype', () => {
    const json = JSON.stringify(testContent('Kopi é'));
    expect(unpackContent(packed(toUtf8(json)))).not.toBeNull();
    const broken = toUtf8(json);
    broken[broken.indexOf(0xc3)] = 0xff;
    expect(unpackContent(packed(broken))).toBeNull();
    expect(unpackContent(packed(toUtf8(json.replace('record', 'toString'))))).toBeNull();
    expect(unpackContent(packed(toUtf8('null')))).toBeNull();
    expect(unpackContent(new Uint8Array(3))).toBeNull();
  });
});

describe('a signing key', () => {
  it.each(SMALL_ORDER_KEYS)('AMAN-9: refuses the key of small order %s', (key) => {
    expect(isWeakSignKey(key)).toBe(true);
  });

  it('AMAN-9: refuses a key that is not a point', () => {
    expect(isWeakSignKey('f'.repeat(64))).toBe(true);
    expect(isWeakSignKey('00')).toBe(true);
  });
});

describe('a send', () => {
  it('SINK-14: another phone opens 100 locked changes, and each box has its own nonce', async () => {
    const copy = await startCopy();
    const changes = await lock(copy, copy.phone, NO_CHANGE, 100);
    const received = await newReceiver(copy)(copy.list, [sendOf(copy, copy.phone, changes)]);
    expect(new Set(codesOf(received))).toEqual(new Set(['accept']));
    expect(received[0]).toMatchObject({ content: { values: { name: 'Kopi' } } });
    expect(new Set(changes.map(({ box }) => toHex(box.slice(0, 12)))).size).toBe(100);
  });

  it('SINK-14: takes the hash of a box from the native digest', async () => {
    const copy = await startCopy();
    const [change] = await lock(copy, copy.phone, NO_CHANGE);
    expect(digest).toHaveBeenCalledWith('SHA-256', change!.box);
    jest.mocked(digest).mockClear();
    await newReceiver(copy)(copy.list, [sendOf(copy, copy.phone, [change!])]);
    expect(digest).toHaveBeenCalledTimes(1);
  });

  it('SINK-14: refuses no change, 101 changes, a gap and a change of another phone', async () => {
    const copy = await startCopy();
    const changes = await lock(copy, copy.phone, NO_CHANGE, 101);
    const send = (part: typeof changes) => () => signSend(copy.own, copy.phone, part);
    expect(send([])).toThrow(RangeError);
    expect(send(changes)).toThrow(RangeError);
    expect(send([changes[0]!, changes[2]!])).toThrow('consecutive');
    expect(() => signSend(copy.own, { ...copy.phone, id: newId() }, changes.slice(0, 1))).toThrow();
  });

  it('SINK-14: does not lock a content that is too large', async () => {
    const { own, list, dataKeys, phone } = await startCopy();
    const content = { ...testContent(), values: 'x'.repeat(262_144) };
    await expect(
      lockChanges({ own, list, dataKeys, phone: phone.id }, NO_CHANGE, [{ id: newId(), content }]),
    ).rejects.toThrow('too large');
  });

  it('SINK-14: refuses a send with a wrong first number or a signature of a wrong length', async () => {
    const copy = await startCopy();
    const send = sendOf(copy, copy.phone, await lock(copy, copy.phone, NO_CHANGE));
    const codes = async (change: Partial<typeof send>) =>
      codesOf(await newReceiver(copy)(copy.list, [{ ...send, ...change }]));
    expect(await codes({ first: 0.5 })).toEqual(['not_signed']);
    expect(
      await codes({ first: -1, hashes: [...send.hashes, ...send.hashes, ...send.hashes] }),
    ).toEqual(['signature_bad']);
    expect(await codes({ signature: fromHex('00') })).toEqual(['signature_bad']);
    expect(await codes({ hashes: Array.from({ length: 101 }, () => send.hashes[0]!) })).toEqual([
      'signature_bad',
    ]);
  });
});

describe('an empty box', () => {
  const emptied = <T extends { box: Uint8Array }>(change: T) => ({
    ...change,
    box: new Uint8Array(0),
  });
  const idOf = (change: { header: Uint8Array<ArrayBuffer> }) => decodeHeader(change.header)!.change;

  async function removal(copy: TestCopy & Awaited<ReturnType<typeof startCopy>>) {
    const [first] = await lock(copy, copy.phone, NO_CHANGE);
    const [second] = await lock(copy, copy.phone, endOf([first!]), 1, [idOf(first!)]);
    return [first!, second!] as const;
  }

  it('SINK-14: a removal that is empty itself still closes the changes before it', async () => {
    const copy = await startCopy();
    const [first, second] = await removal(copy);
    const third = await lock(copy, copy.phone, endOf([second]), 1, [idOf(second)]);
    const changes = [emptied(first), emptied(second), ...third];
    const send = sendOf(copy, copy.phone, changes);
    expect(codesOf(await newReceiver(copy)(copy.list, [send]))).toEqual([
      'emptied',
      'emptied',
      'accept',
    ]);
  });

  it('SINK-14: a removal with a wrong content closes nothing', async () => {
    const copy = await startCopy();
    const { own, list, dataKeys, phone } = copy;
    const [first] = await lock(copy, phone, NO_CHANGE);
    const [bad] = await lockChain({ own, list, dataKeys, phone: phone.id }, endOf([first!]), [
      {
        format: 1,
        change: newId(),
        item: '1'.repeat(64),
        removes: [idOf(first!)],
        packed: packContent(testContent())!,
      },
    ]);
    const send = sendOf(copy, phone, [emptied(first!), bad!]);
    expect(codesOf(await newReceiver(copy)(list, [send]))).toEqual(['missing', 'item_wrong']);
  });

  it('SINK-14: a note closes a change whose box is gone', async () => {
    const copy = await startCopy();
    const { own, list, dataKeys, phone } = copy;
    const [first] = await lock(copy, phone, NO_CHANGE);
    const note = { type: 'note' as const, id: newId(), parents: [], closes: [idOf(first!)] };
    const access = { own, list, dataKeys, phone: phone.id };
    const locked = await lockChanges(access, endOf([first!]), [{ id: newId(), content: note }]);
    const send = sendOf(copy, phone, [emptied(first!), ...locked]);
    expect(codesOf(await newReceiver(copy)(list, [send]))).toEqual(['emptied', 'accept']);
  });
});

describe('a locked box', () => {
  it('AMAN-9: does not open after a change of one byte', async () => {
    const copy = await startCopy();
    const [change] = await lock(copy, copy.phone, NO_CHANGE);
    const box = change!.box.slice();
    box[20]! ^= 1;
    const send = sendOf(copy, copy.phone, [change!]);
    const changed = { ...send, changes: [{ ...change!, box }] };
    expect(codesOf(await newReceiver(copy)(copy.list, [changed]))).toEqual(['box_damaged']);
  });

  it('AMAN-9: gives a new box for the same content', async () => {
    const [content, key, data] = [new Uint8Array(8), new Uint8Array(32), new Uint8Array(4)];
    const boxes = [await sealBox(content, key, data), await sealBox(content, key, data)];
    expect(toHex(boxes[0]!)).not.toBe(toHex(boxes[1]!));
  });
});
