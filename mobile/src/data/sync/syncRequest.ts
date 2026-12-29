import type { Session } from '@/data/server/sendRequest';
import { sessionEndReasons, type SessionEndReason } from '@/data/server/serverError';

export interface SyncRequest {
  readonly method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  readonly path: `/v1/${string}`;
  readonly body?: object;
  readonly permission?: string;
  readonly address?: string;
}

export interface SyncSession extends Session {
  readonly timeLimit?: number;
}

export const SERVER_ADDRESS = process.env.EXPO_PUBLIC_SERVER_ADDRESS ?? 'http://127.0.0.1:8787';
const TIME_LIMIT = 60_000;
const CODE = /^[a-z_]{1,40}$/;
const uncertainCodes = ['no_connection', 'no_answer', 'answer_not_correct', 'server_error'];

export class SyncError extends Error {
  readonly code: string;
  readonly waitSeconds: number | null;

  constructor(code: string, waitSeconds: number | null = null) {
    super(code);
    this.name = 'SyncError';
    this.code = code;
    this.waitSeconds = waitSeconds;
  }

  get isUncertain() {
    return uncertainCodes.includes(this.code);
  }

  get sessionEnd(): SessionEndReason | null {
    if (this.code === 'session_required') return 'session_ended';
    return sessionEndReasons.find((reason) => reason === this.code) ?? null;
  }
}

export const hasCode = (error: unknown, ...codes: readonly string[]): error is SyncError =>
  error instanceof SyncError && codes.includes(error.code);

export async function sendSyncRequest(
  session: SyncSession,
  request: SyncRequest,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), session.timeLimit ?? TIME_LIMIT);
  try {
    return await exchange(session, request, controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

async function exchange(
  { accountId, token }: Session,
  { method, path, body, permission, address = SERVER_ADDRESS }: SyncRequest,
  signal: AbortSignal,
): Promise<unknown> {
  const response = await withCode('no_connection', () =>
    fetch(`${address}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'Account-Id': accountId,
        ...(body && { 'Content-Type': 'application/json' }),
        ...(permission && { 'Password-Permission': permission }),
      },
      body: body && JSON.stringify(body),
      cache: 'no-store',
      credentials: 'omit',
      signal,
    }),
  );
  const text = await withCode('no_answer', () => response.text());
  if (!response.ok) throw refusalOf(response.status, readJson(text));
  if (text === '') return null;
  const answer = readJson(text);
  if (answer === undefined) throw new SyncError('answer_not_correct');
  return answer;
}

function refusalOf(status: number, body: unknown) {
  const { code, retry_after_seconds: seconds }: Record<string, unknown> = { ...(body as object) };
  if (typeof code === 'string' && CODE.test(code)) {
    return new SyncError(code, typeof seconds === 'number' && seconds > 0 ? seconds : null);
  }
  return new SyncError(status >= 500 ? 'server_error' : 'answer_not_correct');
}

function readJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function withCode<Result>(code: string, task: () => Promise<Result>): Promise<Result> {
  try {
    return await task();
  } catch {
    throw new SyncError(code);
  }
}
