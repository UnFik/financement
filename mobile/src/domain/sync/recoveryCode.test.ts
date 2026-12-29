import {
  chooseGroups,
  CODE_GROUPS,
  decodeSymbols,
  encodeSymbols,
  groupsMatch,
} from './recoveryCode';

const CODE = 'Q21R 5D0Z 8D8Z W30A TS4R 7TGD PJJD';

describe('the symbols of the recovery code', () => {
  it('SINK-15: reads 28 characters with and without spaces and in small letters', () => {
    const bytes = decodeSymbols(CODE);
    expect(bytes).toHaveLength(18);
    expect(encodeSymbols(bytes!)).toBe(CODE);
    const forms = [
      CODE.replaceAll(' ', ''),
      CODE.toLowerCase(),
      ` ${CODE.replaceAll(' ', '  ')}\n`,
    ];
    for (const form of forms) expect(decodeSymbols(form)).toEqual(bytes);
  });

  it.each(['I', 'L', 'O', 'U', '-', '*', 'é'])('SINK-15: refuses the character %s', (symbol) => {
    expect(decodeSymbols(CODE.replace('Q', symbol))).toBeNull();
  });

  it('SINK-15: refuses 27 and 29 characters and an empty text', () => {
    expect(decodeSymbols(CODE.slice(0, -1))).toBeNull();
    expect(decodeSymbols(`${CODE}0`)).toBeNull();
    expect(decodeSymbols('')).toBeNull();
  });
});

describe('the question for a part of the code', () => {
  it('SINK-15: asks for two different groups and can ask for each pair', () => {
    const pairs = Array.from({ length: 21 }, (_, i) => chooseGroups(i));
    expect(new Set(pairs.map(String)).size).toBe(21);
    for (const [a, b] of pairs) {
      expect(a).toBeLessThan(b);
      expect(b).toBeLessThan(CODE_GROUPS);
    }
    expect(chooseGroups(21)).toEqual(chooseGroups(0));
  });

  it('SINK-15: accepts the two groups in this order only', () => {
    expect(groupsMatch(CODE, [0, 6], ['q21r', ' PJJD '])).toBe(true);
    expect(groupsMatch(CODE, [0, 6], ['PJJD', 'Q21R'])).toBe(false);
    expect(groupsMatch(CODE, [0, 6], ['Q21R', 'PJJ0'])).toBe(false);
    expect(groupsMatch(CODE, [0, 6], ['Q21R', ''])).toBe(false);
    expect(groupsMatch(CODE, [0, 6], ['Q21R'])).toBe(false);
  });
});
