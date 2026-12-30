import { useIsFocused, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AmountSheet } from '@/components/AmountSheet';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { errorTextsOf } from '@/components/entryErrors';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { OpeningBalanceQuestion } from '@/components/OpeningBalanceQuestion';
import { SelectField } from '@/components/SelectField';
import { Sheet } from '@/components/Sheet';
import type { Wallet } from '@/data/types';
import { formatMoney, type Money } from '@/domain/money';
import { InputError } from '@/domain/records/inputError';
import { OpeningDateError } from '@/domain/wallets/openingDateError';
import { useConfirmRoutinePeriod, useSkipRoutinePeriod } from '@/hooks/queries/useRoutines';
import { useArchivedWallets, useWallets } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { isPeriodGone, RoutineFailed } from './RoutineFailed';
import { dayText, type WaitingRow } from './routineViews';

interface ConfirmPeriodSheetProps extends WaitingRow {
  onRecorded: (amount: Money, destination: string) => void;
  onSkipped: () => void;
  onClose: () => void;
}

export function ConfirmPeriodSheet({
  type,
  period,
  onRecorded,
  onSkipped,
  onClose,
}: ConfirmPeriodSheetProps) {
  const router = useRouter();
  const isFocused = useIsFocused();
  const today = useToday();
  const { data: active = [] } = useWallets();
  const { data: archived = [] } = useArchivedWallets();
  const [typed, setTyped] = useState<Money>();
  const [isChoosingAmount, setChoosingAmount] = useState(false);
  const confirming = useConfirmRoutinePeriod();
  const skipping = useSkipRoutinePeriod();

  const amount = typed ?? period.amount;
  const ref = { routineId: period.routineId, key: period.key };
  const walletOf = (id: string | null) => [...active, ...archived].find((item) => item.id === id);
  const source = walletOf(period.walletId);
  const target = walletOf(period.toWalletId);
  const used = [source, target].filter((wallet): wallet is Wallet => wallet !== undefined);
  const isArchived = used.some((wallet) => wallet.isArchived);
  const openings = confirming.error instanceof OpeningDateError ? confirming.error.wallets : [];
  const failure = openings.length > 0 ? null : confirming.error;
  const problems = confirming.error instanceof InputError ? confirming.error.problems : {};
  const amountError =
    problems.amount === 'not_positive'
      ? t('routines.amountMissing')
      : errorTextsOf(problems, type).amount;
  const isBusy = confirming.isPending || skipping.isPending;

  const confirm = (movesOpeningBalance?: boolean) =>
    confirming.send(
      { ...ref, amount, movesOpeningBalance },
      { onSuccess: () => onRecorded(amount, (target ?? source)?.name ?? '') },
    );
  const skip = () => skipping.send(ref, { onSuccess: onSkipped });
  const closeFailure = (error: Error | null, reset: () => void) => () => {
    reset();
    if (isPeriodGone(error)) onClose();
  };

  const walletRow = (label: string, wallet: Wallet | undefined) => (
    <View>
      <ListRow title={label} detail={wallet?.name ?? ''} />
      {wallet?.isArchived && <Notice kind="error" text={t('routines.errorWalletArchived')} />}
    </View>
  );

  return (
    <>
      <Sheet
        isOpen={
          isFocused &&
          !isChoosingAmount &&
          openings.length === 0 &&
          (failure === null || failure instanceof InputError) &&
          skipping.error === null
        }
        onRequestClose={onClose}
        outside={{ label: t('common.close'), onPress: onClose }}
      >
        <View style={styles.texts}>
          <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
            {t('routines.confirmTitle', { name: period.name, date: dayText(period.date, today) })}
          </AppText>
          <AppText variant="detailMuted" color="muted" style={styles.center}>
            {t('routines.confirmText')}
          </AppText>
        </View>
        <SelectField
          label={t('routines.amount')}
          icon="cash"
          value={formatMoney(amount)}
          placeholder={t('routines.amountEmpty')}
          error={amountError}
          onPress={() => setChoosingAmount(true)}
        />
        {type === 'transfer' ? (
          <>
            {walletRow(t('routines.from'), source)}
            {walletRow(t('routines.to'), target)}
          </>
        ) : (
          walletRow(t('routines.to'), source)
        )}
        <View style={styles.buttons}>
          {isArchived ? (
            <Button label={t('routines.openWallets')} onPress={() => router.navigate('/wallets')} />
          ) : (
            <Button label={t('routines.confirm')} isBusy={isBusy} onPress={() => confirm()} />
          )}
          <Button label={t('routines.skip')} variant="second" isDisabled={isBusy} onPress={skip} />
          <Button label={t('common.cancel')} variant="text" onPress={onClose} />
        </View>
      </Sheet>
      <AmountSheet
        isOpen={isChoosingAmount}
        title={t('routines.amount')}
        value={amount}
        textsFor={() => [t('routines.amountFromSchedule', { amount: formatMoney(period.amount) })]}
        onClose={() => setChoosingAmount(false)}
        onSave={(value) => {
          confirming.reset();
          setTyped(value);
          setChoosingAmount(false);
        }}
      />
      <OpeningBalanceQuestion
        isOpen={openings.length > 0}
        wallets={openings.map(({ walletId, openingDate }) => ({
          name: walletOf(walletId)?.name ?? '',
          openingDate,
        }))}
        date={period.date}
        today={today}
        cancelLabel={t('common.cancel')}
        isBusy={confirming.isPending}
        onMove={() => confirm(true)}
        onChangeDate={confirming.reset}
        onClose={confirming.reset}
      />
      <RoutineFailed
        error={failure}
        onRetry={() => confirm()}
        onClose={closeFailure(failure, confirming.reset)}
      />
      <RoutineFailed
        error={skipping.error}
        onRetry={skip}
        onClose={closeFailure(skipping.error, skipping.reset)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: margin.button },
  center: { textAlign: 'center' },
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
