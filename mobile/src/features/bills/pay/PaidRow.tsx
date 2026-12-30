import { ListRow } from '@/components/ListRow';
import type { BillRow } from '@/features/bills/billViews';

interface PaidRowProps extends BillRow {
  readonly title: string;
  readonly detail: string;
  readonly amount: string;
}

export function PaidRow({ title, detail, amount }: PaidRowProps) {
  return <ListRow title={title} detail={detail} amount={amount} icon="check" />;
}
