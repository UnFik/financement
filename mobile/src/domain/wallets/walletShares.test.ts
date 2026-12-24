import { rupiah } from '@/domain/money';
import { walletShares } from './walletShares';

const wallets = (...amounts: number[]) =>
  amounts.map((amount, index) => ({
    id: `${index}`,
    type: 'cash' as const,
    balance: rupiah(amount),
  }));
const card = { id: 'card', type: 'credit_card' as const, balance: rupiah(-500_000) };
const sharesOf = (...amounts: number[]) => [...walletShares(wallets(...amounts)).values()];

describe('walletShares', () => {
  it.each([
    [
      [24_800_000, 2_150_000, 1_450_000],
      [87, 8, 5],
    ],
    [
      [100_000, 100_000, 100_000],
      [34, 33, 33],
    ],
    [[50_000], [100]],
    [
      [1_000_000, 1, 0],
      [100, 0, 0],
    ],
    [
      [45_000_000_000_000, 45_000_000_000_000],
      [50, 50],
    ],
  ])('UANG-7: %j gives %j', (amounts, shares) => {
    expect(sharesOf(...amounts)).toEqual(shares);
  });

  it('gives no share for a credit card', () => {
    const shares = walletShares([card, ...wallets(100_000)]);
    expect([...shares]).toEqual([['0', 100]]);
  });

  it('gives no shares for a total of Rp 0 or an ordinary wallet below zero', () => {
    expect(sharesOf()).toEqual([]);
    expect(sharesOf(0, 0)).toEqual([]);
    expect(sharesOf(100_000, -15_500)).toEqual([]);
  });
});
