import { useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { partsOf, type LocalDate } from '@/domain/localDate';
import type { Money } from '@/domain/money';
import { InputError, type InputProblems } from '@/domain/records/inputError';
import { isSameName } from '@/domain/records/names';
import { isCreditCard, type WalletType } from '@/domain/wallets/walletType';
import { formatDate, formatDay, t } from '@/i18n';
import { gap, margin, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Chip } from './Chip';
import { ChoiceSheet } from './ChoiceSheet';
import { DatePicker } from './DatePicker';
import { FieldFrame } from './FieldFrame';
import type { IconTone } from './IconTile';
import { Notice } from './Notice';
import { SelectField } from './SelectField';
import { TextField } from './TextField';
import { WalletAmount } from './WalletAmount';
import { walletIcons } from './WalletPicker';
import { walletTypeText } from './walletTypeText';

export interface WalletValues {
  name: string;
  type: WalletType;
  shownOpeningBalance: Money;
  openingDate: LocalDate;
}

interface WalletFieldsProps {
  values: WalletValues;
  today: LocalDate;
  otherNames?: readonly string[];
  error: Error | null;
  typeLook: 'chips' | 'choices' | 'change';
  onChange: (values: WalletValues) => void;
}

const TYPES = {
  cash: { text: 'wallets.typeCashText', tone: 'orange' },
  bank: { text: 'wallets.typeBankText', tone: 'lilac' },
  digital: { text: 'wallets.typeDigitalText', tone: 'lilac' },
  credit_card: { text: 'wallets.typeCreditCardText', tone: 'rose' },
} as const satisfies Record<WalletType, { text: string; tone: IconTone }>;

const TYPE_ORDER = ['cash', 'bank', 'digital', 'credit_card'] as const;
const TILE_CENTER = 20;
const LARGE_TEXT = 1.5;

export function WalletFields({
  values,
  today,
  otherNames = [],
  error,
  typeLook,
  onChange,
}: WalletFieldsProps) {
  const [openSheet, setOpenSheet] = useState<'type' | 'date'>();
  const isLarge = useWindowDimensions().fontScale >= LARGE_TEXT;
  const { name, type, shownOpeningBalance, openingDate } = values;
  const problems = error instanceof InputError ? error.problems : {};
  const latestDate = error instanceof InputError ? error.latestDate : null;
  const change = (next: Partial<WalletValues>) => {
    setOpenSheet(undefined);
    onChange({ ...values, ...next });
  };

  return (
    <>
      {typeLook === 'chips' && (
        <View style={styles.chips}>
          {TYPE_ORDER.map((choice) => (
            <View key={choice} style={[styles.chip, isLarge && styles.wideChip]}>
              <Chip
                label={walletTypeText(choice)}
                isSelected={choice === type}
                onPress={() => change({ type: choice })}
              />
            </View>
          ))}
        </View>
      )}
      <WalletAmount
        label={t(isCreditCard(type) ? 'wallets.openingBalanceOwed' : 'wallets.openingBalance')}
        value={shownOpeningBalance}
        onChange={(next) => change({ shownOpeningBalance: next })}
      />
      {problems.amount && (
        <View style={styles.amountError}>
          <Notice kind="error" text={t('recordEntry.errorAmountLarge')} />
        </View>
      )}
      <View>
        <Linked>
          <TextField
            label={t('wallets.name')}
            icon="text"
            value={name}
            placeholder={t('wallets.namePlaceholder')}
            error={nameError(problems.name, name, otherNames)}
            onChangeText={(next) => change({ name: next })}
          />
        </Linked>
        {typeLook !== 'chips' && (
          <Linked>
            {typeLook === 'change' && isCreditCard(type) ? (
              <FixedType type={type} />
            ) : (
              <SelectField
                label={t('wallets.type')}
                icon="wallet"
                value={walletTypeText(type)}
                placeholder={t('wallets.typeTitle')}
                onPress={() => setOpenSheet('type')}
              />
            )}
          </Linked>
        )}
        <Linked isLast>
          <SelectField
            label={t('wallets.openingDate')}
            icon="calendar"
            tone="orange"
            value={formatDate(partsOf(openingDate), 'dayMonthYear')}
            placeholder={t('wallets.openingDate')}
            error={dateError(problems.date, latestDate, today)}
            onPress={() => setOpenSheet('date')}
          />
        </Linked>
      </View>
      <ChoiceSheet
        isOpen={openSheet === 'type'}
        title={t('wallets.typeTitle')}
        text={t('wallets.typeText')}
        closeLabel={t('common.close')}
        choices={TYPE_ORDER.map((choice) => ({
          value: choice,
          title: walletTypeText(choice),
          detail: t(TYPES[choice].text),
          icon: walletIcons[choice],
          tone: TYPES[choice].tone,
          disabledReason:
            typeLook === 'change' && isCreditCard(choice)
              ? t('wallets.typeCreditCardNew')
              : undefined,
        }))}
        selected={type}
        onSelect={(next) => change({ type: next })}
        onClose={() => setOpenSheet(undefined)}
      />
      <DatePicker
        isOpen={openSheet === 'date'}
        title={t('wallets.openingDate')}
        value={openingDate}
        today={today}
        onSelect={(next) => change({ openingDate: next })}
        onClose={() => setOpenSheet(undefined)}
      />
    </>
  );
}

function FixedType({ type }: { type: WalletType }) {
  const label = t('wallets.type');
  const name = walletTypeText(type);
  return (
    <FieldFrame label={label} icon="wallet" help={t('wallets.typeCreditCardFixed')}>
      <AppText variant="titleItem" accessibilityLabel={`${label}, ${name}`} style={styles.fixed}>
        {name}
      </AppText>
    </FieldFrame>
  );
}

function Linked({ isLast = false, children }: { isLast?: boolean; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View>
      <View
        style={[
          styles.link,
          isLast ? styles.lastLink : styles.fullLink,
          { backgroundColor: colors.track },
        ]}
      />
      {children}
    </View>
  );
}

function nameError(
  problem: InputProblems['name'],
  name: string,
  otherNames: readonly string[],
): string | undefined {
  switch (problem) {
    case 'empty':
      return t('wallets.nameEmpty');
    case 'too_long':
      return t('wallets.nameTooLong');
    case 'taken':
      return t('wallets.nameTaken', {
        name: otherNames.find((other) => isSameName(other, name)) ?? name.trim(),
      });
    default:
      return undefined;
  }
}

function dateError(problem: InputProblems['date'], latestDate: LocalDate | null, today: LocalDate) {
  if (latestDate) {
    return t('wallets.dateAfterFirstRecord', {
      date: formatDay(partsOf(latestDate), partsOf(today), 'dayMonth'),
    });
  }
  return problem && t('wallets.dateAfterToday');
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: gap.inline,
    paddingHorizontal: margin.button,
  },
  amountError: { paddingHorizontal: margin.button },
  chip: { flexGrow: 1, flexBasis: '45%' },
  wideChip: { flexBasis: '100%' },
  fixed: { paddingVertical: gap.stack },
  link: { position: 'absolute', top: 0, left: margin.row + TILE_CENTER - 1, width: 2 },
  fullLink: { bottom: 0 },
  lastLink: { height: gap.inline },
});
