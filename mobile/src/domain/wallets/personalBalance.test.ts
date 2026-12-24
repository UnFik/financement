import { rupiah } from '@/domain/money';
import { personalBalance } from './personalBalance';

describe('personalBalance', () => {
  const wallets = [
    { type: 'bank', balance: rupiah(24_800_000) },
    { type: 'digital', balance: rupiah(2_150_000) },
    { type: 'cash', balance: rupiah(1_450_000) },
  ] as const;

  it('UMUM-1: adds the cash, bank and digital wallets', () => {
    expect(personalBalance(wallets)).toEqual(rupiah(28_400_000));
    expect(personalBalance([])).toEqual(rupiah(0));
  });

  it('KAY-1: does not include a credit card', () => {
    const card = { type: 'credit_card', balance: rupiah(-500_000) } as const;
    expect(personalBalance([...wallets, card])).toEqual(rupiah(28_400_000));
  });
});
