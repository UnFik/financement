import { CategoryPanel, type CategoryOption } from '@/components/CategoryPanel';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DatePicker } from '@/components/DatePicker';
import { SplitEditor } from '@/components/SplitEditor';
import { WalletPicker, type WalletOption } from '@/components/WalletPicker';
import type { LocalDate } from '@/domain/localDate';
import { zeroMoney } from '@/domain/money';
import type { CategoryType } from '@/domain/records/recordType';
import { t } from '@/i18n';
import type { EntryForm, EntryFormAction } from './entryForm';

export type EntryPanel = 'category' | 'wallet' | 'destination' | 'oneWallet' | 'split' | 'date';

export type WalletSide = 'wallet' | 'destination';

export type CategoryOptions = Readonly<Record<CategoryType, readonly CategoryOption[]>>;

interface EntryPanelsProps {
  panel: EntryPanel | null;
  form: EntryForm;
  today: LocalDate;
  wallets: readonly WalletOption[];
  categories: CategoryOptions;
  onChange: (action: EntryFormAction) => void;
  onAddWallet: (side: WalletSide) => void;
  onSplit: () => void;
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
  onSplit,
  onClose,
}: EntryPanelsProps) {
  const { type } = form;
  const sourceId = form.walletIds.transfer ?? undefined;
  const destinationId = form.destinationWalletId ?? undefined;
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
        <>
          <CategoryPanel
            {...categoryPanel}
            type="expense"
            categories={categories.expense}
            onSplit={onSplit}
          />
          <SplitEditor
            isOpen={panel === 'split'}
            amount={form.amount}
            parts={
              form.categoryId ? [{ categoryId: form.categoryId, amount: zeroMoney }] : form.parts
            }
            categories={categories.expense}
            onSave={(parts) => save({ change: 'parts', parts })}
            onClose={onClose}
          />
        </>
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
          onAdd={() => onAddWallet('wallet')}
          onClose={onClose}
        />
      )}
      {type === 'transfer' && (
        <>
          <WalletPicker
            isOpen={panel === 'wallet'}
            use="source"
            wallets={wallets}
            selectedId={sourceId}
            otherSideId={destinationId}
            onSelect={(walletId) => save({ change: 'wallet', walletId })}
            onAdd={() => onAddWallet('wallet')}
            onClose={onClose}
          />
          <WalletPicker
            isOpen={panel === 'destination'}
            use="destination"
            wallets={wallets}
            selectedId={destinationId}
            otherSideId={sourceId}
            onSelect={(walletId) => save({ change: 'destination', walletId })}
            onAdd={() => onAddWallet('destination')}
            onClose={onClose}
          />
          <ConfirmSheet
            isOpen={panel === 'oneWallet'}
            icon="wallet"
            question={t('recordEntry.oneWallet')}
            effect={t('recordEntry.oneWalletText')}
            confirmLabel={t('recordEntry.walletAdd')}
            cancelLabel={t('common.cancel')}
            onConfirm={() => onAddWallet(sourceId ? 'destination' : 'wallet')}
            onCancel={onClose}
          />
        </>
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
