import { t } from './translate';

describe('t', () => {
  it('gives the Indonesian text', () => {
    expect(t('common.save')).toBe('Simpan');
  });

  it('puts the variables into the text', () => {
    expect(t('dates.monthYear', { month: 'Desember', year: 2026 })).toBe('Desember 2026');
  });

  it('keeps the special characters of a value', () => {
    expect(t('dates.range', { start: '$1', end: '100%' })).toBe('$1 – 100%');
  });

  it('fails the type check for an unknown key, a missing variable and an unknown variable', () => {
    // @ts-expect-error
    expect(t('common.unknown')).toContain('missing');
    // @ts-expect-error
    expect(t('dates.monthYear')).toContain('missing');
    // @ts-expect-error
    expect(t('dates.monthYear', { month: 'Desember' })).toContain('missing');
    // @ts-expect-error
    expect(t('common.save', { name: 'Kas' })).toBe('Simpan');
  });
});
