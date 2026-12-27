import type { Money } from '@/domain/money';
import type { WalletType } from '@/domain/wallets/walletType';
import { t } from '@/i18n';
import { balanceText } from './balanceText';
import { ChoiceSheet, type Choice } from './ChoiceSheet';
import type { IconName } from './Icon';
import type { IconTone } from './IconTile';
import { walletTypeText } from './walletTypeText';

export interface WalletOption {
  id: string;
  name: string;
  type: WalletType;
  balance: Money;
}

interface PickerProps {
  isOpen: boolean;
  wallets: readonly WalletOption[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onClose: () => void;
}

export type WalletPickerProps = PickerProps &
  (
    | { use: 'expense' | 'income'; otherSideId?: never }
    | { use: 'source' | 'destination'; otherSideId?: string }
  );

const TEXTS = {
  expense: { title: 'recordEntry.walletTitle', text: 'recordEntry.walletExpenseText' },
  income: { title: 'recordEntry.walletTitle', text: 'recordEntry.walletIncomeText' },
  source: { title: 'recordEntry.walletSourceTitle', text: 'recordEntry.walletSourceText' },
  destination: {
    title: 'recordEntry.walletDestinationTitle',
    text: 'recordEntry.walletDestinationText',
  },
} as const;

const TYPES = {
  cash: { icon: 'cash', tone: 'orange' },
  bank: { icon: 'wallet', tone: 'lilac' },
  digital: { icon: 'digital', tone: 'lilac' },
  credit_card: { icon: 'card', tone: 'lilac' },
} as const satisfies Record<WalletType, { icon: IconName; tone: IconTone }>;

export const walletIcons: Readonly<Record<WalletType, IconName>> = {
  cash: TYPES.cash.icon,
  bank: TYPES.bank.icon,
  digital: TYPES.digital.icon,
  credit_card: TYPES.credit_card.icon,
};

export function WalletPicker({
  isOpen,
  use,
  wallets,
  selectedId,
  otherSideId,
  onSelect,
  onAdd,
  onClose,
}: WalletPickerProps) {
  const { title, text } = TEXTS[use];
  const usedText = t(
    use === 'destination'
      ? 'recordEntry.walletUsedAsSource'
      : 'recordEntry.walletUsedAsDestination',
  );
  return (
    <ChoiceSheet
      isOpen={isOpen}
      title={t(title)}
      text={t(text)}
      closeLabel={t('common.close')}
      choices={wallets.map((wallet) => ({
        ...walletChoice(wallet),
        disabledReason: wallet.id === otherSideId ? usedText : undefined,
      }))}
      selected={selectedId}
      action={{
        title: t('recordEntry.walletAdd'),
        detail: t('recordEntry.walletAddText'),
        icon: 'add',
        onPress: onAdd,
      }}
      onSelect={onSelect}
      onClose={onClose}
    />
  );
}

function walletChoice({ id, name, type, balance }: WalletOption): Choice<string> {
  const { icon, tone } = TYPES[type];
  return {
    value: id,
    title: name,
    detail: t('recordEntry.walletDetail', {
      type: walletTypeText(type),
      balance: balanceText(type, balance),
    }),
    icon,
    tone,
  };
}
