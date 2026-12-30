import { useState } from 'react';
import { AmountSheet } from '@/components/AmountSheet';
import { CategoryPanel } from '@/components/CategoryPanel';
import { ChoiceSheet } from '@/components/ChoiceSheet';
import { errorTextsOf } from '@/components/entryErrors';
import { InfoCard } from '@/components/InfoCard';
import { ListRow } from '@/components/ListRow';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { walletIcons, WalletPicker } from '@/components/WalletPicker';
import type { LocalDate } from '@/domain/localDate';
import { formatMoney, zeroMoney } from '@/domain/money';
import type { InputProblems } from '@/domain/records/inputError';
import { categoryOption, nameOfCategory } from '@/hooks/queries/categoryNames';
import { useCategories } from '@/hooks/queries/useCategories';
import { useArchivedWallets, useWallets } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { useWalletAddition } from '@/hooks/useWalletAddition';
import { t } from '@/i18n';
import { DaySheet } from './DaySheet';
import type { RoutineDraft } from './routineDraft';
import { dayText, typeLooks } from './routineViews';
import { useDefaultWalletId } from './useDefaultWalletId';

type Panel = 'amount' | 'type' | 'category' | 'day' | 'wallet' | 'destination';

interface RoutineFieldsProps {
  draft: RoutineDraft;
  onChange: (patch: Partial<RoutineDraft>) => void;
  nextDate: LocalDate;
  problems: InputProblems;
  isEdit?: boolean;
}

export function RoutineFields({
  draft,
  onChange,
  nextDate,
  problems,
  isEdit = false,
}: RoutineFieldsProps) {
  const today = useToday();
  const [panel, setPanel] = useState<Panel | null>(null);
  const { data: wallets = [] } = useWallets();
  const { data: archived = [] } = useArchivedWallets();
  const { data: categories } = useCategories();
  const defaultWalletId = useDefaultWalletId(draft.type);
  const addWallet = useWalletAddition(wallets, (side, id) =>
    onChange(side === 'destination' ? { toWalletId: id } : { walletId: id }),
  );
  const errors = errorTextsOf(problems, draft.type);
  const isTransfer = draft.type === 'transfer';
  const close = () => setPanel(null);
  const change = (patch: Partial<RoutineDraft>) => {
    close();
    onChange(patch);
  };

  const walletId = draft.walletId ?? defaultWalletId;
  const walletOf = (id: string | null) => [...wallets, ...archived].find((item) => item.id === id);
  const walletField = (side: 'wallet' | 'destination', label: string) => {
    const id = side === 'wallet' ? walletId : draft.toWalletId;
    const wallet = walletOf(id);
    return (
      <SelectField
        label={label}
        icon={wallet ? walletIcons[wallet.type] : 'wallet'}
        value={wallet?.name}
        placeholder={t('routines.walletEmpty')}
        error={side === 'wallet' ? errors.wallet : errors.destinationWallet}
        onPress={() => setPanel(side)}
      />
    );
  };
  const category = [...(categories?.income ?? []), ...(categories?.archived ?? [])].find(
    ({ id }) => id === draft.categoryId,
  );
  const picker = (side: 'wallet' | 'destination') => ({
    isOpen: panel === side,
    wallets,
    selectedId: (side === 'wallet' ? walletId : draft.toWalletId) ?? undefined,
    onSelect: (id: string) => change(side === 'wallet' ? { walletId: id } : { toWalletId: id }),
    onAdd: () => {
      close();
      addWallet(side);
    },
    onClose: close,
  });
  const typeText = t(isTransfer ? 'routines.transfer' : 'routines.income');

  return (
    <>
      <SelectField
        label={t('routines.amount')}
        icon="cash"
        value={draft.amount ? formatMoney(draft.amount) : undefined}
        placeholder={t('routines.amountEmpty')}
        error={errors.amount}
        onPress={() => setPanel('amount')}
      />
      {isEdit ? (
        <ListRow {...typeLooks[draft.type]} title={t('routines.type')} detail={typeText} />
      ) : (
        <SelectField
          label={t('routines.type')}
          icon={typeLooks[draft.type].icon}
          tone={typeLooks[draft.type].tone}
          value={typeText}
          placeholder={typeText}
          onPress={() => setPanel('type')}
        />
      )}
      {isTransfer ? (
        <>
          {walletField('wallet', t('routines.from'))}
          {walletField('destination', t('routines.to'))}
        </>
      ) : (
        <SelectField
          label={t('routines.category')}
          icon="category"
          value={category && nameOfCategory(category)}
          placeholder={t('routines.categoryEmpty')}
          error={errors.category}
          onPress={() => setPanel('category')}
        />
      )}
      <TextField
        label={t('routines.name')}
        icon="edit"
        value={draft.name}
        placeholder={t('routines.namePlaceholder')}
        error={errors.name}
        onChangeText={(name) => onChange({ name })}
      />
      <SelectField
        label={t('routines.schedule')}
        icon="calendar"
        value={t('routines.scheduleValue', { day: draft.day })}
        placeholder={t('routines.scheduleValue', { day: draft.day })}
        onPress={() => setPanel('day')}
      />
      {!isTransfer && walletField('wallet', t('routines.wallet'))}
      <InfoCard
        icon="calendar"
        title={t('routines.nextDate', { date: dayText(nextDate, today) })}
        text={t('routines.nextNote')}
      />
      <AmountSheet
        isOpen={panel === 'amount'}
        title={t('routines.amount')}
        value={draft.amount ?? zeroMoney}
        textsFor={() => []}
        onClose={close}
        onSave={(amount) => change({ amount })}
      />
      <ChoiceSheet
        isOpen={panel === 'type'}
        title={t('routines.type')}
        closeLabel={t('common.close')}
        choices={[
          {
            value: 'income',
            title: t('routines.income'),
            detail: t('routines.incomeDetail'),
            ...typeLooks.income,
          },
          {
            value: 'transfer',
            title: t('routines.transfer'),
            detail: t('routines.transferDetail'),
            ...typeLooks.transfer,
          },
        ]}
        selected={draft.type}
        onSelect={(type) => change({ type })}
        onClose={close}
      />
      <CategoryPanel
        type="income"
        isOpen={panel === 'category'}
        categories={categories?.income.map(categoryOption) ?? []}
        selectedId={draft.categoryId ?? undefined}
        onSelect={(categoryId) => change({ categoryId })}
        onClose={close}
      />
      <DaySheet
        isOpen={panel === 'day'}
        value={draft.day}
        onClose={close}
        onSave={(day) => change({ day })}
      />
      {isTransfer ? (
        <>
          <WalletPicker
            {...picker('wallet')}
            use="source"
            otherSideId={draft.toWalletId ?? undefined}
          />
          <WalletPicker
            {...picker('destination')}
            use="destination"
            otherSideId={walletId ?? undefined}
          />
        </>
      ) : (
        <WalletPicker {...picker('wallet')} use="income" />
      )}
    </>
  );
}
