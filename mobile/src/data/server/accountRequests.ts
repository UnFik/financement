import { sendRequest, type ServerRequest, type Session } from './sendRequest';
import { ServerError } from './serverError';

export interface Credentials {
  readonly email: string;
  readonly password: string;
}

export interface ServerAccount {
  readonly accountId: string;
  readonly email: string;
  readonly isEmailProved: boolean;
}

export interface SignedInAccount extends ServerAccount {
  readonly token: string;
}

const TOKEN = /^[\w-]{43}$/;
const ACCOUNT_ID = /^[\w-]{22}$/;

const fieldsOf = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? { ...value } : {};

export const isToken = (value: unknown): value is string =>
  typeof value === 'string' && TOKEN.test(value);

function readAccountAnswer(answer: unknown): ServerAccount {
  const { account_id: accountId, email, email_proved: isEmailProved } = fieldsOf(answer);
  if (
    typeof accountId !== 'string' ||
    !ACCOUNT_ID.test(accountId) ||
    typeof email !== 'string' ||
    email === '' ||
    typeof isEmailProved !== 'boolean'
  ) {
    throw new ServerError('answer_not_correct');
  }
  return { accountId, email, isEmailProved };
}

async function requestSession(
  path: ServerRequest['path'],
  { email, password }: Credentials,
): Promise<SignedInAccount> {
  const answer = fieldsOf(await sendRequest({ method: 'POST', path, body: { email, password } }));
  if (!isToken(answer.session)) throw new ServerError('answer_not_correct');
  return { ...readAccountAnswer(answer.account), token: answer.session };
}

async function sendWithoutAnswer(request: ServerRequest): Promise<void> {
  if ((await sendRequest(request)) !== null) throw new ServerError('answer_not_correct');
}

export const requestNewAccount = (credentials: Credentials) =>
  requestSession('/v1/accounts', credentials);

export const requestSignIn = (credentials: Credentials) =>
  requestSession('/v1/sessions', credentials);

export const requestAccount = async (session: Session) =>
  readAccountAnswer(await sendRequest({ method: 'GET', path: '/v1/account', session }));

export const requestDeletion = (session: Session, permission: string) =>
  sendWithoutAnswer({ method: 'DELETE', path: '/v1/account', session, permission });

export const requestSignOutEverywhere = (session: Session) =>
  sendWithoutAnswer({ method: 'DELETE', path: '/v1/sessions', session });

export async function requestDeletionPermission(
  session: Session,
  password: string,
): Promise<string> {
  const { permission } = fieldsOf(
    await sendRequest({
      method: 'POST',
      path: '/v1/password-checks',
      body: { password, purpose: 'delete_account' },
      session,
    }),
  );
  if (!isToken(permission)) throw new ServerError('answer_not_correct');
  return permission;
}

export const requestProofLink = (session: Session) =>
  sendWithoutAnswer({ method: 'POST', path: '/v1/email-proofs/links', session });

export const requestResetLink = (email: string) =>
  sendWithoutAnswer({ method: 'POST', path: '/v1/password-resets', body: { email } });

export const checkResetLink = (token: string) =>
  sendWithoutAnswer({ method: 'POST', path: '/v1/password-resets/check', body: { token } });

export const completeReset = (token: string, password: string) =>
  sendWithoutAnswer({
    method: 'POST',
    path: '/v1/password-resets/complete',
    body: { token, password },
  });
