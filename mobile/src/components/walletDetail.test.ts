import { typeUnlessInName } from './walletDetail';

describe('the type of a wallet next to its name', () => {
  it('decision 92: shows a name that is the same as the type one time', () => {
    expect(typeUnlessInName({ name: 'Tunai', type: 'cash' })).toBeUndefined();
    expect(typeUnlessInName({ name: 'dompet digital', type: 'digital' })).toBeUndefined();
  });

  it('shows the type with each other name', () => {
    expect(typeUnlessInName({ name: 'Tunai', type: 'bank' })).toBe('Rekening bank');
  });
});
