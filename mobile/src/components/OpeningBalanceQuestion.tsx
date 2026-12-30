import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatDay, t } from '@/i18n';
import { ConfirmSheet } from './ConfirmSheet';

export interface WalletOpening {
  readonly name: string;
  readonly openingDate: LocalDate;
}

interface OpeningBalanceQuestionProps {
  isOpen: boolean;
  wallets: readonly WalletOpening[];
  date: LocalDate;
  today: LocalDate;
  isBusy?: boolean;
  cancelLabel?: string;
  onMove: () => void;
  onChangeDate: () => void;
  onClose: () => void;
}

export function OpeningBalanceQuestion({
  isOpen,
  wallets,
  date,
  today,
  isBusy,
  cancelLabel = t('recordEntry.openingChangeDate'),
  onMove,
  onChangeDate,
  onClose,
}: OpeningBalanceQuestionProps) {
  const day = dayOf(date, today);
  return (
    <ConfirmSheet
      isOpen={isOpen}
      icon="calendar"
      question={t('recordEntry.openingTitle')}
      effect={t('recordEntry.openingText', { wallets: openingsOf(wallets, today), date: day })}
      confirmLabel={t('recordEntry.openingMove', { date: day })}
      cancelLabel={cancelLabel}
      isBusy={isBusy}
      onConfirm={onMove}
      onCancel={onChangeDate}
      onClose={onClose}
    />
  );
}

const dayOf = (date: LocalDate, today: LocalDate) =>
  formatDay(partsOf(date), partsOf(today), 'dayMonth');

function openingsOf(wallets: readonly WalletOpening[], today: LocalDate): string {
  const days = new Map<LocalDate, string>();
  for (const { name, openingDate } of wallets) {
    const names = days.get(openingDate);
    days.set(openingDate, names ? join(names, name) : name);
  }
  return [...days]
    .map(([date, names]) =>
      t('recordEntry.openingWallet', { wallet: names, date: dayOf(date, today) }),
    )
    .reduce(join, '');
}

const join = (first: string, second: string) =>
  first ? t('recordEntry.openingAnd', { first, second }) : second;
