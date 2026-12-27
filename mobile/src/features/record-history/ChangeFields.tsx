import { View } from 'react-native';
import type { CategoryOption } from '@/components/CategoryPanel';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import type { WalletOption } from '@/components/WalletPicker';
import { partsOf } from '@/domain/localDate';
import { formatDate, t } from '@/i18n';
import type { changeErrors } from './changeErrors';
import { ChangeFee } from './ChangeFee';
import type { ChangeForm, FormChange } from './changeForm';
import type { ChangePanel } from './ChangePanels';
import { LinkedField } from './LinkedField';

interface ChangeFieldsProps {
  form: ChangeForm;
  wallets: readonly WalletOption[];
  categories: readonly CategoryOption[];
  feeCategory: string;
  errors: ReturnType<typeof changeErrors>;
  onChange: (change: FormChange) => void;
  onOpen: (panel: ChangePanel) => void;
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
  const { parts } = form;
  const isTransfer = form.type === 'transfer';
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
          onChangeText={(name) => onChange({ name })}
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
          value={nameOfWallet(form.walletId)}
          placeholder={t('recordEntry.walletTitle')}
          onPress={() => onOpen('wallet')}
        />
      </LinkedField>
      {isTransfer ? (
        <>
          <LinkedField>
            <SelectField
              label={t('recordEntry.destination')}
              icon="wallet"
              value={nameOfWallet(form.destinationWalletId)}
              placeholder={t('recordEntry.walletTitle')}
              onPress={() => onOpen('destination')}
            />
          </LinkedField>
          <LinkedField isLast>
            <ChangeFee
              fee={form.fee}
              amount={form.amount}
              walletName={nameOfWallet(form.walletId) ?? ''}
              categoryName={feeCategory}
              error={errors.fee}
              onChange={(fee) => onChange({ fee })}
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
            error={errors.parts}
            onPress={() => onOpen('category')}
          />
        </LinkedField>
      )}
    </View>
  );
}
