import { CategoryPanel, type CategoryOption } from '@/components/CategoryPanel';
import { DatePicker } from '@/components/DatePicker';
import { WalletPicker, type WalletOption } from '@/components/WalletPicker';
import type { LocalDate } from '@/domain/localDate';
import type { CategoryType } from '@/domain/records/recordType';
import type { EntryForm, EntryFormAction } from './entryForm';

export type EntryPanel = 'category' | 'wallet' | 'date';

export type CategoryOptions = Readonly<Record<CategoryType, readonly CategoryOption[]>>;

interface EntryPanelsProps {
  panel: EntryPanel | null;
  form: EntryForm;
  today: LocalDate;
  wallets: readonly WalletOption[];
  categories: CategoryOptions;
  onChange: (action: EntryFormAction) => void;
  onAddWallet: () => void;
  onClose: () => void;
}

export function EntryPanels({
  panel,
  form,
  today,
  wallets,
  categories,
  onChange,
  onAddWallet,
  onClose,
}: EntryPanelsProps) {
  const { type } = form;
  const save = (action: EntryFormAction) => {
    onClose();
    onChange(action);
  };
  const categoryPanel = {
    isOpen: panel === 'category',
    selectedId: form.categoryId ?? undefined,
    onSelect: (categoryId: string) => save({ change: 'category', categoryId }),
    onClose,
  };

  return (
    <>
      {type === 'expense' && (
        <CategoryPanel
          {...categoryPanel}
          type="expense"
          categories={categories.expense}
          onSplit={onClose}
        />
      )}
      {type === 'income' && (
        <CategoryPanel {...categoryPanel} type="income" categories={categories.income} />
      )}
      {type !== 'transfer' && (
        <WalletPicker
          isOpen={panel === 'wallet'}
          use={type}
          wallets={wallets}
          selectedId={form.walletIds[type] ?? undefined}
          onSelect={(walletId) => save({ change: 'wallet', walletId })}
          onAdd={onAddWallet}
          onClose={onClose}
        />
      )}
      <DatePicker
        isOpen={panel === 'date'}
        value={form.date}
        today={today}
        onSelect={(date) => save({ change: 'date', date })}
        onClose={onClose}
      />
    </>
  );
}
