import { DomainError } from './errors';
import {
  addMoney,
  compareMoney,
  decimalsOf,
  divideIntoParts,
  formatMoney,
  isValidEntry,
  largestEntry,
  money,
  multiplyByFraction,
  negateMoney,
  pressKey,
  rupiah,
  subtractMoney,
  sumMoney,
  zeroMoney,
  type KeypadKey,
  type Money,
} from './money';

const press = (...keys: KeypadKey[]) => keys.reduce(pressKey, zeroMoney);
const plain = (value: Money, sign?: 'always' | 'never') =>
  formatMoney(value, sign).replace('\u00a0', ' ');

describe('money', () => {
  it('UANG-1: keeps the exact amount', () => {
    expect(subtractMoney(rupiah(100_000), rupiah(25_500))).toEqual(rupiah(74_500));
    expect(addMoney(money(10), money(20))).toEqual(money(30));
  });

  it.each([0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('UANG-1: refuses %s', (amount) => {
    expect(() => money(amount)).toThrow(new DomainError('amount_out_of_range'));
  });

  it('UANG-1: refuses a sum that is too large to be exact', () => {
    expect(() => addMoney(money(Number.MAX_SAFE_INTEGER), money(1))).toThrow('amount_out_of_range');
  });

  it('UANG-2: refuses two different currencies', () => {
    const other = money(1, 'JPY');
    expect(() => addMoney(rupiah(1), other)).toThrow('currency_mismatch');
    expect(() => compareMoney(rupiah(1), other)).toThrow('currency_mismatch');
  });

  it('UANG-3: stores rupiah with two decimals', () => {
    expect(rupiah(25_500)).toEqual({ amount: 2_550_000, currency: 'IDR' });
  });

  it('UANG-3: knows the decimals of each currency', () => {
    expect([decimalsOf('IDR'), decimalsOf('JPY'), decimalsOf('KWD')]).toEqual([2, 0, 3]);
    expect(plain(money(1_500, 'JPY'))).toBe('JPY 1.500');
    expect(plain(money(1_500, 'KWD'))).toBe('KWD 1,500');
  });

  it('makes no negative zero', () => {
    expect(Object.is(negateMoney(zeroMoney).amount, 0)).toBe(true);
  });

  it('adds a list and compares amounts', () => {
    expect(sumMoney([rupiah(70_000), rupiah(30_000)])).toEqual(rupiah(100_000));
    expect(sumMoney([])).toEqual(zeroMoney);
    expect(compareMoney(rupiah(1), rupiah(2))).toBe(-1);
  });
});

describe('rounding and parts', () => {
  it.each([
    [money(5), 1, 2, 3],
    [money(-5), 1, 2, -3],
    [money(5), -1, 2, -3],
    [money(1_001), 1, 2, 501],
    [money(-1_001), 1, 2, -501],
    [money(4), 1, 3, 1],
    [money(9_007_199_254_740_991), 999, 1_000, 8_998_192_055_486_250],
  ])('UANG-5: rounds %j x %d / %d away from zero to %d', (value, top, bottom, result) => {
    expect(multiplyByFraction(value, top, bottom).amount).toBe(result);
  });

  it('refuses a division by zero', () => {
    expect(() => multiplyByFraction(rupiah(1), 1, 0)).toThrow('amount_invalid');
    expect(() => divideIntoParts(rupiah(1), 0)).toThrow('amount_invalid');
  });

  it('UANG-6: gives the remainder to the last part', () => {
    const parts = divideIntoParts(rupiah(1_000_000), 3);
    expect(parts.map((part) => plain(part))).toEqual([
      'Rp 333.333,33',
      'Rp 333.333,33',
      'Rp 333.333,34',
    ]);
    expect(sumMoney(parts)).toEqual(rupiah(1_000_000));
  });
});

describe('formatMoney', () => {
  it.each([
    [zeroMoney, 'Rp 0'],
    [rupiah(999), 'Rp 999'],
    [rupiah(18_000), 'Rp 18.000'],
    [largestEntry, 'Rp 999.999.999.999'],
    [money(5), 'Rp 0,05'],
    [money(2_550_050), 'Rp 25.500,50'],
    [rupiah(-15_500), '\u2212Rp 15.500'],
  ])('UANG-4: shows %j as %s', (value, text) => {
    expect(plain(value)).toBe(text);
  });

  it('keeps the symbol and the number on one line', () => {
    expect(formatMoney(rupiah(1))).toBe('Rp\u00a01');
  });

  it('AKSES-1: shows the sign that the screen asks for', () => {
    expect(plain(rupiah(5_000), 'always')).toBe('+Rp 5.000');
    expect(plain(rupiah(-5_000), 'always')).toBe('\u2212Rp 5.000');
    expect(plain(rupiah(-5_000), 'never')).toBe('Rp 5.000');
    expect(plain(zeroMoney, 'always')).toBe('Rp 0');
  });
});

describe('keypad', () => {
  it('CAT-2: makes an amount from the keys', () => {
    expect(press('1', '8', '000')).toEqual(rupiah(18_000));
    expect(press('1', '8', '000', 'delete')).toEqual(rupiah(1_800));
    expect(press('0', '000')).toEqual(zeroMoney);
    expect(press('delete')).toEqual(zeroMoney);
  });

  it('ignores a key that makes the amount larger than the limit', () => {
    expect(pressKey(largestEntry, '9')).toBe(largestEntry);
    expect(pressKey(rupiah(1_000_000_000), '000')).toEqual(rupiah(1_000_000_000));
  });

  it('deletes the sen first', () => {
    expect(pressKey(money(2_550_050), 'delete')).toEqual(rupiah(25_500));
  });

  it('CAT-2: accepts only an amount above zero and below the limit', () => {
    expect(isValidEntry(zeroMoney)).toBe(false);
    expect(isValidEntry(rupiah(-1))).toBe(false);
    expect(isValidEntry(rupiah(1))).toBe(true);
    expect(isValidEntry(largestEntry)).toBe(true);
    expect(isValidEntry(money(largestEntry.amount + 1))).toBe(false);
  });
});
