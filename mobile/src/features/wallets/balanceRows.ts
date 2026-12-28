import type { WalletType } from '@/data/types';
import type { WalletCalculation } from '@/data/wallets/walletTotals';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, negateMoney, type Money } from '@/domain/money';
import { isCreditCard, toShownBalance } from '@/domain/wallets/walletType';
import { formatDay, t } from '@/i18n';

interface BalanceRow {
  readonly label: string;
  readonly amount: string;
}

interface BalanceRows {
  readonly rows: readonly BalanceRow[];
  readonly partLeft: number;
}

export function balanceRows(
  type: WalletType,
  { openingBalance, openingDate, moneyIn, moneyOut, adjustments, balance }: WalletCalculation,
  hasAdjustment: boolean,
  today: LocalDate,
): BalanceRows {
  const isCard = isCreditCard(type);
  const date = formatDay(partsOf(openingDate), partsOf(today), 'dayMonth');
  const opening = toShownBalance(type, openingBalance);
  const movements = isCard
    ? [
        { label: t('wallets.adjustUpOwed'), value: moneyOut },
        { label: t('wallets.adjustDownOwed'), value: negateMoney(moneyIn) },
      ]
    : [
        { label: t('home.moneyIn'), value: moneyIn },
        { label: t('home.moneyOut'), value: negateMoney(moneyOut) },
      ];
  const changes = movements.filter(({ value }) => value.amount !== 0);
  if (hasAdjustment) {
    changes.push({
      label: t('wallets.adjustDifference'),
      value: toShownBalance(type, adjustments),
    });
  }
  return {
    rows: [
      {
        label: t(isCard ? 'wallets.openingBalanceOwedOn' : 'wallets.openingBalanceOn', { date }),
        amount: formatMoney(opening),
      },
      ...changes.map(({ label, value }) => ({ label, amount: formatMoney(value, 'always') })),
    ],
    partLeft: partOf(toShownBalance(type, balance), [
      opening,
      ...changes.map(({ value }) => value),
    ]),
  };
}

function partOf({ amount }: Money, values: readonly Money[]): number {
  const total = values.reduce((sum, value) => sum + Math.max(value.amount, 0), 0);
  return total > 0 ? Math.max(amount, 0) / total : 0;
}
