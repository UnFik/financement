import { cleanName, isSameName, nameContains, nameProblem } from './names';

describe('names', () => {
  it('CAT-2: refuses an empty name and a name with only spaces', () => {
    expect(nameProblem('')).toBe('empty');
    expect(nameProblem('   ')).toBe('empty');
  });

  it('decision 71: accepts 50 characters and refuses 51', () => {
    const longest = 'Belanja bulanan keluarga di Pasar Minggu dan Depok';
    expect(nameProblem(longest)).toBeUndefined();
    expect(nameProblem(`  ${longest}  `)).toBeUndefined();
    expect(nameProblem('Belanja bulanan keluarga di Pasar Minggu dan Blok M')).toBe('too_long');
    expect(nameProblem('😀'.repeat(50))).toBeUndefined();
  });

  it('compares names without spaces at the edges and without capital letters', () => {
    expect(isSameName(' bca ', 'BCA')).toBe(true);
    expect(isSameName('Écoles', 'écoles')).toBe(true);
    expect(isSameName('BCA', 'BCA 2')).toBe(false);
    expect(nameProblem(' bca ', ['Tunai', 'BCA'])).toBe('taken');
    expect(cleanName(' BCA ')).toBe('BCA');
  });

  it('PRD 2.1: finds a text in a name', () => {
    expect(nameContains('Kopi susu', ' KOPI ')).toBe(true);
    expect(nameContains('Parkir', 'kopi')).toBe(false);
  });
});
