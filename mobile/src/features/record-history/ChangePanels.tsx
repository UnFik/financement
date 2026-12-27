import { CategoryPanel, type CategoryOption } from '@/components/CategoryPanel';
import { DatePicker } from '@/components/DatePicker';
import { SplitEditor } from '@/components/SplitEditor';
import { WalletPicker, type WalletOption } from '@/components/WalletPicker';
import { zeroMoney } from '@/domain/money';
import { useToday } from '@/hooks/useToday';
import type { ChangeForm, FormChange } from './changeForm';

export type ChangePanel = 'date' | 'wallet' | 'destination' | 'category' | 'split';

export type WalletSide = 'walletId' | 'destinationWalletId';

interface ChangePanelsProps {
  panel: ChangePanel | null;
  form: ChangeForm;
  wallets: readonly WalletOption[];
  categories: readonly CategoryOption[];
  onChange: (change: FormChange) => void;
  onAddWallet: (side: WalletSide) => void;
  onSplit: () => void;
  onClose: () => void;
}

export function ChangePanels({
  panel,
  form,
  wallets,
  categories,
  onChange,
  onAddWallet,
  onSplit,
  onClose,
}: ChangePanelsProps) {
  const today = useToday();
  const { type, categoryId } = form;
  const save = (change: FormChange) => {
    onClose();
    onChange(change);
  };
  const walletPicker = {
    isOpen: panel === 'wallet',
    wallets,
    selectedId: form.walletId,
    onSelect: (walletId: string) => save({ walletId }),
    onAdd: () => onAddWallet('walletId'),
    onClose,
  };
  const categoryPanel = {
    isOpen: panel === 'category',
    categories,
    selectedId: categoryId ?? undefined,
    onSelect: (id: string) => save({ categoryId: id, parts: [] }),
    onClose,
  };
  return (
    <>
      <DatePicker
        isOpen={panel === 'date'}
        value={form.date}
        today={today}
        onSelect={(date) => save({ date })}
        onClose={onClose}
      />
      {type === 'transfer' ? (
        <>
          <WalletPicker
            {...walletPicker}
            use="source"
            otherSideId={form.destinationWalletId ?? undefined}
          />
          <WalletPicker
            isOpen={panel === 'destination'}
            use="destination"
            wallets={wallets}
            selectedId={form.destinationWalletId ?? undefined}
            otherSideId={form.walletId}
            onSelect={(id) => save({ destinationWalletId: id })}
            onAdd={() => onAddWallet('destinationWalletId')}
            onClose={onClose}
          />
        </>
      ) : (
        <WalletPicker {...walletPicker} use={type} />
      )}
      {type === 'income' && <CategoryPanel {...categoryPanel} type="income" />}
      {type === 'expense' && (
        <>
          <CategoryPanel {...categoryPanel} type="expense" onSplit={onSplit} />
          <SplitEditor
            isOpen={panel === 'split'}
            amount={form.amount}
            parts={categoryId ? [{ categoryId, amount: zeroMoney }] : form.parts}
            categories={categories}
            onSave={(parts) => save({ categoryId: null, parts })}
            onClose={onClose}
          />
        </>
      )}
    </>
  );
}
