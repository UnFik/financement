import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconTile } from '@/components/IconTile';
import { Sheet } from '@/components/Sheet';
import type { Wallet } from '@/data/types';
import { formatMoney, zeroMoney } from '@/domain/money';
import { isCreditCard } from '@/domain/wallets/walletType';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';

interface WalletNotEmptyProps {
  wallet: Wallet;
  isOpen: boolean;
  onClose: () => void;
}

export function WalletNotEmpty({ wallet, isOpen, onClose }: WalletNotEmptyProps) {
  const router = useRouter();
  const { id, balance } = wallet;
  const { title, text } = textsOf(wallet);
  const canMove = balance.amount > 0;
  const adjust = () => {
    onClose();
    router.navigate({ pathname: '/wallets/[id]/adjust', params: { id } });
  };
  const move = () => {
    onClose();
    router.navigate({ pathname: '/records/new', params: { moveBalanceOf: id } });
  };

  return (
    <Sheet isOpen={isOpen} onRequestClose={onClose}>
      <View style={styles.content}>
        <IconTile name="wallet" tone="orange" />
        <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
          {title}
        </AppText>
        <AppText variant="detailMuted" color="muted" style={styles.center}>
          {text}
        </AppText>
        <View style={styles.buttons}>
          {canMove && <Button label={t('wallets.moveBalance')} onPress={move} />}
          <Button
            label={t('wallets.adjust')}
            variant={canMove ? 'text' : 'main'}
            onPress={adjust}
          />
          <Button label={t('common.cancel')} variant="text" onPress={onClose} />
        </View>
      </View>
    </Sheet>
  );
}

function textsOf({ name, type, balance }: Wallet): { title: string; text: string } {
  const makeZero = t('wallets.makeZeroText', { amount: formatMoney(zeroMoney) });
  const isOwed = balance.amount < 0;
  if (isCreditCard(type)) {
    const amount = formatMoney(balance, 'never');
    return isOwed
      ? { title: t('wallets.stillOwed', { name, amount }), text: t('wallets.stillOwedText') }
      : { title: t('wallets.stillOverpaid', { name, amount }), text: makeZero };
  }
  const amount = formatMoney(balance);
  return isOwed
    ? { title: t('wallets.belowZero', { name, amount }), text: makeZero }
    : { title: t('wallets.notEmpty', { name }), text: t('wallets.notEmptyText', { amount }) };
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: gap.stack, paddingHorizontal: margin.button },
  center: { textAlign: 'center' },
  buttons: { alignSelf: 'stretch', gap: gap.inline },
});
