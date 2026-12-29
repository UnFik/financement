import { ServerError, toServerError } from './serverError';

export interface Session {
  readonly accountId: string;
  readonly token: string;
}

export interface ServerRequest {
  method: 'GET' | 'POST' | 'DELETE';
  path: `/v1/${string}`;
  body?: Readonly<Record<string, string>>;
  session?: Session;
  permission?: string;
}

const SERVER_ADDRESS = process.env.EXPO_PUBLIC_SERVER_ADDRESS ?? 'http://127.0.0.1:8787';
const EMPTY_ANSWERS: readonly number[] = [202, 204];
export const TIME_LIMIT = 15_000;

export async function sendRequest(request: ServerRequest): Promise<unknown> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new ServerError('no_answer'));
      controller.abort();
    }, TIME_LIMIT);
  });
  try {
    return await Promise.race([exchange(request, controller.signal), limit]);
  } finally {
    clearTimeout(timer);
  }
}

async function exchange(request: ServerRequest, signal: AbortSignal): Promise<unknown> {
  const response = await fixedOnError('no_connection', () =>
    fetch(`${SERVER_ADDRESS}${request.path}`, {
      method: request.method,
      headers: headersOf(request),
      body: request.body && JSON.stringify(request.body),
      cache: 'no-store',
      credentials: 'omit',
      signal,
    }),
  );
  const text = await fixedOnError('no_answer', () => response.text());
  if (!response.ok) throw toServerError(response.status, readJson(text));
  if (text === '' && EMPTY_ANSWERS.includes(response.status)) return null;
  const answer = readJson(text);
  if (answer === undefined) throw new ServerError('answer_not_correct');
  return answer;
}

function headersOf({ body, session, permission }: ServerRequest): Record<string, string> {
  return {
    Accept: 'application/json',
    ...(body && { 'Content-Type': 'application/json' }),
    ...(session && {
      Authorization: `Bearer ${session.token}`,
      'Account-Id': session.accountId,
    }),
    ...(permission && { 'Password-Permission': permission }),
  };
}

function readJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function fixedOnError<Result>(
  code: 'no_connection' | 'no_answer',
  task: () => Promise<Result>,
): Promise<Result> {
  try {
    return await task();
  } catch {
    throw new ServerError(code);
  }
}
