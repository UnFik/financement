const SHORTEST = 15;
const LONGEST = 128;

export type PasswordProblem = 'password_too_short' | 'password_too_long';

export function findPasswordProblem(password: string): PasswordProblem | null {
  const { length } = [...password.normalize('NFC')];
  if (length < SHORTEST) return 'password_too_short';
  return length > LONGEST ? 'password_too_long' : null;
}
