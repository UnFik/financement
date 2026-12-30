import type { LocalDate } from '@/domain/localDate';
import { formatMoney, type Money } from '@/domain/money';
import { t } from '@/i18n';
import { categoryIconTones, isCategoryIconName } from './categoryIcons';
import type { IconName } from './Icon';
import type { IconTone } from './IconTile';
import { ListRow } from './ListRow';

interface RowBase {
  readonly id: string;
  readonly date: LocalDate;
  readonly createdAt?: number;
  readonly wallet: { readonly name: string };
}

interface RowCategory {
  readonly icon: string;
}

export type RowRecord = RowBase &
  (
    | { readonly kind: 'expense' | 'income'; readonly name: string; readonly category: RowCategory }
    | { readonly kind: 'split'; readonly name: string; readonly parts: readonly unknown[] }
    | { readonly kind: 'fee'; readonly transferId: string; readonly category: RowCategory }
    | {
        readonly kind: 'transfer';
        readonly name: string;
        readonly destinationWallet: { readonly name: string };
      }
    | { readonly kind: 'adjustment' }
  );

export interface RowPayment {
  readonly isCounted: boolean;
}

export interface RecordRowProps<Row extends RowRecord = RowRecord> {
  record: Row;
  shownAmount: Money;
  detail?: string;
  payment?: RowPayment;
  isWaiting?: boolean;
  onOpen: (id: string) => void;
}

export function recordName(record: RowRecord): string {
  if (record.kind === 'fee') return t('recordEntry.feeTitle');
  if (record.kind === 'adjustment') return t('recordHistory.adjustment');
  return record.name;
}

export function recordPicture(record: RowRecord): { icon: IconName; tone: IconTone } {
  switch (record.kind) {
    case 'split':
      return { icon: 'split', tone: 'orange' };
    case 'transfer':
      return { icon: 'transfer', tone: 'lilac' };
    case 'adjustment':
      return { icon: 'cash', tone: 'orange' };
    default: {
      const icon = isCategoryIconName(record.category.icon) ? record.category.icon : 'category';
      return { icon, tone: categoryIconTones[icon] };
    }
  }
}

function walletsOf(record: RowRecord): string {
  const wallet = record.wallet.name;
  if (record.kind === 'split') {
    return t('recordHistory.splitDetail', { wallet, count: record.parts.length });
  }
  if (record.kind === 'transfer') {
    return t('recordHistory.transferDetail', {
      source: wallet,
      destination: record.destinationWallet.name,
    });
  }
  return wallet;
}

export const shownRecordId = (record: RowRecord) =>
  record.kind === 'fee' ? record.transferId : record.id;

function paymentTexts(record: RowRecord, detail: string, payment?: RowPayment) {
  if (!payment) return { detail };
  if (!payment.isCounted) return { detail, mark: t('syncBudgets.notCounted') };
  if (record.kind === 'fee') return { detail };
  return { detail: t('recordHistory.billDetail', { detail }) };
}

export function RecordRow({
  record,
  shownAmount,
  detail,
  payment,
  isWaiting,
  onOpen,
}: RecordRowProps) {
  const texts = paymentTexts(record, detail ?? walletsOf(record), payment);
  return (
    <ListRow
      {...recordPicture(record)}
      title={recordName(record)}
      detail={texts.detail}
      amount={formatMoney(shownAmount, record.kind === 'transfer' ? 'never' : 'always')}
      mark={isWaiting ? t('syncQuestions.mark') : texts.mark}
      onPress={() => onOpen(shownRecordId(record))}
    />
  );
}
