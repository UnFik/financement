import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { RecordDays } from '@/components/RecordDays';
import { periodOf } from '@/domain/period';
import { useRecords } from '@/hooks/queries/useRecords';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { fixedNames, START_DAY } from './recordFilter';

export function RecordsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const today = useToday();
  const records = useRecords({ period: periodOf(today, START_DAY) }, fixedNames());

  if (records.error) throw records.error;
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('recordHistory.title')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
        action={{
          icon: 'trash',
          label: t('recordHistory.trash'),
          onPress: () => router.push('/trash'),
        }}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        {records.data && (
          <RecordDays
            days={records.data.days}
            today={today}
            empty={
              <EmptyState
                picture="records"
                title={t('recordHistory.emptyTitle')}
                text={t('recordHistory.emptyText')}
                action={{
                  label: t('recordHistory.addRecord'),
                  onPress: () => router.push('/records/new'),
                }}
              />
            }
            onOpen={(id) => router.push({ pathname: '/records/[id]', params: { id } })}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
