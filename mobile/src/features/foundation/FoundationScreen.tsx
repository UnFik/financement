import { useQuery } from '@tanstack/react-query';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { TestNotice } from '@/components/TestNotice';
import { todayOf } from '@/data/context';
import { readVersion } from '@/data/migrations/runMigrations';
import { partsOf } from '@/domain/localDate';
import { formatMoney, rupiah } from '@/domain/money';
import { useData } from '@/hooks/DataProvider';
import { formatDate, t } from '@/i18n';
import { gap, inset, useTheme } from '@/theme';

const sampleAmount = rupiah(25_500);

export function FoundationScreen() {
  const { colors } = useTheme();
  const context = useData();
  const { data: version } = useQuery({
    queryKey: ['foundation', 'version'],
    queryFn: () => readVersion(context.database),
  });

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="titlePage" accessibilityRole="header">
          {t('foundation.title')}
        </AppText>
        <AppText variant="amountTotal">{formatMoney(sampleAmount)}</AppText>
        <AppText>{formatDate(partsOf(todayOf(context)), 'weekdayYear')}</AppText>
        <TestNotice />
        {version !== undefined && (
          <AppText color="muted">{t('foundation.version', { version })}</AppText>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', gap: gap.stack, padding: inset.page },
});
