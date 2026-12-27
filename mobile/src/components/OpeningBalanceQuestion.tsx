import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatDate, t } from '@/i18n';
import { ConfirmSheet } from './ConfirmSheet';

export interface WalletOpening {
  readonly name: string;
  readonly openingDate: LocalDate;
}

interface OpeningBalanceQuestionProps {
  isOpen: boolean;
  wallets: readonly WalletOpening[];
  date: LocalDate;
  isBusy?: boolean;
  onMove: () => void;
  onChangeDate: () => void;
  onClose: () => void;
}

export function OpeningBalanceQuestion({
  isOpen,
  wallets,
  date,
  isBusy,
  onMove,
  onChangeDate,
  onClose,
}: OpeningBalanceQuestionProps) {
  const day = dayOf(date);
  return (
    <ConfirmSheet
      isOpen={isOpen}
      icon="calendar"
      question={t('recordEntry.openingTitle')}
      effect={t('recordEntry.openingText', { wallets: openingsOf(wallets), date: day })}
      confirmLabel={t('recordEntry.openingMove', { date: day })}
      cancelLabel={t('recordEntry.openingChangeDate')}
      isBusy={isBusy}
      onConfirm={onMove}
      onCancel={onChangeDate}
      onClose={onClose}
    />
  );
}

const dayOf = (date: LocalDate) => formatDate(partsOf(date), 'dayMonth');

function openingsOf(wallets: readonly WalletOpening[]): string {
  const days = new Map<LocalDate, string>();
  for (const { name, openingDate } of wallets) {
    const names = days.get(openingDate);
    days.set(openingDate, names ? join(names, name) : name);
  }
  return [...days]
    .map(([date, names]) => t('recordEntry.openingWallet', { wallet: names, date: dayOf(date) }))
    .reduce(join, '');
}

const join = (first: string, second: string) =>
  first ? t('recordEntry.openingAnd', { first, second }) : second;
