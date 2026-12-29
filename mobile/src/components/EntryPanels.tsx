import type { LocalDate } from '@/domain/localDate';
import { zeroMoney } from '@/domain/money';
import type { EntryForm, EntryFormAction, WalletSide } from '@/domain/records/entryForm';
import { CategoryPanel, type CategoryOption } from './CategoryPanel';
import { DatePicker } from './DatePicker';
import { SplitEditor, type SplitEditorProps } from './SplitEditor';
import { WalletPicker, type WalletOption } from './WalletPicker';

export type EntryPanel = 'category' | 'split' | 'wallet' | 'destination' | 'date';

interface EntryPanelsProps {
  panel: EntryPanel | null;
  form: EntryForm;
  today: LocalDate;
  wallets: readonly WalletOption[];
  categories: readonly CategoryOption[];
  kept?: SplitEditorProps['kept'];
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
  kept,
  onChange,
  onAddWallet,
  onSplit,
  onClose,
}: EntryPanelsProps) {
  const { type, categoryId } = form;
  const walletId = form.walletIds[type] ?? undefined;
  const destinationId = form.destinationWalletId ?? undefined;
  const save = (action: EntryFormAction) => {
    onClose();
    onChange(action);
  };
  const categoryPanel = {
    isOpen: panel === 'category',
    categories,
    selectedId: categoryId ?? undefined,
    onSelect: (id: string) => save({ change: 'category', categoryId: id }),
    onClose,
  };
  const walletPicker = (side: WalletSide) => ({
    isOpen: panel === side,
    wallets,
    onSelect: (id: string) => save({ change: side, walletId: id }),
    onAdd: () => onAddWallet(side),
    onClose,
  });

  return (
    <>
      {type === 'expense' && (
        <>
          <CategoryPanel {...categoryPanel} type="expense" onSplit={onSplit} />
          <SplitEditor
            isOpen={panel === 'split'}
            amount={form.amount}
            parts={categoryId ? [{ categoryId, amount: zeroMoney }] : form.parts}
            categories={categories}
            kept={kept}
            onSave={(parts) => save({ change: 'parts', parts })}
            onClose={onClose}
          />
        </>
      )}
      {type === 'income' && <CategoryPanel {...categoryPanel} type="income" />}
      {type === 'transfer' ? (
        <>
          <WalletPicker
            {...walletPicker('wallet')}
            use="source"
            selectedId={walletId}
            otherSideId={destinationId}
          />
          <WalletPicker
            {...walletPicker('destination')}
            use="destination"
            selectedId={destinationId}
            otherSideId={walletId}
          />
        </>
      ) : (
        <WalletPicker {...walletPicker('wallet')} use={type} selectedId={walletId} />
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
