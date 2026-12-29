import {
  requestAccount,
  requestNewAccount,
  requestProofLink,
  requestSignIn,
} from './accountRequests';
import { TIME_LIMIT } from './sendRequest';
import { ServerError, sessionEndOf, sessionEndReasons } from './serverError';
import {
  accountAnswer,
  ACCOUNT_ID,
  createTestServer,
  EMAIL,
  PASSWORD,
  refusal,
  SESSION,
  sessionAnswer,
  type TestReply,
} from './testServer';

const credentials = { email: EMAIL, password: PASSWORD };
const session = { accountId: ACCOUNT_ID, token: SESSION };

const errorOf = async (request: Promise<unknown>) => {
  const error: unknown = await request.then(
    () => null,
    (reason: unknown) => reason,
  );
  if (!(error instanceof ServerError)) throw new Error('No server error');
  return error;
};

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('requests to the server', () => {
  it('SINK-11: sends the email and the password and reads the new account', async () => {
    const server = createTestServer({ 'POST /v1/accounts': sessionAnswer() });
    await expect(requestNewAccount(credentials)).resolves.toEqual({
      accountId: ACCOUNT_ID,
      email: EMAIL,
      isEmailProved: false,
      token: SESSION,
    });
    expect(server.requests).toEqual([
      {
        route: 'POST /v1/accounts',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: credentials,
      },
    ]);
  });

  it('AMAN-4: sends the session and the account id together', async () => {
    const server = createTestServer({
      'GET /v1/account': { status: 200, body: accountAnswer(true) },
      'POST /v1/email-proofs/links': { status: 204 },
    });
    await requestAccount(session);
    await requestProofLink(session);
    for (const { headers } of server.requests) {
      expect(headers).toMatchObject({
        Authorization: `Bearer ${SESSION}`,
        'Account-Id': ACCOUNT_ID,
      });
    }
  });

  it.each<[string, TestReply, string]>([
    ['no internet', 'no_connection', 'no_connection'],
    ['an answer that stops', 'lost_answer', 'no_answer'],
    ['a page of another network', { status: 200, text: '<html></html>' }, 'answer_not_correct'],
    ['an empty answer', { status: 200 }, 'answer_not_correct'],
    ['a session that is not correct', sessionAnswer(false, 'short'), 'answer_not_correct'],
    ['an account without an id', { status: 201, body: { session: SESSION } }, 'answer_not_correct'],
    ['a refusal without a code', { status: 401, text: 'Sign in' }, 'answer_not_correct'],
    ['a code that is not known', { status: 409, body: { code: EMAIL } }, 'request_refused'],
    ['a broken server', { status: 502, text: '<html></html>' }, 'server_error'],
    ['a server that is busy', refusal(503, 'server_busy'), 'server_busy'],
    ['a wrong password', refusal(403, 'sign_in_refused'), 'sign_in_refused'],
  ])('SINK-11, PRIV-1: %s gives a fixed error', async (_, reply, code) => {
    createTestServer({ 'POST /v1/sessions': reply });
    const error = await errorOf(requestSignIn(credentials));
    expect(error.code).toBe(code);
    expect(error.cause).toBeUndefined();
    const shown = `${String(error)} ${error.stack} ${JSON.stringify({ ...error })}`;
    expect(shown).not.toContain(EMAIL);
    expect(shown).not.toContain(PASSWORD);
  });

  it('SINK-11: stops a request without an answer at the time limit', async () => {
    jest.useFakeTimers();
    const server = createTestServer({ 'POST /v1/sessions': 'never' });
    const result = errorOf(requestSignIn(credentials));
    await jest.advanceTimersByTimeAsync(TIME_LIMIT - 1);
    const signal = server.fetchMock.mock.calls[0]?.[1]?.signal;
    expect(signal?.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    expect((await result).code).toBe('no_answer');
    expect(signal?.aborted).toBe(true);
  });

  it('AMAN-4: keeps the time to wait', async () => {
    createTestServer({ 'POST /v1/sessions': refusal(429, 'too_many_passwords', 540) });
    const { code, waitSeconds } = await errorOf(requestSignIn(credentials));
    expect({ code, waitSeconds }).toEqual({ code: 'too_many_passwords', waitSeconds: 540 });
  });

  it.each(sessionEndReasons)('SINK-13: %s ends the session', async (reason) => {
    createTestServer({ 'GET /v1/account': refusal(401, reason) });
    expect(sessionEndOf(await errorOf(requestAccount(session)))).toBe(reason);
  });

  it('SINK-13: a session that the server does not know is an ended session', () => {
    expect(sessionEndOf(new ServerError('session_required'))).toBe('session_ended');
    expect(sessionEndOf(new ServerError('answer_not_correct'))).toBeNull();
    expect(sessionEndOf(new Error('session_ended'))).toBeNull();
  });
});
