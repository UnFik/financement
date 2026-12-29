import { compareMoney, subtractMoney } from '@/domain/money';
import type { EntryPart } from '@/domain/records/entryAmount';

export interface CountedRefund {
  readonly id: string;
  readonly categoryId: string | null;
  readonly amount: EntryPart['amount'];
  readonly firstPlace: number | null;
  readonly createdAt: number;
}

const byOrderOfServer = (first: CountedRefund, second: CountedRefund) => {
  const firstPlace = first.firstPlace ?? Number.POSITIVE_INFINITY;
  const secondPlace = second.firstPlace ?? Number.POSITIVE_INFINITY;
  if (firstPlace !== secondPlace) return firstPlace < secondPlace ? -1 : 1;
  if (first.createdAt !== second.createdAt) return first.createdAt - second.createdAt;
  return first.id < second.id ? -1 : 1;
};

export function countedRefundIds(
  parts: readonly EntryPart[],
  refunds: readonly CountedRefund[],
): ReadonlySet<string> {
  const left = new Map(parts.map(({ categoryId, amount }) => [categoryId, amount]));
  const counted = new Set<string>();
  for (const { id, categoryId, amount } of [...refunds].sort(byOrderOfServer)) {
    if (categoryId === null) continue;
    const rest = left.get(categoryId);
    if (!rest || compareMoney(amount, rest) > 0) continue;
    left.set(categoryId, subtractMoney(rest, amount));
    counted.add(id);
  }
  return counted;
}
