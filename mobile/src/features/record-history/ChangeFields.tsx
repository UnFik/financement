import { StyleSheet, View } from 'react-native';
import type { CategoryOption } from '@/components/CategoryPanel';
import type { ErrorTexts } from '@/components/entryErrors';
import type { EntryPanel } from '@/components/EntryPanels';
import { IconButton } from '@/components/IconButton';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import type { WalletOption } from '@/components/WalletPicker';
import { partsOf } from '@/domain/localDate';
import type { EntryForm, EntryFormAction } from '@/domain/records/entryForm';
import { formatDate, t } from '@/i18n';
import { gap, margin, touchTarget, useTheme } from '@/theme';
import { ChangeFee } from './ChangeFee';
import { LinkedField, TILE_CENTER } from './LinkedField';

interface ChangeFieldsProps {
  form: EntryForm;
  wallets: readonly WalletOption[];
  categories: readonly CategoryOption[];
  feeCategory: string;
  errors: ErrorTexts;
  onChange: (action: EntryFormAction) => void;
  onOpen: (panel: EntryPanel) => void;
}

export function ChangeFields({
  form,
  wallets,
  categories,
  feeCategory,
  errors,
  onChange,
  onOpen,
}: ChangeFieldsProps) {
  const { colors } = useTheme();
  const { type, parts } = form;
  const isTransfer = type === 'transfer';
  const nameOfWallet = (id: string | null) => wallets.find((wallet) => wallet.id === id)?.name;
  return (
    <View>
      <LinkedField>
        <TextField
          label={t('recordEntry.name')}
          icon="text"
          value={form.name}
          placeholder={t('recordEntry.namePlaceholder')}
          error={errors.name}
          returnKeyType="done"
          onChangeText={(name) => onChange({ change: 'name', name })}
        />
      </LinkedField>
      <LinkedField>
        <SelectField
          label={t('recordHistory.date')}
          icon="calendar"
          tone="orange"
          value={formatDate(partsOf(form.date), 'dayMonthYear')}
          placeholder={t('recordEntry.dateChange')}
          error={errors.date}
          onPress={() => onOpen('date')}
        />
      </LinkedField>
      <LinkedField>
        <SelectField
          label={t(isTransfer ? 'recordEntry.source' : 'recordHistory.wallet')}
          icon="wallet"
          value={nameOfWallet(form.walletIds[type])}
          placeholder={t('recordEntry.walletTitle')}
          error={errors.wallet}
          onPress={() => onOpen('wallet')}
        />
      </LinkedField>
      {isTransfer ? (
        <>
          <View style={[styles.swap, { backgroundColor: colors.canvas }]}>
            <IconButton
              icon="swap"
              label={t('recordEntry.swapWallets')}
              color="muted"
              onPress={() => onChange({ change: 'swap' })}
            />
          </View>
          <LinkedField>
            <SelectField
              label={t('recordEntry.destination')}
              icon="wallet"
              value={nameOfWallet(form.destinationWalletId)}
              placeholder={t('recordEntry.walletTitle')}
              error={errors.destinationWallet}
              onPress={() => onOpen('destination')}
            />
          </LinkedField>
          <LinkedField isLast>
            <ChangeFee
              fee={form.fee}
              amount={form.amount}
              walletName={nameOfWallet(form.walletIds[type]) ?? ''}
              categoryName={feeCategory}
              error={errors.fee}
              onChange={(fee) => onChange({ change: 'fee', fee })}
            />
          </LinkedField>
        </>
      ) : (
        <LinkedField isLast>
          <SelectField
            label={t('recordHistory.category')}
            icon="category"
            tone="rose"
            value={
              parts.length > 0
                ? t('recordEntry.savedSplit', { count: parts.length })
                : categories.find(({ id }) => id === form.categoryId)?.name
            }
            placeholder={t('recordEntry.categoryExpenseTitle')}
            error={errors.category ?? errors.parts}
            onPress={() => onOpen('category')}
          />
        </LinkedField>
      )}
    </View>
  );
}

const SWAP_BELOW = gap.inline - 2;

const styles = StyleSheet.create({
  swap: {
    alignSelf: 'flex-start',
    marginLeft: margin.row + TILE_CENTER - touchTarget / 2,
    marginTop: SWAP_BELOW - touchTarget,
    marginBottom: -SWAP_BELOW,
    zIndex: 1,
  },
});
