import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { TransferFee } from '@/components/TransferFee';
import type { WalletOption } from '@/components/WalletPicker';
import type { Money } from '@/domain/money';
import { t } from '@/i18n';
import { gap } from '@/theme';
import { EntryChoice } from './EntryChoice';
import { FieldError } from './FieldError';

interface FeeAndWalletsProps {
  amount: Money;
  fee: Money | null;
  feeCategory: string;
  source?: WalletOption;
  destination?: WalletOption;
  feeError?: string;
  sourceError?: string;
  destinationError?: string;
  onChangeFee: (fee: Money | null) => void;
  onOpenSources: () => void;
  onOpenDestinations: () => void;
}

const LARGE_TEXT = 1.3;

export function FeeAndWallets({
  amount,
  fee,
  feeCategory,
  source,
  destination,
  feeError,
  sourceError,
  destinationError,
  onChangeFee,
  onOpenSources,
  onOpenDestinations,
}: FeeAndWalletsProps) {
  const { fontScale } = useWindowDimensions();
  const isStacked = fontScale >= LARGE_TEXT;
  const noWallet = t('recordEntry.walletTitle');
  return (
    <View>
      <TransferFee
        fee={fee}
        amount={amount}
        walletName={source?.name ?? ''}
        categoryName={feeCategory}
        onChange={onChangeFee}
      />
      {feeError && (
        <View style={styles.inset}>
          <FieldError field={t('recordEntry.feeTitle')} text={feeError} />
        </View>
      )}
      <View style={[styles.inset, !isStacked && styles.row]}>
        <View style={!isStacked && styles.side}>
          <EntryChoice
            label={t('recordEntry.source')}
            value={source?.name ?? noWallet}
            showsLabel
            error={sourceError}
            onPress={onOpenSources}
          />
        </View>
        {!isStacked && <Icon name="forward" size={20} color="muted" />}
        <View style={!isStacked && styles.side}>
          <EntryChoice
            label={t('recordEntry.destination')}
            value={destination?.name ?? noWallet}
            showsLabel
            error={destinationError}
            onPress={onOpenDestinations}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inset: { paddingHorizontal: gap.inline },
  row: { flexDirection: 'row', alignItems: 'center', gap: gap.stack },
  side: { flexGrow: 1, flexBasis: 0 },
});
