import { rupiah } from '@/domain/money';
import { countedRefundIds, type CountedRefund } from './countRefunds';

const parts = [{ categoryId: 'fun', amount: rupiah(100_000) }];
const refund = (
  id: string,
  whole: number,
  firstPlace: number | null,
  createdAt = 0,
  categoryId: string | null = 'fun',
): CountedRefund => ({ id, categoryId, amount: rupiah(whole), firstPlace, createdAt });
const counted = (...refunds: CountedRefund[]) => [...countedRefundIds(parts, refunds)];

describe('the refunds that count', () => {
  it('takes the refunds in the order of the server', () => {
    expect(counted(refund('second', 60_000, 2), refund('first', 70_000, 1))).toEqual(['first']);
    expect(counted(refund('second', 60_000, 1), refund('first', 70_000, 2))).toEqual(['second']);
  });

  it('takes a refund that is not sent last, in the order of its time', () => {
    expect(counted(refund('unsent', 70_000, null, 1), refund('sent', 60_000, 9, 5))).toEqual([
      'sent',
    ]);
    expect(counted(refund('late', 60_000, null, 2), refund('early', 70_000, null, 1))).toEqual([
      'early',
    ]);
  });

  it('counts all refunds that fit', () => {
    expect(counted(refund('first', 60_000, 1), refund('second', 40_000, 2))).toEqual([
      'first',
      'second',
    ]);
  });

  it('skips a refund that does not fit and takes the next one', () => {
    expect(counted(refund('a', 80_000, 1), refund('b', 30_000, 2), refund('c', 20_000, 3))).toEqual(
      ['a', 'c'],
    );
  });

  it('does not count a refund without its part', () => {
    expect(
      counted(refund('gone', 1_000, 1, 0, 'home'), refund('whole', 1_000, 2, 0, null)),
    ).toEqual([]);
  });
});
