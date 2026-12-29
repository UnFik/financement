import { builtInCategories } from '@/data/categories/builtInCategories';
import { addBuiltInCategories } from '@/data/categories/categoryRepository';
import { getIntroduction } from '@/data/settings/introduction';
import { DomainError } from '@/domain/errors';
import { createTestData, type TestData } from '@/test/createTestData';
import {
  checkAccount,
  checkPasswordForDeletion,
  countRecords,
  deleteAccount,
  forgetDeletedAccount,
  getAccount,
  makeAccount,
  sendProofLink,
  signIn,
  signOutEverywhere,
} from './accountRepository';
import {
  accountAnswer,
  ACCOUNT_ID,
  createTestServer,
  EMAIL,
  PASSWORD,
  PERMISSION,
  refusal,
  SESSION,
  sessionAnswer,
  type TestReply,
} from './testServer';

const credentials = { email: EMAIL, password: PASSWORD };
const correct: TestReply = { status: 200, body: accountAnswer() };

async function addRecords({ database }: TestData) {
  await database.write(async (sql) => {
    await sql.run(
      `INSERT INTO wallets
        (id, name, type, currency, opening_balance, opening_date, created_at, updated_at)
       VALUES ('cash', 'Tunai', 'cash', 'IDR', 0, '2026-12-21', 1, 1)`,
    );
    for (const [id, deletedAt] of [
      ['coffee', null],
      ['bread', null],
      ['old', 1],
    ] as const) {
      await sql.run(
        `INSERT INTO records
          (id, type, name, amount, currency, wallet_id, category_id, local_date, time_zone,
           created_at, updated_at, deleted_at, deleted_date)
         VALUES (?, 'expense', 'Contoh', 100, 'IDR', 'cash',
           (SELECT id FROM categories WHERE type = 'expense' LIMIT 1),
           '2026-12-21', 'Asia/Jakarta', 1, 1, ?, ?)`,
        [id, deletedAt, deletedAt && '2026-12-21'],
      );
    }
    await sql.run("INSERT INTO settings (key, value) VALUES ('introduction_complete', '1')");
  });
}

async function startSignedIn() {
  const context = await createTestData();
  await addBuiltInCategories(context);
  await addRecords(context);
  const server = createTestServer({
    'POST /v1/sessions': sessionAnswer(),
    'GET /v1/account': correct,
  });
  await signIn(context, credentials);
  return { context, server };
}

const countRows = async ({ database }: TestData, table: string) =>
  (await database.first<{ total: number }>(`SELECT count(*) AS total FROM ${table}`))?.total;

const sessionOf = async ({ database }: TestData) =>
  (await database.first<{ session: string | null }>('SELECT session FROM account'))?.session;

afterEach(() => jest.restoreAllMocks());

describe('account on the phone', () => {
  it('SINK-11: makes an account and keeps the session', async () => {
    const context = await createTestData();
    createTestServer({ 'POST /v1/accounts': sessionAnswer() });
    expect(await getAccount(context)).toBeNull();
    await makeAccount(context, credentials);
    expect(await getAccount(context)).toEqual({
      email: EMAIL,
      isEmailProved: false,
      endReason: null,
      deletionChoice: null,
    });
    expect(await sessionOf(context)).toBe(SESSION);
  });

  it('SINK-12: a refused sign-in changes nothing', async () => {
    const context = await createTestData();
    createTestServer({ 'POST /v1/sessions': refusal(403, 'sign_in_refused') });
    await expect(signIn(context, credentials)).rejects.toThrow('sign_in_refused');
    expect(await getAccount(context)).toBeNull();
  });

  it('SINK-11: does not send a request without a session', async () => {
    const context = await createTestData();
    const server = createTestServer();
    expect(await checkAccount(context)).toBe('no_session');
    await expect(sendProofLink(context)).rejects.toThrow('session_ended');
    expect(server.requests).toEqual([]);
  });

  it('SINK-22: a check reads the proof of the email', async () => {
    const { context, server } = await startSignedIn();
    server.set('GET /v1/account', { status: 200, body: accountAnswer(true) });
    expect(await checkAccount(context)).toBe('signed_in');
    expect((await getAccount(context))?.isEmailProved).toBe(true);
  });

  it('SINK-22: a request for a link after the proof shows that the email is proved', async () => {
    const { context, server } = await startSignedIn();
    server.set('POST /v1/email-proofs/links', refusal(409, 'email_proved'));
    await sendProofLink(context);
    expect((await getAccount(context))?.isEmailProved).toBe(true);
  });

  it.each<TestReply>(['no_connection', 'lost_answer', { status: 401, text: 'Sign in' }])(
    'SINK-13: an answer that is not certain keeps the session: %p',
    async (reply) => {
      const { context, server } = await startSignedIn();
      server.set('GET /v1/account', reply);
      await expect(checkAccount(context)).rejects.toThrow();
      expect(await sessionOf(context)).toBe(SESSION);
    },
  );

  it('SINK-13, AMAN-4: an ended session keeps the reason and the records', async () => {
    const { context, server } = await startSignedIn();
    server.set('GET /v1/account', refusal(401, 'password_changed'));
    expect(await checkAccount(context)).toBe('ended');
    expect(await getAccount(context)).toMatchObject({
      email: EMAIL,
      endReason: 'password_changed',
    });
    expect(await sessionOf(context)).toBeNull();
    expect(await countRecords(context)).toBe(2);
    await signIn(context, credentials);
    expect((await getAccount(context))?.endReason).toBeNull();
  });

  it('SINK-13: a late refusal does not end a newer session', async () => {
    const { context, server } = await startSignedIn();
    server.set('GET /v1/account', 'never');
    let answer = (_: Response) => undefined as void;
    server.fetchMock.mockImplementationOnce(
      () => new Promise<Response>((resolve) => (answer = resolve)),
    );
    const check = checkAccount(context);
    while (server.fetchMock.mock.calls.length < 2) await Promise.resolve();
    server.set('POST /v1/sessions', sessionAnswer(false, 'N'.repeat(43)));
    await signIn(context, credentials);
    const text = async () => JSON.stringify({ code: 'session_ended' });
    answer({ ok: false, status: 401, text } as Response);
    await check;
    expect(await sessionOf(context)).toBe('N'.repeat(43));
  });

  it.each<[string, TestReply]>([
    ['the server confirms', { status: 204 }],
    ['an earlier answer was lost', refusal(401, 'signed_out_everywhere')],
  ])('AMAN-4: signs out on all devices when %s', async (_, reply) => {
    const { context, server } = await startSignedIn();
    server.set('DELETE /v1/sessions', reply);
    await signOutEverywhere(context);
    expect((await getAccount(context))?.endReason).toBe('signed_out_everywhere');
    expect(await countRecords(context)).toBe(2);
  });

  it('AMAN-4: signs nobody out without internet', async () => {
    const { context, server } = await startSignedIn();
    server.set('DELETE /v1/sessions', 'no_connection');
    await expect(signOutEverywhere(context)).rejects.toThrow('no_connection');
    expect(await sessionOf(context)).toBe(SESSION);
  });
});

describe('deletion of the account', () => {
  it('DATA-4: asks for a permission with the password', async () => {
    const { context, server } = await startSignedIn();
    server.set('POST /v1/password-checks', {
      status: 201,
      body: { permission: PERMISSION, expires_at: 1 },
    });
    await expect(checkPasswordForDeletion(context, PASSWORD)).resolves.toBe(PERMISSION);
    expect(server.requests.at(-1)?.body).toEqual({ password: PASSWORD, purpose: 'delete_account' });
  });

  it('DATA-4: "keep" removes the account and keeps the records', async () => {
    const { context, server } = await startSignedIn();
    server.set('DELETE /v1/account', { status: 204 });
    await deleteAccount(context, { permission: PERMISSION, choice: 'keep' });
    expect(server.requests.at(-1)?.headers).toMatchObject({
      'Account-Id': ACCOUNT_ID,
      'Password-Permission': PERMISSION,
    });
    expect(await getAccount(context)).toMatchObject({
      endReason: 'account_deleted',
      deletionChoice: 'keep',
    });
    expect(await countRecords(context)).toBe(2);
    await forgetDeletedAccount(context);
    expect(await getAccount(context)).toBeNull();
  });

  it('DATA-4: "delete" removes all records after the server confirms', async () => {
    const { context, server } = await startSignedIn();
    server.set('DELETE /v1/account', { status: 204 });
    await deleteAccount(context, { permission: PERMISSION, choice: 'delete' });
    for (const table of ['wallets', 'records', 'record_parts', 'favorites', 'settings']) {
      expect(await countRows(context, table)).toBe(0);
    }
    expect(await countRows(context, 'categories')).toBe(builtInCategories.length);
    expect(await countRows(context, 'change_log')).toBe(builtInCategories.length);
    expect((await getIntroduction(context)).isComplete).toBe(false);
    expect(await getAccount(context)).toMatchObject({ deletionChoice: 'delete' });
  });

  it('DATA-4: no internet before the deletion is certain and keeps everything', async () => {
    const { context, server } = await startSignedIn();
    server.set('GET /v1/account', 'no_connection');
    await expect(
      deleteAccount(context, { permission: PERMISSION, choice: 'delete' }),
    ).rejects.toThrow('no_connection');
    expect(server.sent('DELETE /v1/account')).toHaveLength(0);
    expect((await getAccount(context))?.deletionChoice).toBeNull();
    expect(await countRecords(context)).toBe(2);
  });

  it('DATA-4: a refused deletion keeps everything and clears the selection', async () => {
    const { context, server } = await startSignedIn();
    server.set('DELETE /v1/account', refusal(403, 'permission_refused'));
    await expect(
      deleteAccount(context, { permission: PERMISSION, choice: 'delete' }),
    ).rejects.toThrow('permission_refused');
    expect((await getAccount(context))?.deletionChoice).toBeNull();
    expect(await countRecords(context)).toBe(2);
  });

  it.each([
    ['keep', 2],
    ['delete', 0],
  ] as const)('decision 143: a lost answer and "%s" complete later', async (choice, left) => {
    const { context, server } = await startSignedIn();
    server.set('DELETE /v1/account', 'lost_answer');
    await expect(deleteAccount(context, { permission: PERMISSION, choice })).rejects.toThrow(
      'no_answer',
    );
    expect(await countRecords(context)).toBe(2);
    expect((await getAccount(context))?.deletionChoice).toBe(choice);
    server.set('GET /v1/account', 'no_connection');
    await expect(checkAccount(context)).rejects.toThrow('no_connection');
    expect(await countRecords(context)).toBe(2);
    server.set('GET /v1/account', refusal(401, 'account_deleted'));
    expect(await checkAccount(context)).toBe('ended');
    expect(await countRecords(context)).toBe(left);
    expect(server.sent('DELETE /v1/account')).toHaveLength(1);
  });

  it('decision 143: a request that did not arrive clears the selection later', async () => {
    const { context, server } = await startSignedIn();
    server.set('DELETE /v1/account', 'no_connection');
    await expect(
      deleteAccount(context, { permission: PERMISSION, choice: 'delete' }),
    ).rejects.toThrow('no_connection');
    expect(await checkAccount(context)).toBe('waits_for_proof');
    expect((await getAccount(context))?.deletionChoice).toBeNull();
    expect(await countRecords(context)).toBe(2);
  });

  it('decision 143: a second try finds the deleted account and completes', async () => {
    const { context, server } = await startSignedIn();
    server.set('DELETE /v1/account', 'lost_answer');
    const deletion = { permission: PERMISSION, choice: 'delete' } as const;
    await expect(deleteAccount(context, deletion)).rejects.toThrow('no_answer');
    server.set('GET /v1/account', refusal(401, 'account_deleted'));
    await deleteAccount(context, deletion);
    expect(await countRecords(context)).toBe(0);
  });

  it('decision 143: a different request keeps the selection for the deletion', async () => {
    const { context, server } = await startSignedIn();
    server.set('DELETE /v1/account', 'lost_answer');
    const deletion = { permission: PERMISSION, choice: 'delete' } as const;
    await expect(deleteAccount(context, deletion)).rejects.toThrow('no_answer');
    server.set('POST /v1/password-checks', refusal(401, 'account_deleted'));
    await expect(checkPasswordForDeletion(context, PASSWORD)).rejects.toThrow('account_deleted');
    expect(await getAccount(context)).toMatchObject({ endReason: null, deletionChoice: 'delete' });
    server.set('GET /v1/account', refusal(401, 'account_deleted'));
    expect(await checkAccount(context)).toBe('ended');
    expect(await countRecords(context)).toBe(0);
  });

  it('DATA-4: the sample file of the development build becomes empty', async () => {
    const { context, server } = await startSignedIn();
    server.set('DELETE /v1/account', { status: 204 });
    const deletion = { permission: PERMISSION, choice: 'delete' } as const;
    await deleteAccount(context, deletion, async () => {
      throw new DomainError('encryption_missing');
    });
    expect(await countRecords(context)).toBe(0);
    expect(await getAccount(context)).toMatchObject({
      endReason: 'account_deleted',
      deletionChoice: 'delete',
    });
  });

  it('DATA-4: a deletion on another phone keeps the records here', async () => {
    const { context, server } = await startSignedIn();
    server.set('GET /v1/account', refusal(401, 'account_deleted'));
    expect(await checkAccount(context)).toBe('ended');
    expect(await getAccount(context)).toMatchObject({
      endReason: 'account_deleted',
      deletionChoice: null,
    });
    expect(await countRecords(context)).toBe(2);
    expect(await checkAccount(context)).toBe('ended');
  });
});
