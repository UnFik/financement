import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { IconButton } from '@/components/IconButton';
import { TransferFee } from '@/components/TransferFee';
import type { WalletOption } from '@/components/WalletPicker';
import type { Money } from '@/domain/money';
import { t } from '@/i18n';
import { gap } from '@/theme';
import { EntryChoice } from './EntryChoice';
import { FieldError } from './FieldError';
import { isLargeText } from '@/components/largeText';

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
  onSwap: () => void;
}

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
  onSwap,
}: FeeAndWalletsProps) {
  const { fontScale } = useWindowDimensions();
  const isStacked = isLargeText(fontScale);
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
        {source && destination && (
          <IconButton
            icon={isStacked ? 'swap' : 'swapSides'}
            label={t('recordEntry.swapWallets')}
            color="muted"
            onPress={onSwap}
          />
        )}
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
  row: { flexDirection: 'row', alignItems: 'center' },
  side: { flexGrow: 1, flexBasis: 0 },
});
