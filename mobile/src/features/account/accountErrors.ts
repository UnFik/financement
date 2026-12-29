import { findPasswordProblem } from '@/data/server/passwordRule';
import { ServerError, type ServerErrorCode } from '@/data/server/serverError';
import { t } from '@/i18n';

export interface FieldProblem {
  readonly error: string;
  readonly help?: string;
}

const EMAIL = /^\S+@\S+$/;

const emailCodes: readonly ServerErrorCode[] = ['email_not_correct'];
const passwordCodes: readonly ServerErrorCode[] = [
  'password_too_short',
  'password_too_long',
  'password_too_easy',
  'password_wrong',
  'sign_in_refused',
];

export const codeOf = (error: Error | null): ServerErrorCode | null =>
  error instanceof ServerError ? error.code : null;

export const waitSecondsOf = (error: Error | null): number | null =>
  error instanceof ServerError ? error.waitSeconds : null;

const problems: Partial<Record<ServerErrorCode, () => FieldProblem>> = {
  email_not_correct: () => ({
    error: t('account.emailNotCorrect'),
    help: t('account.emailNotCorrectHelp'),
  }),
  password_too_short: () => ({
    error: t('account.passwordTooShort'),
    help: t('account.passwordHelp'),
  }),
  password_too_long: () => ({
    error: t('account.passwordTooLong'),
    help: t('account.passwordTooLongHelp'),
  }),
  password_too_easy: () => ({
    error: t('account.passwordTooEasy'),
    help: t('account.passwordTooEasyHelp'),
  }),
  password_wrong: () => ({
    error: t('account.passwordWrong'),
    help: t('account.deletePasswordHelp'),
  }),
  sign_in_refused: () => ({ error: t('account.signInFailed') }),
};

function problemFrom(error: Error | null, codes: readonly ServerErrorCode[]): FieldProblem | null {
  const code = codeOf(error);
  return code && codes.includes(code) ? (problems[code]?.() ?? null) : null;
}

export const emailProblemOf = (error: Error | null) => problemFrom(error, emailCodes);
export const passwordProblemOf = (error: Error | null) => problemFrom(error, passwordCodes);

export function checkEmail(email: string): ServerError | null {
  return EMAIL.test(email.trim()) ? null : new ServerError('email_not_correct');
}

export function checkNewPassword(password: string): ServerError | null {
  const code = findPasswordProblem(password);
  return code && new ServerError(code);
}

export function pageProblemOf(error: Error | null, time: string | null): string | null {
  if (!error || emailProblemOf(error) || passwordProblemOf(error)) return null;
  switch (codeOf(error)) {
    case null:
      return t('account.errorDevice');
    case 'no_connection':
      return t('account.errorOffline');
    case 'too_many_accounts':
      return time
        ? t('account.errorTooManyAccountsUntil', { time })
        : t('account.errorTooManyAccounts');
    case 'too_many_links':
      return time ? t('account.errorTooManyLinksUntil', { time }) : t('account.errorTooManyLinks');
    case 'permission_refused':
      return t('account.deletePermissionOld');
    default:
      return t('account.errorServer');
  }
}
