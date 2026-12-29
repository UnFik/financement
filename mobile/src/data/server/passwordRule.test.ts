import { findPasswordProblem } from './passwordRule';

describe('findPasswordProblem', () => {
  it.each([
    ['a'.repeat(14), 'password_too_short'],
    ['a'.repeat(15), null],
    ['a'.repeat(128), null],
    ['a'.repeat(129), 'password_too_long'],
    ['😀'.repeat(14), 'password_too_short'],
    ['😀'.repeat(15), null],
    ['e\u0301'.repeat(14), 'password_too_short'],
  ])('AMAN-5: %s gives %s', (password, problem) => {
    expect(findPasswordProblem(password)).toBe(problem);
  });
});
