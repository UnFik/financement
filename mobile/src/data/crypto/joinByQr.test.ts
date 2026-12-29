import { extendList } from './phoneList';
import {
  approveJoin,
  checkJoinState,
  finishJoin,
  newJoinRequest,
  readJoinQr,
  showJoinQr,
} from './joinByQr';
import { replaceKeys } from './changeList';
import { lockDataKey } from './keyBox';
import { newPhoneKeys } from './keys';
import { newId, randomBytes } from './native';
import { newRecoveryCode, recoveryKeys } from './recoveryCode';
import { accepted, noChanges, startCopy } from './testCopy';

jest.mock('expo-crypto', () => jest.requireActual('./webCrypto'));

async function scanned() {
  const a = await startCopy();
  const phone = newPhoneKeys();
  const request = newJoinRequest(phone);
  const text = showJoinQr(a.own, request);
  const read = accepted(readJoinQr(text, a.own, a.list)).request;
  const signer = { phone: a.phone, chainEnds: noChanges };
  const approved = accepted(await approveJoin(a, read, signer));
  const answer = {
    own: a.own,
    request,
    phone,
    approval: approved.approval,
    entries: [a.signed, approved.signed],
    keyBoxes: [approved.keyBox],
    oldKeyBoxes: [],
  };
  return { a, phone, request, text, approved, answer, signer };
}

describe('the QR of a new phone', () => {
  it('SINK-16: has 196 characters, is not a link and gives the data keys to the new phone', async () => {
    const { a, text, approved, answer } = await scanned();
    expect(text).toMatch(/^FIN1[\w-]{192}$/);
    const joined = accepted(await finishJoin(answer));
    expect(joined.dataKeys).toEqual(a.dataKeys);
    expect(joined.list).toEqual(approved.list);
  });

  it('SINK-16: two requests of one phone have a different id and secret', () => {
    const phone = newPhoneKeys();
    const [first, second] = [newJoinRequest(phone), newJoinRequest(phone)];
    expect(first.id).not.toBe(second.id);
    expect(first.secret).not.toEqual(second.secret);
  });

  it('SINK-16: refuses a different QR', async () => {
    const { a, text } = await scanned();
    const others = [
      '',
      'https://example.com',
      text.toLowerCase(),
      text.replace('FIN1', 'FIN2'),
      text.slice(0, -1),
      `${text}A`,
      `${text}\n`,
      `${text.slice(0, -1)}=`,
      ` ${text}`,
    ];
    for (const other of others) {
      expect(readJoinQr(other, a.own, a.list)).toEqual({ code: 'qr_unknown' });
    }
  });

  it('SINK-16: refuses the QR of a different account or a different copy', async () => {
    const { a, text } = await scanned();
    for (const other of [{ account: newId() }, { copy: newId() }]) {
      expect(readJoinQr(text, { ...a.own, ...other }, a.list).code).toBe('account_other');
    }
  });

  it('SINK-16: refuses a signing key of small order', async () => {
    const { a, request } = await scanned();
    const phone = { ...request.phone, signKey: `01${'0'.repeat(62)}` };
    const text = showJoinQr(a.own, { ...request, phone });
    expect(readJoinQr(text, a.own, a.list).code).toBe('key_weak');
  });

  it('SINK-16: refuses a used QR', async () => {
    const { a, text, approved, request, signer } = await scanned();
    expect(readJoinQr(text, a.own, approved.list).code).toBe('qr_used');
    const again = await approveJoin({ ...a, list: approved.list }, request, signer);
    expect(again.code).toBe('rule_bad');
    expect(checkJoinState({ expiresAt: 300_000, isUsed: true }, 0)).toBe('qr_used');
  });

  it('SINK-16: refuses a QR after 5 minutes', () => {
    const state = { expiresAt: 300_000, isUsed: false };
    expect(checkJoinState(state, 299_999)).toBe('ok');
    expect(checkJoinState(state, 300_000)).toBe('qr_expired');
  });
});

describe('the approval of a new phone', () => {
  it('SINK-16: refuses the approval of a different request', async () => {
    const { answer, phone } = await scanned();
    const other = { ...answer, request: newJoinRequest(phone) };
    expect((await finishJoin(other)).code).toBe('approval_bad');
    expect((await finishJoin({ ...answer, approval: new Uint8Array(0) })).code).toBe(
      'approval_bad',
    );
  });

  it('SINK-16: the server cannot put its own list between the two phones', async () => {
    const { a, answer, request } = await scanned();
    const server = await startCopy();
    const own = a.own;
    const fake = accepted(
      await approveJoin(
        { ...server, own, list: a.list },
        { ...request, secret: randomBytes(16) },
        { phone: a.phone, chainEnds: noChanges },
      ),
    );
    const entries = [a.signed, fake.signed];
    const changed = { ...answer, entries, approval: fake.approval };
    expect((await finishJoin(changed)).code).toBe('approval_bad');
  });

  it('SINK-16: the server cannot replace the keys of the new phone', async () => {
    const { a, answer, request, signer } = await scanned();
    const serverPhone = { ...newPhoneKeys(), id: request.phone.id };
    const fakeRequest = { ...newJoinRequest(serverPhone), id: request.id };
    const fake = accepted(await approveJoin(a, fakeRequest, signer));
    const changed = { ...answer, entries: [a.signed, fake.signed], approval: fake.approval };
    expect((await finishJoin(changed)).code).toBe('approval_bad');
    expect((await finishJoin({ ...changed, approval: answer.approval })).code).toBe('approval_bad');
  });

  it('SINK-16: the server cannot give its own data key', async () => {
    const { answer, request, a } = await scanned();
    const { id: receiver, boxKey } = request.phone;
    const box = await lockDataKey(a.own, randomBytes(32), { key: 1, receiver, boxKey });
    expect((await finishJoin({ ...answer, keyBoxes: [box] })).code).toBe('key_wrong');
    expect((await finishJoin({ ...answer, keyBoxes: [] })).code).toBe('key_missing');
  });

  it('SINK-16: refuses a list without the entry of the new phone', async () => {
    const { a, answer } = await scanned();
    expect((await finishJoin({ ...answer, entries: [a.signed] })).code).toBe('approval_bad');
    expect((await finishJoin({ ...answer, entries: answer.entries.slice(1) })).code).toBe(
      'order_bad',
    );
  });

  it('SINK-16: accepts a list that changed after the approval', async () => {
    const { a, answer, approved } = await scanned();
    const code = recoveryKeys(newRecoveryCode(), a.own);
    const access = { own: a.own, list: approved.list, dataKeys: a.dataKeys };
    const next = accepted(await replaceKeys(access, a.phone, noChanges, code));
    const entries = [...answer.entries, next.signed];
    expect(extendList([], entries, a.own).code).toBe('ok');
    const joined = accepted(
      await finishJoin({
        ...answer,
        entries,
        keyBoxes: next.keyBoxes,
        oldKeyBoxes: [next.oldKeyBox],
      }),
    );
    expect(joined.dataKeys.size).toBe(2);
  });
});
