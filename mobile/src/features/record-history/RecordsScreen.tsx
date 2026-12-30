import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivatedWallets } from '@/components/ActivatedWallets';
import { BudgetWarnings } from '@/components/BudgetWarnings';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { DayHeading, RecordDays } from '@/components/RecordDays';
import { SearchField } from '@/components/SearchField';
import type { StartDayHistory } from '@/domain/period';
import { useHasRecords, useRecords } from '@/hooks/queries/useRecords';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { useToday } from '@/hooks/useToday';
import { useStartDayHistory } from '@/hooks/queries/useStartDay';
import { useWaiting } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { gap, margin, useTheme } from '@/theme';
import { RecordFilters } from './RecordFilters';
import {
  countTransactions,
  fixedNames,
  hasFilter,
  noFilters,
  toRecordFilter,
} from './recordFilter';
import { useBillPayments } from './useBillPayments';

export function RecordsScreen() {
  const { data: history, error } = useStartDayHistory();
  if (error) throw error;
  return history ? <Records history={history} /> : null;
}

function Records({ history }: { history: StartDayHistory }) {
  const { colors } = useTheme();
  const router = useRouter();
  const waiting = useWaiting('record');
  const today = useToday();
  const payments = useBillPayments();
  const [filters, setFilters] = useState(noFilters);
  const { data, error, isPlaceholderData } = useRecords(
    toRecordFilter(filters, today, history),
    fixedNames(),
  );
  const hasRecords = useHasRecords();

  const isFiltered = hasFilter(filters);
  const count = data ? countTransactions(data) : 0;
  const result =
    count === 0 ? t('recordHistory.noResult') : t('recordHistory.resultCount', { count });
  useAnnouncement(isFiltered && !isPlaceholderData ? result : undefined);

  const failure = error ?? hasRecords.error;
  if (failure) throw failure;
  const clear = { label: t('recordHistory.clearFilters'), onPress: () => setFilters(noFilters) };
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('recordHistory.title')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
        action={{
          icon: 'trash',
          label: t('recordHistory.trash'),
          onPress: () => router.navigate('/trash'),
        }}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        {data && (
          <RecordDays
            days={data.days}
            today={today}
            payments={payments}
            waiting={waiting}
            header={
              <View style={styles.filters}>
                <ActivatedWallets />
                <BudgetWarnings />
                <SearchField
                  label={t('recordHistory.search')}
                  value={filters.search}
                  onChange={(search) => setFilters({ ...filters, search })}
                />
                <RecordFilters
                  filters={filters}
                  today={today}
                  history={history}
                  onChange={setFilters}
                />
                {isFiltered && count > 0 && (
                  <View accessibilityLiveRegion="polite">
                    <DayHeading title={result} total={data.total} />
                  </View>
                )}
              </View>
            }
            empty={
              isPlaceholderData ? undefined : isFiltered ? (
                <EmptyState
                  picture="search"
                  title={t('recordHistory.noResult')}
                  text={t('recordHistory.noResultText')}
                  action={clear}
                />
              ) : hasRecords.data === undefined ? undefined : (
                <EmptyState
                  picture="records"
                  {...(hasRecords.data
                    ? { title: t('recordHistory.emptyMonth') }
                    : {
                        title: t('recordHistory.emptyTitle'),
                        text: t('recordHistory.emptyText'),
                      })}
                  action={{
                    label: t('recordHistory.addRecord'),
                    onPress: () => router.navigate('/records/new'),
                  }}
                />
              )
            }
            footer={
              isFiltered && count > 0 ? (
                <View style={styles.clear}>
                  <Button {...clear} variant="text" />
                </View>
              ) : undefined
            }
            onOpen={(id) => router.navigate({ pathname: '/records/[id]', params: { id } })}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  filters: { gap: gap.stack, paddingTop: gap.stack },
  clear: { paddingHorizontal: margin.button, paddingTop: gap.stack },
});
