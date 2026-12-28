import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { recordedBalance } from '@/components/balanceText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { SaveFailed } from '@/components/SaveFailed';
import { WalletAmount } from '@/components/WalletAmount';
import type { Wallet } from '@/data/types';
import { formatMoney, subtractMoney, type Money } from '@/domain/money';
import { isCreditCard, toShownBalance } from '@/domain/wallets/walletType';
import { useData } from '@/hooks/DataProvider';
import { useSaveAdjustment } from '@/hooks/queries/useRecords';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { t } from '@/i18n';
import { gap, useTheme, type ColorName } from '@/theme';
import { WalletById } from './WalletById';
import { WalletPage } from './WalletPage';

const ORDINARY_TEXTS = {
  real: 'wallets.adjustReal',
  up: 'wallets.adjustUp',
  down: 'wallets.adjustDown',
} as const;

const CARD_TEXTS = {
  real: 'wallets.adjustRealOwed',
  up: 'wallets.adjustUpOwed',
  down: 'wallets.adjustDownOwed',
} as const;

export function AdjustBalanceScreen() {
  return (
    <WalletById title={t('wallets.adjust')}>
      {(wallet) =>
        wallet.isArchived ? (
          <ArchivedWallet name={wallet.name} />
        ) : (
          <AdjustBalance key={wallet.id} wallet={wallet} />
        )
      }
    </WalletById>
  );
}

function ArchivedWallet({ name }: { name: string }) {
  const router = useRouter();
  return (
    <WalletPage title={t('wallets.adjust')}>
      <EmptyState
        picture="wallets"
        title={t('wallets.adjustArchived', { name })}
        text={t('wallets.adjustArchivedText')}
        action={{
          label: t('wallets.archivedOpen'),
          onPress: () => router.navigate('/wallets/archived'),
        }}
      />
    </WalletPage>
  );
}

function AdjustBalance({ wallet: { id: walletId, type, balance } }: { wallet: Wallet }) {
  const router = useRouter();
  const { newId } = useData();
  const [id] = useState(() => newId());
  const [first] = useState(balance);
  const recorded = toShownBalance(type, first);
  const recordedText = recordedBalance(type, first);
  const [real, setReal] = useState(recorded);
  const adjustment = useSaveAdjustment();
  const texts = isCreditCard(type) ? CARD_TEXTS : ORDINARY_TEXTS;
  const save = () =>
    adjustment.mutate({ id, walletId, shownRealBalance: real }, { onSuccess: () => router.back() });

  return (
    <WalletPage
      title={t('wallets.adjust')}
      footer={
        <Button label={t('wallets.adjustSave')} isBusy={adjustment.isPending} onPress={save} />
      }
    >
      <WalletAmount
        label={t(texts.real)}
        value={real}
        onChange={(next) => {
          adjustment.reset();
          setReal(next);
        }}
      />
      <Card>
        <View accessible style={styles.row}>
          <AppText variant="detailMuted" color="muted">
            {recordedText.label}
          </AppText>
          <AppText variant="detailValue">{recordedText.value}</AppText>
        </View>
        <Difference value={subtractMoney(real, recorded)} type={type} />
      </Card>
      <SaveFailed error={adjustment.error} onRetry={save} onClose={adjustment.reset} />
    </WalletPage>
  );
}

function Difference({ value, type }: { value: Money; type: Wallet['type'] }) {
  const { colors } = useTheme();
  const amount = formatMoney(value, value.amount === 0 ? 'negative' : 'always');
  const { text, color } = directionOf(value, type);
  const label = [t('wallets.adjustDifference'), amount, text].join(', ');
  useAnnouncement(label);
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={label}
      style={[styles.difference, { borderColor: colors.track }]}
    >
      <AppText variant="detailCaption" color="muted">
        {t('wallets.adjustDifference')}
      </AppText>
      <View style={styles.row}>
        <AppText variant="titleItem">{amount}</AppText>
        <AppText variant="detailStrong" color={color}>
          {text}
        </AppText>
      </View>
    </View>
  );
}

function directionOf({ amount }: Money, type: Wallet['type']): { text: string; color: ColorName } {
  if (amount === 0) return { text: t('wallets.adjustSame'), color: 'muted' };
  const texts = isCreditCard(type) ? CARD_TEXTS : ORDINARY_TEXTS;
  const isBetter = amount > 0 !== isCreditCard(type);
  return { text: t(amount > 0 ? texts.up : texts.down), color: isBetter ? 'positive' : 'late' };
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: gap.stack,
  },
  difference: { gap: gap.inline, borderTopWidth: 1, paddingTop: gap.stack },
});
