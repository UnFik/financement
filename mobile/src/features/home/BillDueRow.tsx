import { useRouter } from 'expo-router';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { ListRow } from '@/components/ListRow';
import { formatMoney } from '@/domain/money';
import { useCategories } from '@/hooks/queries/useCategories';
import type { HomeDue } from './homeBills';

interface BillDueRowProps {
  item: HomeDue;
  detail: string;
  isLate?: boolean;
}

export function BillDueRow({ item: { billId, due }, detail, isLate = false }: BillDueRowProps) {
  const router = useRouter();
  const { data, error } = useCategories();
  if (error) throw error;
  const name = [...(data?.expense ?? []), ...(data?.archived ?? [])].find(
    ({ id }) => id === due.categoryId,
  )?.icon;
  const icon = name && isCategoryIconName(name) ? name : 'category';
  return (
    <ListRow
      icon={icon}
      tone={categoryIconTones[icon]}
      title={due.name}
      detail={detail}
      detailColor={isLate ? 'late' : 'muted'}
      amount={due.left ? formatMoney(due.left) : undefined}
      onPress={() =>
        router.navigate({ pathname: '/bills/[id]', params: { id: billId, key: due.key } })
      }
    />
  );
}
