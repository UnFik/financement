import { getRandomValues } from 'expo-crypto';

import { toHex, ZERO_ID } from './bytes';
import { addPhone, leaveList, listedPhone, replaceKeys, startList } from './changeList';
import { NO_CHANGE } from './checkpoints';
import { decodeHeader } from './header';
import { openDataKeys } from './keyBox';
import { newPhoneKeys, type PhoneKeys } from './keys';
import { extendList, KINDS, MAX_PHONES } from './phoneList';
import { newRecoveryCode, recoveryKeys } from './recoveryCode';
import { lockAgain } from './send';
import {
  accepted,
  codesOf,
  endOf,
  hexOf,
  lock,
  newReceiver,
  noChanges,
  sendOf,
  startCopy,
  withPhone,
} from './testCopy';

jest.mock('expo-crypto', () => jest.requireActual('./webCrypto'));

async function threePhones() {
  const a = await startCopy();
  const b = await withPhone(a, a.phone);
  const c = await withPhone({ ...a, list: b.list }, a.phone);
  return { ...a, list: c.list, a: a.phone, b: b.phone, c: c.phone, entries: [a, b, c] };
}

const newCode = (own: { account: string; copy: string }) => recoveryKeys(newRecoveryCode(), own);
const receiverOf = ({ id, boxSecret }: PhoneKeys) => ({ id, boxSecret });

describe('the keys of a phone', () => {
  it('SINK-14: come from the random values of the phone and are different each time', () => {
    jest.mocked(getRandomValues).mockClear();
    const [first, second] = [listedPhone(newPhoneKeys()), listedPhone(newPhoneKeys())];
    expect(getRandomValues).toHaveBeenCalledTimes(6);
    expect(new Set([...Object.values(first), ...Object.values(second)]).size).toBe(6);
  });
});

describe('the phone list', () => {
  it('SINK-14: each phone opens the data key with its own key box only', async () => {
    const { own, phone, list, dataKeys } = await startCopy();
    const added = await withPhone({ own, list, dataKeys }, phone);
    const open = (receiver: PhoneKeys) =>
      openDataKeys({
        own,
        list: added.list,
        receiver: { ...receiverOf(receiver), id: added.phone.id },
        keyBoxes: [added.keyBox],
        oldKeyBoxes: [],
      });
    expect(accepted(await open(added.phone)).dataKeys).toEqual(dataKeys);
    expect((await open(phone)).code).toBe('box_bad');
  });

  it('SINK-23: refuses a list with a missing entry and a list from the start again', async () => {
    const { own, entries } = await threePhones();
    const signed = entries.map((it) => it.signed);
    expect(extendList([], [signed[0]!, signed[2]!], own).code).toBe('order_bad');
    expect(extendList([], signed.slice(1), own).code).toBe('order_bad');
    expect(extendList(entries[2]!.list, signed.slice(2), own).code).toBe('order_bad');
    expect(extendList([], signed, own)).toEqual({ code: 'ok', list: entries[2]!.list });
  });

  it('SINK-23: accepts 20 phones and refuses number 21', async () => {
    let copy: Pick<Awaited<ReturnType<typeof startCopy>>, 'own' | 'list' | 'dataKeys'>;
    const start = await startCopy();
    copy = start;
    while (copy.list.at(-1)!.phones.length < MAX_PHONES) {
      copy = { ...copy, list: (await withPhone(copy, start.phone)).list };
    }
    const signer = { phone: start.phone, chainEnds: noChanges };
    const result = await addPhone(copy, listedPhone(newPhoneKeys()), signer);
    expect(result.code).toBe('entry_bad');
  });

  it('SINK-23: does not add a phone two times or a phone that left', async () => {
    const { own, list, dataKeys, a, b, c } = await threePhones();
    const signer = { phone: a, chainEnds: noChanges };
    expect((await addPhone({ own, list, dataKeys }, listedPhone(b), signer)).code).toBe('rule_bad');
    const left = accepted(leaveList(own, list, c, noChanges));
    expect(left.list.at(-1)).toMatchObject({ kind: KINDS.leave, key: 1 });
    expect(left.list.at(-1)!.phones.map(({ id }) => id)).toEqual([a.id, b.id]);
    const again = await addPhone({ own, list: left.list, dataKeys }, listedPhone(c), signer);
    expect(again.code).toBe('rule_bad');
  });

  it('SINK-23: a phone that is not in the list cannot change it', async () => {
    const { own, list, dataKeys } = await startCopy();
    const stranger = newPhoneKeys();
    const added = await addPhone({ own, list, dataKeys }, listedPhone(stranger), {
      phone: stranger,
      chainEnds: noChanges,
    });
    expect(added.code).toBe('signer_unknown');
    const stolen = { ...stranger, id: list[0]!.phones[0]!.id };
    const keys = await replaceKeys({ own, list, dataKeys }, stolen, noChanges, newCode(own));
    expect(keys.code).toBe('signature_bad');
  });

  it('SINK-23: a removal without new keys and a removal of the own phone are refused', async () => {
    const { own, list, dataKeys, a, b, c } = await threePhones();
    const asLeave = leaveList(own, list, { ...a, id: b.id }, noChanges);
    expect(asLeave.code).toBe('signature_bad');
    const access = { own, list, dataKeys };
    expect((await replaceKeys(access, a, noChanges, newCode(own), a.id)).code).toBe('rule_bad');
    const removed = accepted(await replaceKeys(access, a, noChanges, newCode(own), c.id));
    await expect(
      replaceKeys({ ...access, list: removed.list }, a, noChanges, newCode(own), c.id),
    ).rejects.toThrow('not in the list');
  });

  it('SINK-19: a new code must be different from the code before', async () => {
    const { own, list, dataKeys, phone, code } = await startCopy();
    const access = { own, list, dataKeys };
    const same = await replaceKeys(access, phone, noChanges, recoveryKeys(code, own));
    expect(same.code).toBe('rule_bad');
  });
});

describe('the removal of a phone', () => {
  async function removal() {
    const three = await threePhones();
    const { own, list, dataKeys, a, b, c } = three;
    const copy = { own, list, dataKeys };
    const fromC = await lock(copy, c, NO_CHANGE, 2);
    const chainEnds = new Map([[c.id, endOf(fromC)]]);
    const removed = accepted(await replaceKeys(copy, a, chainEnds, newCode(own), c.id));
    return { ...three, copy, a, b, c, fromC, removed };
  }

  it('SINK-23: the phones that stay open the new and the old data key', async () => {
    const { own, b, c, removed } = await removal();
    const { keyBoxes, oldKeyBox, list, dataKeys } = removed;
    expect(list.at(-1)!.key).toBe(2);
    const open = (phone: PhoneKeys, oldKeyBoxes = [oldKeyBox]) =>
      openDataKeys({ own, list, receiver: receiverOf(phone), keyBoxes, oldKeyBoxes });
    expect(accepted(await open(b)).dataKeys).toEqual(new Map([...dataKeys].reverse()));
    expect((await open(b, [])).code).toBe('key_missing');
    expect((await open(c)).code).toBe('key_missing');
    expect(keyBoxes.map(({ receiver }) => receiver)).not.toContain(c.id);
    const stolen = { ...receiverOf(c), id: b.id };
    const other = await openDataKeys({
      own,
      list,
      receiver: stolen,
      keyBoxes,
      oldKeyBoxes: [oldKeyBox],
    });
    expect(other.code).toBe('box_bad');
  });

  it('SINK-23: a late change with the old key is refused, and the earlier ones stay', async () => {
    const { copy, c, fromC, removed } = await removal();
    const late = await lock(copy, c, endOf(fromC));
    const receive = newReceiver({ ...copy, dataKeys: removed.dataKeys });
    const sends = [sendOf(copy, c, fromC), sendOf(copy, c, late)];
    expect(codesOf(await receive(removed.list, sends))).toEqual([
      'accept',
      'accept',
      'after_close',
    ]);
  });

  it('SINK-23: a change of a removed phone waits until it connects to the checkpoint', async () => {
    const { copy, c, fromC, removed } = await removal();
    const receive = newReceiver({ ...copy, dataKeys: removed.dataKeys });
    const [first, second] = fromC.map((change) => sendOf(copy, c, [change]));
    expect(codesOf(await receive(removed.list, [first!]))).toEqual(['wait']);
    expect(codesOf(await receive(removed.list, [first!, second!]))).toEqual(['accept', 'accept']);
  });

  it('SINK-23: a checkpoint never goes back', async () => {
    const { own, a, b, fromC, removed, copy } = await removal();
    const access = { own, list: removed.list, dataKeys: removed.dataKeys };
    const fromB = await lock({ ...copy, ...access }, b, NO_CHANGE, 2);
    const ends = new Map([[b.id, endOf(fromB)]]);
    const second = accepted(await replaceKeys(access, a, ends, newCode(own)));
    const lower = new Map([[b.id, endOf(fromB.slice(0, 1))]]);
    const third = accepted(await replaceKeys({ ...access, ...second }, a, lower, newCode(own)));
    expect(third.list.at(-1)!.checkpoints[1]).toEqual({ phone: b.id, ...endOf(fromB) });
    const other = new Map([[b.id, { number: 2, hash: endOf(fromC).hash }]]);
    const fork = await replaceKeys({ ...access, ...second }, a, other, newCode(own));
    expect(fork.code).toBe('checkpoint_bad');
  });
});

describe('the replacement of the data key', () => {
  async function replaced(coveredCount: number) {
    const start = await startCopy();
    const added = await withPhone(start, start.phone);
    const copy = { own: start.own, list: added.list, dataKeys: start.dataKeys };
    const own = await lock(copy, added.phone, NO_CHANGE, 3);
    const chainEnds =
      coveredCount > 0 ? new Map([[added.phone.id, endOf(own.slice(0, coveredCount))]]) : noChanges;
    const keys = accepted(await replaceKeys(copy, start.phone, chainEnds, newCode(start.own)));
    const access = {
      own: start.own,
      list: keys.list,
      dataKeys: keys.dataKeys,
      phone: added.phone.id,
    };
    return { copy, own, phone: added.phone, access };
  }

  it('SINK-19: an own change above the checkpoint is locked again with the same id and number', async () => {
    const { copy, own, phone, access } = await replaced(1);
    const again = accepted(await lockAgain(access, own)).changes;
    const fields = (changes: typeof own) =>
      changes.map(({ header }) => {
        const { change, number, item } = decodeHeader(header)!;
        return { change, number, item };
      });
    expect(fields(again)).toEqual(fields(own.slice(1)));
    expect(again.map(({ header }) => decodeHeader(header)!.key)).toEqual([2, 2]);
    expect(hexOf(again)).not.toEqual(hexOf(own.slice(1)));

    const receive = newReceiver({ ...copy, dataKeys: access.dataKeys });
    const sends = [sendOf(copy, phone, own.slice(0, 1)), sendOf(copy, phone, again)];
    expect(codesOf(await receive(access.list, sends))).toEqual(['accept', 'accept', 'accept']);
    const old = sendOf(copy, phone, own.slice(1));
    expect(codesOf(await receive(access.list, [old]))).toEqual(['after_close', 'after_close']);
  });

  it('SINK-19: an own change without a box keeps its id, number and box hash', async () => {
    const { copy, own, phone, access } = await replaced(0);
    const [first, second, third] = own;
    const emptied = [first!, { ...second!, box: new Uint8Array(0) }, third!];
    const again = accepted(await lockAgain(access, emptied)).changes;
    expect(again.map(({ box }) => box.length > 0)).toEqual([true, false, true]);
    expect(again[1]!.boxHash).toEqual(second!.boxHash);
    const before = decodeHeader(second!.header)!;
    const { change, item, number, key } = decodeHeader(again[1]!.header)!;
    expect({ change, item, number, key }).toEqual({
      change: before.change,
      item: before.item,
      number: 2,
      key: 2,
    });
    const receive = newReceiver({ ...copy, dataKeys: access.dataKeys });
    const sends = [sendOf(copy, phone, again)];
    expect(codesOf(await receive(access.list, sends))).toEqual(['accept', 'missing', 'accept']);
  });

  it('SINK-19: a present box that does not open is not sent again', async () => {
    const { own, access } = await replaced(0);
    const damaged = own.map((change) => ({ ...change, box: new Uint8Array(256) }));
    expect(await lockAgain(access, damaged)).toEqual({ code: 'box_bad' });
  });

  it('SINK-19: own changes at or below the checkpoint keep their bytes', async () => {
    const { own, access } = await replaced(3);
    expect(await lockAgain(access, own)).toEqual({ code: 'ok', changes: [] });
  });

  it('SINK-19: all own changes are locked again when the checkpoint has none', async () => {
    const { own, access } = await replaced(0);
    expect(accepted(await lockAgain(access, own)).changes).toHaveLength(3);
  });

  it('SINK-19: a different own hash at the checkpoint stops the sync', async () => {
    const { copy, phone, access } = await replaced(2);
    const other = await lock(copy, phone, NO_CHANGE, 3);
    expect((await lockAgain(access, other)).code).toBe('fork');
  });

  it('SINK-19: the next number comes after the checkpoint', async () => {
    const { copy, phone, access } = await replaced(2);
    const [next] = await lock({ ...copy, ...access }, phone, NO_CHANGE);
    expect(decodeHeader(next!.header)).toMatchObject({ number: 3, key: 2, listNumber: 3 });
  });
});

describe('the first list', () => {
  it('SINK-15: has a key box for the phone and for the recovery code', async () => {
    const own = { account: newPhoneKeys().id, copy: newPhoneKeys().id };
    const phone = newPhoneKeys();
    const code = newCode(own);
    const { list, keyBoxes, dataKeys } = accepted(await startList(own, phone, code));
    expect(keyBoxes.map(({ receiver }) => receiver)).toEqual([phone.id, ZERO_ID]);
    for (const receiver of [receiverOf(phone), { id: ZERO_ID, boxSecret: code.boxSecret }]) {
      const opened = accepted(
        await openDataKeys({ own, list, receiver, keyBoxes, oldKeyBoxes: [] }),
      );
      expect(toHex(opened.dataKeys.get(1)!)).toBe(toHex(dataKeys.get(1)!));
    }
  });
});
