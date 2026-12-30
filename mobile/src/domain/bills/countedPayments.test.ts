import type { BillPayment } from './billDues';
import { countedPayments } from './countedPayments';

const payment = (
  id: string,
  amount: number,
  known: readonly string[] = [],
  rest: Partial<BillPayment> & { readonly created_at?: number } = {},
): BillPayment => ({
  id,
  values: {
    bill_id: 'cicilan',
    due_key: '2026-12',
    record_id: `record-${id}`,
    total: null,
    known,
    created_at: rest.created_at ?? 1,
  },
  amount,
  paidOn: '2026-12-21',
  isInTrash: false,
  firstPlace: null,
  ...rest,
});

const counted = (amountOfDue: number, ...payments: BillPayment[]) =>
  countedPayments(payments, () => amountOfDue).map(({ id }) => id);

describe('payments that count', () => {
  it('D-10: the same bill paid on two phones counts one time, in the order of the server', () => {
    const phoneA = payment('a', 48_500_000, [], { created_at: 1, firstPlace: 8 });
    const phoneB = payment('b', 48_500_000, [], { created_at: 2, firstPlace: 7 });

    expect(counted(48_500_000, phoneA, phoneB)).toEqual(['b']);
  });

  it('D-10: two parts that fit count the two', () => {
    expect(counted(62_000_000, payment('a', 30_000_000), payment('b', 32_000_000))).toEqual([
      'a',
      'b',
    ]);
  });

  it('D-10: a smaller bill after two parts keeps the two parts', () => {
    const first = payment('a', 30_000_000);
    const second = payment('b', 32_000_000, ['a'], { created_at: 2 });

    expect(counted(50_000_000, first, second)).toEqual(['a', 'b']);
  });

  it('a later payment must know each payment that counted before it', () => {
    const first = payment('a', 30_000_000);
    const second = payment('b', 10_000_000, ['a'], { created_at: 2 });
    const third = payment('c', 30_000_000, ['a'], { created_at: 3 });

    expect(counted(62_000_000, first, second, third)).toEqual(['a', 'b']);
  });

  it('a payment in the trash does not count and does not block', () => {
    const removed = payment('a', 48_500_000, [], { isInTrash: true });
    const next = payment('b', 48_500_000, [], { created_at: 2 });

    expect(counted(48_500_000, removed, next)).toEqual(['b']);
  });

  it('a sent payment comes first, then the older one, then the smaller id', () => {
    const local = payment('a', 100, [], { created_at: 1 });
    const sent = payment('z', 100, [], { created_at: 9, firstPlace: 3 });
    const older = payment('c', 100, [], { created_at: 2 });
    const sameTime = payment('b', 100, [], { created_at: 2 });

    expect(counted(100, local, sent)).toEqual(['z']);
    expect(counted(100, older, local)).toEqual(['a']);
    expect(counted(100, older, sameTime)).toEqual(['b']);
  });

  it('takes the amount of the due date from the first payment', () => {
    const first = payment('a', 40_000_000);
    const second = payment('b', 1, [], { created_at: 2 });

    expect(countedPayments([second, first], ({ amount }) => amount)).toEqual([first]);
  });

  it('has no payment to count for an empty list', () => {
    expect(counted(48_500_000)).toEqual([]);
  });
});
