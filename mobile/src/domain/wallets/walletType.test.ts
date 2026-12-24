import { rupiah } from '@/domain/money';
import { fromShownBalance, toShownBalance } from './walletType';

describe('walletType', () => {
  it('CAT-10: shows the balance of a credit card as an owed amount', () => {
    expect(toShownBalance('credit_card', rupiah(-500_000))).toEqual(rupiah(500_000));
    expect(fromShownBalance('credit_card', rupiah(500_000))).toEqual(rupiah(-500_000));
  });

  it('keeps the balance of an ordinary wallet', () => {
    expect(toShownBalance('cash', rupiah(-15_500))).toEqual(rupiah(-15_500));
    expect(fromShownBalance('bank', rupiah(100_000))).toEqual(rupiah(100_000));
  });
});
