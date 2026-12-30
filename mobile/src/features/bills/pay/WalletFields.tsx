import { balanceText } from '@/components/balanceText';
import { ChoiceSheet } from '@/components/ChoiceSheet';
import { ListRow } from '@/components/ListRow';
import { SelectField } from '@/components/SelectField';
import { WalletPicker, walletIcons } from '@/components/WalletPicker';
import type { DueState } from '@/domain/bills/dueStates';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { useCategories } from '@/hooks/queries/useCategories';
import { t } from '@/i18n';
import type { PaymentWallets } from './usePaymentWallets';

export type WalletPanel = 'source' | 'card';

interface FieldsProps {
  readonly wallets: PaymentWallets;
  readonly onOpen: (panel: WalletPanel) => void;
}

export function SourceField({
  wallets: { source },
  label,
  onOpen,
}: FieldsProps & { readonly label: string }) {
  return (
    <SelectField
      label={label}
      icon={source ? walletIcons[source.type] : 'wallet'}
      value={source?.name}
      placeholder={t('billPayment.walletEmpty')}
      onPress={() => onOpen('source')}
    />
  );
}

export function TargetField({
  due,
  wallets: { isCard, card, addCard },
  onOpen,
}: FieldsProps & { readonly due: DueState }) {
  const { data: categories } = useCategories();
  if (isCard) {
    return (
      <SelectField
        label={t('billPayment.toCard')}
        icon="card"
        value={card?.name}
        placeholder={t('billPayment.noCard')}
        onPress={() => (card ? onOpen('card') : addCard())}
      />
    );
  }
  const category = [...(categories?.expense ?? []), ...(categories?.archived ?? [])].find(
    ({ id }) => id === due.categoryId,
  );
  return (
    <ListRow title={t('billPayment.budget')} detail={category ? nameOfCategory(category) : ''} />
  );
}

export function WalletPanels({
  wallets,
  panel,
  onClose,
}: {
  readonly wallets: PaymentWallets;
  readonly panel: string | null;
  readonly onClose: () => void;
}) {
  const { source, card, cards } = wallets;
  const pickerProps = {
    isOpen: panel === 'source',
    wallets: wallets.wallets,
    selectedId: source?.id,
    onSelect: (id: string) => {
      wallets.selectSource(id);
      onClose();
    },
    onAdd: () => {
      onClose();
      wallets.addSource();
    },
    onClose,
  };
  return (
    <>
      {wallets.isCard ? (
        <WalletPicker {...pickerProps} use="source" otherSideId={card?.id} />
      ) : (
        <WalletPicker {...pickerProps} use="expense" />
      )}
      <ChoiceSheet
        isOpen={panel === 'card'}
        title={t('billPayment.toCard')}
        text={t('billPayment.pickCard')}
        closeLabel={t('common.close')}
        choices={cards.map(({ id, name, type, balance }) => ({
          value: id,
          title: name,
          detailAmount: balanceText(type, balance),
          icon: 'card' as const,
          tone: 'lilac' as const,
        }))}
        selected={card?.id}
        action={{
          title: t('billPayment.addCard'),
          detail: t('billPayment.addCardText'),
          icon: 'add',
          onPress: () => {
            onClose();
            wallets.addCard();
          },
        }}
        onSelect={(id) => {
          wallets.selectCard(id);
          onClose();
        }}
        onClose={onClose}
      />
    </>
  );
}
