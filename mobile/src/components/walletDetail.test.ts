import { rupiah } from '@/domain/money';
import { typeUnlessInName, walletDetail } from './walletDetail';

const balance = rupiah(50_000);

describe('the type of a wallet next to its name', () => {
  it('decision 92: shows a name that is the same as the type one time', () => {
    expect(typeUnlessInName({ name: 'Tunai', type: 'cash' })).toBeUndefined();
    expect(typeUnlessInName({ name: 'dompet digital', type: 'digital' })).toBeUndefined();
    expect(walletDetail({ name: 'Tunai', type: 'cash', balance })).toBe('Rp\u00a050.000');
  });

  it('shows the type with each other name', () => {
    expect(typeUnlessInName({ name: 'Tunai', type: 'bank' })).toBe('Rekening bank');
    expect(walletDetail({ name: 'Uang harian', type: 'cash', balance })).toBe(
      'Tunai · Rp\u00a050.000',
    );
  });
});
