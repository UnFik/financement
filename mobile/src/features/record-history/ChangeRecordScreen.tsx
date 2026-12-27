import { Redirect, useLocalSearchParams } from 'expo-router';
import type { Category } from '@/data/types';
import { useCategories } from '@/hooks/queries/useCategories';
import { useRecord } from '@/hooks/queries/useRecords';
import { useArchivedWallets, useWallets } from '@/hooks/queries/useWallets';
import { builtInCategoryNames } from '@/i18n';
import { formOf, type ChangeableRecord } from './changeForm';
import { ChangePage } from './ChangePage';
import { ChangeRecord } from './ChangeRecord';
import { nameOf } from './recordDetail';
import { RecordMissing } from './RecordMissing';

export function ChangeRecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: record, error, isFetchedAfterMount } = useRecord(id);
  if (error) throw error;
  if (!isFetchedAfterMount || record === undefined) return null;
  if (record === null) {
    return (
      <ChangePage>
        <RecordMissing />
      </ChangePage>
    );
  }
  switch (record.kind) {
    case 'fee':
    case 'adjustment':
      return <Redirect href={{ pathname: '/records/[id]', params: { id } }} />;
    default:
      return <ChangeableForm key={id} record={record} />;
  }
}

function ChangeableForm({ record }: { record: ChangeableRecord }) {
  const wallets = useWallets();
  const archivedWallets = useArchivedWallets();
  const categories = useCategories();
  for (const { error } of [wallets, archivedWallets, categories]) {
    if (error) throw error;
  }
  if (!wallets.data || !archivedWallets.data || !categories.data) return null;

  const start = formOf(record);
  const walletIds = [start.walletIds[start.type], start.destinationWalletId];
  const categoryIds = [start.categoryId, ...start.parts.map(({ categoryId }) => categoryId)];
  const { expense, archived } = categories.data;
  const feeCategory = [...expense, ...archived].find(({ builtInKey }) => builtInKey === 'fee');
  return (
    <ChangeRecord
      id={record.id}
      start={start}
      wallets={[
        ...wallets.data,
        ...archivedWallets.data.filter(({ id }) => walletIds.includes(id)),
      ]}
      categories={[
        ...(start.type === 'transfer' ? [] : categories.data[start.type]),
        ...categories.data.archived.filter(({ id }) => categoryIds.includes(id)),
      ].map(optionOf)}
      feeCategory={feeCategory ? nameOf(feeCategory) : builtInCategoryNames.fee}
    />
  );
}

const optionOf = (category: Category) => ({
  id: category.id,
  icon: category.icon,
  name: nameOf(category),
});
