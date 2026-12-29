import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivatedWallets, activatedParams } from '@/components/ActivatedWallets';
import { BudgetWarnings, warnedParams } from '@/components/BudgetWarnings';
import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { SaveFailed } from '@/components/SaveFailed';
import { useDeletedRecords, useRestoreRecord } from '@/hooks/queries/useRecords';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { TrashRow } from './TrashRow';

export function TrashScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: records, error } = useDeletedRecords();
  const { mutate, reset, isPending, variables, error: restoreError } = useRestoreRecord();
  const today = useToday();
  if (error) throw error;
  const restore = (id: string) =>
    mutate(id, {
      onSuccess: ({ activated, warnings }) =>
        router.dismissTo({
          pathname: '/records',
          params: { ...activatedParams(activated), ...warnedParams(warnings) },
        }),
    });
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('trash.title')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      {records && (
        <FlatList
          data={records}
          keyExtractor={({ record }) => record.id}
          renderItem={({ item }) => (
            <TrashRow
              deleted={item}
              today={today}
              isDisabled={isPending}
              onRestore={() => restore(item.record.id)}
            />
          )}
          ListHeaderComponent={
            <View style={styles.header}>
              <ActivatedWallets />
              <BudgetWarnings />
              {records.length > 0 && (
                <AppText variant="detailMuted" color="muted" style={styles.text}>
                  {t('trash.text')}
                </AppText>
              )}
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              picture="trash"
              title={t('trash.emptyTitle')}
              text={t('trash.emptyText')}
              action={{
                label: t('recordHistory.openList'),
                onPress: () => router.dismissTo('/records'),
              }}
            />
          }
          contentContainerStyle={styles.content}
        />
      )}
      <SaveFailed
        error={restoreError}
        onRetry={() => variables && restore(variables)}
        onClose={reset}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    paddingBottom: inset.page,
  },
  header: { gap: gap.stack, paddingTop: gap.stack },
  text: { paddingHorizontal: margin.button },
});
