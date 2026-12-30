import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { periodLabel } from '@/components/periodNames';
import { warnedParams } from '@/components/BudgetWarnings';
import { Button } from '@/components/Button';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { ChoiceSheet } from '@/components/ChoiceSheet';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { SaveFailed } from '@/components/SaveFailed';
import { SelectField } from '@/components/SelectField';
import { WalletAmount } from '@/components/WalletAmount';
import type { NewWarning } from '@/data/types';
import { addMoney, money, sumMoney, zeroMoney, type Money } from '@/domain/money';
import { InputError } from '@/domain/records/inputError';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import {
  useBudgetRecords,
  useCopyLimits,
  useCopyOffer,
  useDeleteLimit,
  usePeriodBudgets,
  useSaveLimit,
} from '@/hooks/queries/useBudgets';
import { useCategories } from '@/hooks/queries/useCategories';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { AdditionCard } from './AdditionCard';
import { CopySheet } from './CopySheet';
import { periodParam } from './periodParam';
import { SpentCard, SpentWithoutLimit } from './SpentCard';

type Panel = 'category' | 'period' | 'copy' | 'delete';

export function LimitScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ period?: string; category?: string }>();
  const [periodStart, setPeriodStart] = useState(periodParam(params.period));
  const [categoryId, setCategoryId] = useState(params.category ?? null);
  const [typed, setTyped] = useState<Money | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);

  const budgets = usePeriodBudgets(periodStart);
  const categories = useCategories();
  const data = budgets.data;
  const records = useBudgetRecords(categoryId, data?.period.start);
  const offer = useCopyOffer(data?.canChange ? data.period.start : null);
  const saving = useSaveLimit();
  const copying = useCopyLimits();
  const removing = useDeleteLimit();
  const failed = budgets.error ?? categories.error ?? records.error ?? offer.error;
  if (failed) throw failed;
  if (data && !data.canChange) return <Redirect href="/budgets" />;

  const shown = data?.budgets.find(({ category }) => category.id === categoryId);
  const active = categories.data?.expense ?? [];
  const category = shown?.category ?? active.find(({ id }) => id === categoryId);
  const own = shown && shown.rule.typed !== null ? shown : undefined;
  const amount = typed ?? (own ? addMoney(own.typed, own.rule.moved) : zeroMoney);
  const used = sumMoney([
    ...(records.data?.records ?? [])
      .filter(({ isCounted }) => isCounted)
      .map(({ shownAmount }) => shownAmount),
    ...(records.data?.refunds ?? []).map(({ shownAmount }) => shownAmount),
  ]);
  const spent = money(-used.amount);
  const billed = sumMoney(
    (shown?.dues ?? []).flatMap((due) => (due.addsToLimit && due.amount ? [due.amount] : [])),
  );
  const isAddition = billed.amount > 0;
  const problems = saving.error instanceof InputError ? saving.error.problems : {};
  const title = t(own ? 'budgets.edit' : 'budgets.add');
  const icon = category && isCategoryIconName(category.icon) ? category.icon : 'category';

  const finish = (done: 'saved' | 'copied', warnings: readonly NewWarning[]) =>
    router.dismissTo({
      pathname: '/budgets',
      params: { period: data?.period.start, done, ...warnedParams(warnings) },
    });
  const save = () => {
    if (!data) return;
    saving.send(
      { categoryId, periodStart: data.period.start, amount },
      { onSuccess: (warnings) => finish('saved', warnings) },
    );
  };
  const copy = () => {
    if (!data) return;
    copying.send(data.period.start, {
      onSuccess: (warnings) => {
        setPanel(null);
        finish('copied', warnings);
      },
    });
  };

  const remove = () => {
    if (!data || !category) return;
    removing.send(
      { categoryId: category.id, periodStart: data.period.start },
      {
        onSuccess: () => {
          setPanel(null);
          router.dismissTo({
            pathname: '/budgets',
            params: { period: data.period.start, done: 'removed', removed: category.id },
          });
        },
      },
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <PageHeader title={title} back={{ label: t('common.back'), onPress: () => router.back() }} />
      {data && categories.data && (
        <ScrollView
          style={styles.page}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <WalletAmount
            label={t(isAddition ? 'budgets.additionLabel' : 'budgets.amountLabel')}
            value={amount}
            onChange={setTyped}
          />
          {problems.amount && <Notice kind="error" text={t('budgets.amountMissing')} />}
          <View>
            <SelectField
              label={t('budgets.categoryLabel')}
              icon={icon}
              tone={categoryIconTones[icon]}
              value={category && nameOfCategory(category)}
              placeholder={t('budgets.choosePlaceholder')}
              error={problems.category ? t('budgets.categoryMissing') : undefined}
              onPress={() => setPanel('category')}
            />
            <SelectField
              label={t('budgets.periodLabel')}
              icon="calendar"
              value={periodLabel(data.period)}
              placeholder={t('budgets.periodLabel')}
              onPress={() => setPanel('period')}
            />
          </View>
          {own && !params.category && category && (
            <Notice text={t('budgets.alreadyLimited', { name: nameOfCategory(category) })} />
          )}
          {isAddition ? (
            <AdditionCard billed={billed} added={amount} />
          ) : shown ? (
            <SpentCard use={shown.use} />
          ) : (
            spent.amount > 0 && <SpentWithoutLimit used={spent} />
          )}
          <View style={styles.buttons}>
            <Button label={t('budgets.save')} isBusy={saving.isPending} onPress={save} />
            {offer.data && (
              <Button label={t('budgets.copy')} variant="second" onPress={() => setPanel('copy')} />
            )}
            {own && (
              <Button
                label={t('budgets.remove')}
                variant="text"
                onPress={() => setPanel('delete')}
              />
            )}
          </View>
        </ScrollView>
      )}
      {data && (
        <>
          <ChoiceSheet
            isOpen={panel === 'category'}
            title={t('budgets.categoryLabel')}
            closeLabel={t('common.close')}
            onClose={() => setPanel(null)}
            selected={categoryId ?? undefined}
            choices={active.map((option) => {
              const optionIcon = isCategoryIconName(option.icon) ? option.icon : 'category';
              return {
                value: option.id,
                title: nameOfCategory(option),
                icon: optionIcon,
                tone: categoryIconTones[optionIcon],
              };
            })}
            onSelect={(next) => {
              setPanel(null);
              setCategoryId(next);
              setTyped(null);
              saving.reset();
            }}
          />
          <ChoiceSheet
            isOpen={panel === 'period'}
            title={t('budgets.periodLabel')}
            closeLabel={t('common.close')}
            onClose={() => setPanel(null)}
            selected={data.period.start}
            choices={[data.current, data.next].map((period) => ({
              value: period.start,
              title: periodLabel(period),
            }))}
            onSelect={(next) => {
              setPanel(null);
              setPeriodStart(next);
              setTyped(null);
            }}
          />
        </>
      )}
      {offer.data && (
        <CopySheet
          isOpen={panel === 'copy'}
          offer={offer.data}
          isBusy={copying.isPending}
          onConfirm={copy}
          onClose={() => setPanel(null)}
        />
      )}
      {data && category && (
        <ConfirmSheet
          isOpen={panel === 'delete' && !removing.error}
          icon="trash"
          question={t('budgets.removeQuestion', { name: nameOfCategory(category) })}
          effect={t('budgets.removeEffect', { period: periodLabel(data.period) })}
          confirmLabel={t('budgets.remove')}
          cancelLabel={t('common.cancel')}
          isDanger
          isBusy={removing.isPending}
          onConfirm={remove}
          onCancel={() => setPanel(null)}
        />
      )}
      <SaveFailed error={removing.error} onRetry={remove} onClose={removing.reset} />
      <SaveFailed error={saving.error} onRetry={save} onClose={saving.reset} />
      <SaveFailed error={copying.error} onRetry={copy} onClose={copying.reset} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    gap: gap.stack,
    paddingBottom: inset.page,
  },
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
