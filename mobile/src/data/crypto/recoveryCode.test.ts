import { ZERO_ID } from './bytes';
import { replaceKeys, startList } from './changeList';
import { joinByCode } from './joinByCode';
import { openKeyBox } from './keyBox';
import { newPhoneKeys } from './keys';
import { newRecoveryCode, readRecoveryCode, recoveryKeys, showRecoveryCode } from './recoveryCode';
import { accepted, noChanges, startCopy } from './testCopy';

jest.mock('expo-crypto', () => jest.requireActual('./webCrypto'));

const SYMBOLS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

describe('a recovery code', () => {
  it('SINK-15: has 7 groups of 4 and is different for each account', () => {
    const codes = Array.from({ length: 200 }, () => showRecoveryCode(newRecoveryCode()));
    expect(new Set(codes).size).toBe(200);
    for (const code of codes)
      expect(code).toMatch(/^([0-9A-HJKMNP-TV-Z]{4} ){6}[0-9A-HJKMNP-TV-Z]{4}$/);
  });

  it('SINK-15: is correct with and without spaces', () => {
    const code = newRecoveryCode();
    const text = showRecoveryCode(code);
    for (const form of [text, text.replaceAll(' ', ''), text.toLowerCase()]) {
      expect(readRecoveryCode(form)).toEqual(code);
    }
  });

  it('SINK-15: finds one wrong character', () => {
    const text = showRecoveryCode(new Uint8Array(16).fill(7)).replaceAll(' ', '');
    const wrong = Array.from(text).flatMap((symbol, i) =>
      Array.from(
        SYMBOLS.replace(symbol, ''),
        (other) => text.slice(0, i) + other + text.slice(i + 1),
      ),
    );
    expect(wrong).toHaveLength(28 * 31);
    const notFound = wrong.filter((it) => readRecoveryCode(it) !== null);
    expect(notFound.length).toBeLessThanOrEqual(3);
    expect(readRecoveryCode(`${text.slice(0, -1)}${text.endsWith('0') ? '1' : '0'}`)).toBeNull();
  });
});

describe('a new phone with the recovery code', () => {
  const join = (
    copy: Pick<Awaited<ReturnType<typeof startCopy>>, 'own' | 'list' | 'keyBoxes'>,
    code: Uint8Array<ArrayBuffer>,
    oldKeyBoxes: Parameters<typeof joinByCode>[0]['oldKeyBoxes'] = [],
  ) => joinByCode({ ...copy, code, phone: newPhoneKeys(), oldKeyBoxes });

  it('SINK-16: opens the data keys and adds itself to the list', async () => {
    const copy = await startCopy();
    const joined = accepted(await join(copy, copy.code));
    expect(joined.dataKeys).toEqual(copy.dataKeys);
    expect(joined.list.at(-1)).toMatchObject({ signer: ZERO_ID, number: 2 });
    expect(joined.list.at(-1)!.phones).toHaveLength(2);
  });

  it('SINK-16: refuses the code of a different account', async () => {
    const copy = await startCopy();
    expect((await join(copy, newRecoveryCode())).code).toBe('code_wrong');
  });

  it('SINK-16: refuses a list that the server made for the public keys of the code', async () => {
    const { own, code } = await startCopy();
    const { list } = await startCopy();
    const { signKey, boxKey } = list[0]!.code;
    const serverList = list.map((entry) => ({ ...entry, code: { signKey, boxKey } }));
    expect((await join({ own, list: serverList, keyBoxes: [] }, code)).code).toBe('code_wrong');
    const keys = recoveryKeys(code, own);
    const mixed = { signSecret: newPhoneKeys().signSecret, boxSecret: keys.boxSecret };
    const server = accepted(await startList(own, newPhoneKeys(), mixed));
    expect((await join({ own, ...server }, code)).code).toBe('code_wrong');
  });

  it('SINK-19: the old code opens nothing after a new code', async () => {
    const { own, list, dataKeys, phone, code } = await startCopy();
    const newCode = newRecoveryCode();
    const access = { own, list, dataKeys };
    const next = accepted(await replaceKeys(access, phone, noChanges, recoveryKeys(newCode, own)));
    const copy = { own, list: next.list, keyBoxes: next.keyBoxes };
    expect((await join(copy, code, [next.oldKeyBox])).code).toBe('code_wrong');
    const { boxSecret } = recoveryKeys(code, own);
    for (const box of next.keyBoxes) {
      const opened = await openKeyBox(own, box, boxSecret, next.list.at(-1)!.keyCheck);
      expect(opened.code).toBe('box_bad');
    }
    const joined = accepted(await join(copy, newCode, [next.oldKeyBox]));
    expect([...joined.dataKeys.keys()].sort()).toEqual([1, 2]);
  });
});
