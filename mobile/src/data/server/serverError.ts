export const sessionEndReasons = [
  'session_ended',
  'password_changed',
  'signed_out_everywhere',
  'phone_removed',
  'account_deleted',
] as const;

export type SessionEndReason = (typeof sessionEndReasons)[number];

const serverCodes = [
  ...sessionEndReasons,
  'session_required',
  'email_not_correct',
  'password_too_short',
  'password_too_long',
  'password_too_easy',
  'email_has_account',
  'too_many_accounts',
  'sign_in_refused',
  'too_many_passwords',
  'password_wrong',
  'permission_refused',
  'link_not_valid',
  'email_proved',
  'too_many_links',
  'server_busy',
  'server_error',
] as const;

type ServerCode = (typeof serverCodes)[number];

export type ServerErrorCode =
  ServerCode | 'no_connection' | 'no_answer' | 'answer_not_correct' | 'request_refused';

const uncertainCodes: readonly ServerErrorCode[] = [
  'no_connection',
  'no_answer',
  'answer_not_correct',
  'server_error',
];

export class ServerError extends Error {
  readonly code: ServerErrorCode;
  readonly waitSeconds: number | null;

  constructor(code: ServerErrorCode, waitSeconds: number | null = null) {
    super(code);
    this.name = 'ServerError';
    this.code = code;
    this.waitSeconds = waitSeconds;
  }

  get isUncertain(): boolean {
    return uncertainCodes.includes(this.code);
  }
}

const isServerCode = (code: unknown): code is ServerCode =>
  serverCodes.some((known) => known === code);

const isPositive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

export function toServerError(status: number, body: unknown): ServerError {
  const { code, retry_after_seconds: seconds }: Record<string, unknown> =
    typeof body === 'object' && body !== null ? { ...body } : {};
  if (isServerCode(code)) return new ServerError(code, isPositive(seconds) ? seconds : null);
  if (status >= 500) return new ServerError('server_error');
  return new ServerError(typeof code === 'string' ? 'request_refused' : 'answer_not_correct');
}

export function sessionEndOf(error: unknown): SessionEndReason | null {
  if (!(error instanceof ServerError)) return null;
  if (error.code === 'session_required') return 'session_ended';
  return sessionEndReasons.find((reason) => reason === error.code) ?? null;
}
