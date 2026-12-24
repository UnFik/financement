import { DomainError } from './errors';

const CURRENCIES = {
  IDR: { decimals: 2, symbol: 'Rp' },
  JPY: { decimals: 0, symbol: 'JPY' },
  KWD: { decimals: 3, symbol: 'KWD' },
} as const;
const NO_BREAK_SPACE = '\u00a0';
const MINUS = '\u2212';

export type CurrencyCode = keyof typeof CURRENCIES;

export interface Money {
  readonly amount: number;
  readonly currency: CurrencyCode;
}

export type MoneySign = 'negative' | 'always' | 'never';
export type KeypadKey =
  '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '000' | 'delete';

export function decimalsOf(currency: CurrencyCode): number {
  return CURRENCIES[currency].decimals;
}

const unitsPerWhole = (currency: CurrencyCode) => 10 ** decimalsOf(currency);

export function money(amount: number, currency: CurrencyCode = 'IDR'): Money {
  if (!Number.isSafeInteger(amount)) throw new DomainError('amount_out_of_range');
  return { amount: amount === 0 ? 0 : amount, currency };
}

export function rupiah(whole: number): Money {
  return money(whole * unitsPerWhole('IDR'));
}

export const zeroMoney = rupiah(0);
export const largestEntry = rupiah(999_999_999_999);

function sameCurrency(first: Money, second: Money) {
  if (first.currency !== second.currency) throw new DomainError('currency_mismatch');
}

export function addMoney(first: Money, second: Money): Money {
  sameCurrency(first, second);
  return money(first.amount + second.amount, first.currency);
}

export function subtractMoney(first: Money, second: Money): Money {
  sameCurrency(first, second);
  return money(first.amount - second.amount, first.currency);
}

export function negateMoney(value: Money): Money {
  return money(-value.amount, value.currency);
}

export function sumMoney(values: readonly Money[], currency: CurrencyCode = 'IDR'): Money {
  return values.reduce(addMoney, money(0, currency));
}

export function compareMoney(first: Money, second: Money): number {
  sameCurrency(first, second);
  return Math.sign(first.amount - second.amount);
}

export function multiplyByFraction(value: Money, numerator: number, denominator: number): Money {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || denominator === 0) {
    throw new DomainError('amount_invalid');
  }
  const top = BigInt(value.amount) * BigInt(numerator);
  const bottom = BigInt(denominator);
  const negative = top < 0n !== bottom < 0n;
  const absoluteTop = top < 0n ? -top : top;
  const absoluteBottom = bottom < 0n ? -bottom : bottom;
  const rounded = (absoluteTop * 2n + absoluteBottom) / (absoluteBottom * 2n);
  return money(Number(negative ? -rounded : rounded), value.currency);
}

export function divideIntoParts(value: Money, count: number): Money[] {
  if (!Number.isSafeInteger(count) || count < 1) throw new DomainError('amount_invalid');
  const part = Math.trunc(value.amount / count);
  const last = value.amount - part * (count - 1);
  return Array.from({ length: count }, (_, index) =>
    money(index === count - 1 ? last : part, value.currency),
  );
}

export function isValidEntry(value: Money): boolean {
  return value.amount > 0 && compareMoney(value, largestEntry) <= 0;
}

export function pressKey(value: Money, key: KeypadKey): Money {
  const units = unitsPerWhole(value.currency);
  const whole = Math.floor(value.amount / units);
  if (key === 'delete') {
    const hasFraction = value.amount % units !== 0;
    return money((hasFraction ? whole : Math.floor(whole / 10)) * units, value.currency);
  }
  const next = Number(`${whole}${key}`) * units;
  return next > largestEntry.amount ? value : money(next, value.currency);
}

export function formatMoney(value: Money, sign: MoneySign = 'negative'): string {
  const { decimals, symbol } = CURRENCIES[value.currency];
  const digits = String(Math.abs(value.amount)).padStart(decimals + 1, '0');
  const wholeLength = digits.length - decimals;
  const whole = digits.slice(0, wholeLength).replace(/\B(?=(\d{3})+$)/g, '.');
  const fraction = digits.slice(wholeLength);
  const number = Number(fraction) === 0 ? whole : `${whole},${fraction}`;
  return `${signOf(value, sign)}${symbol}${NO_BREAK_SPACE}${number}`;
}

function signOf(value: Money, sign: MoneySign) {
  if (sign === 'never' || value.amount === 0) return '';
  if (value.amount < 0) return MINUS;
  return sign === 'always' ? '+' : '';
}
