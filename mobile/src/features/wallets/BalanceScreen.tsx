import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { RecordDays } from '@/components/RecordDays';
import type { Wallet } from '@/data/types';
import { useRecords } from '@/hooks/queries/useRecords';
import { useWalletCalculation } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { useWaiting } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { gap } from '@/theme';
import { AmountBar, AmountRow } from './AmountRow';
import { balanceRows } from './balanceRows';
import { WalletById } from './WalletById';
import { walletColors } from './walletColors';
import { WalletFrame } from './WalletPage';
import { categoryDetail, fixedNames } from './walletRecords';
import { balanceTexts } from './walletTexts';

export function BalanceScreen() {
  return (
    <WalletById title={t('wallets.calculation')}>
      {(wallet) => <Balance key={wallet.id} wallet={wallet} />}
    </WalletById>
  );
}

function Balance({ wallet: { id, type } }: { wallet: Wallet }) {
  const router = useRouter();
  const waiting = useWaiting('record');
  const today = useToday();
  const calculation = useWalletCalculation(id);
  const records = useRecords({ walletId: id }, fixedNames());
  for (const { error } of [calculation, records]) {
    if (error) throw error;
  }
  if (!calculation.data || !records.data) return null;
  const { days } = records.data;
  const hasAdjustment = days.some((day) =>
    day.records.some(({ record }) => record.kind === 'adjustment'),
  );
  const { rows, partLeft } = balanceRows(type, calculation.data, hasAdjustment, today);
  const { current, amount } = balanceTexts({ type, balance: calculation.data.balance });

  return (
    <WalletFrame title={t('wallets.calculation')}>
      <RecordDays
        days={days}
        today={today}
        waiting={waiting}
        detailOf={categoryDetail}
        onOpen={(recordId) =>
          router.navigate({ pathname: '/records/[id]', params: { id: recordId } })
        }
        header={
          <View style={styles.header}>
            <Card title={current}>
              <AppText
                variant="amountTotal"
                accessibilityLabel={`${current}, ${amount}`}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {amount}
              </AppText>
              <AmountBar part={partLeft} color={walletColors[type]} height={14} />
              <View style={styles.rows}>
                {rows.map((row) => (
                  <AmountRow key={row.label} {...row} />
                ))}
              </View>
            </Card>
          </View>
        }
      />
    </WalletFrame>
  );
}

const styles = StyleSheet.create({
  header: { paddingVertical: gap.inline },
  rows: { gap: gap.inline, paddingTop: gap.inline },
});
