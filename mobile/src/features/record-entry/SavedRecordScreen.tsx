import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmountLine } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { BudgetWarnings } from '@/components/BudgetWarnings';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { Receipt } from '@/components/Receipt';
import { formatMoney } from '@/domain/money';
import { useRecord } from '@/hooks/queries/useRecords';
import { t } from '@/i18n';
import { contentWidth, inset, margin, radius, useTheme } from '@/theme';
import { savedRecordView } from './savedRecord';

export function SavedRecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const { data: record, error } = useRecord(id);
  const finish = () => router.dismissTo('/');

  if (error) throw error;
  if (record === undefined) return null;
  const entry = record && 'name' in record ? record : null;
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t(entry ? 'recordEntry.savedTitle' : 'recordEntry.savedMissingTitle')}
        back={{ label: t('common.back'), onPress: finish }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {entry ? (
          <>
            <BudgetWarnings />
            <View style={[styles.confirmation, { backgroundColor: colors.primary }]}>
              <AppText variant="detailCaption" color="onPrimary">
                {t('recordEntry.savedOnce')}
              </AppText>
              <AmountLine
                before={entry.name}
                amount={formatMoney(entry.amount)}
                variant="bodyStrong"
                color="onPrimary"
              />
            </View>
            <Receipt
              record={entry}
              {...savedRecordView(entry)}
              open={{
                hint: t('recordEntry.savedOpen'),
                onPress: () => router.navigate({ pathname: '/records/[id]', params: { id } }),
              }}
            />
            <View style={styles.footer}>
              <Button label={t('recordEntry.savedDone')} onPress={finish} />
            </View>
          </>
        ) : (
          <EmptyState
            picture="search"
            title={t('recordEntry.savedMissing')}
            text={t('recordEntry.savedMissingText')}
            action={{ label: t('recordEntry.savedDone'), onPress: finish }}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: contentWidth,
    gap: margin.button,
    paddingHorizontal: margin.button,
    paddingVertical: inset.row,
  },
  confirmation: { borderRadius: radius.card, padding: margin.card },
  footer: { marginTop: 'auto' },
});
