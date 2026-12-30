import { ListRow } from '@/components/ListRow';
import type { BillRow } from '@/features/bills/billViews';

export function SkippedRow({ due }: BillRow) {
  return <ListRow title={due.name} />;
}
