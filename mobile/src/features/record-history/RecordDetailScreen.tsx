import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { useRecord } from '@/hooks/queries/useRecords';
import { t } from '@/i18n';
import { inset, margin, useTheme } from '@/theme';
import { DetailReceipt } from './DetailReceipt';
import { recordDetail } from './recordDetail';

const CONTENT_WIDTH = 480;

export function RecordDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const { data: record, error } = useRecord(id);

  if (error) throw error;
  if (record === undefined) return null;
  if (record?.kind === 'fee') {
    return <Redirect href={{ pathname: '/records/[id]', params: { id: record.transferId } }} />;
  }
  const detail = record && recordDetail(record);
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('recordHistory.detailTitle')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {detail ? (
          <>
            <DetailReceipt record={record} detail={detail} />
            {detail.note && (
              <AppText variant="detailCaption" color="muted" style={styles.note}>
                {detail.note}
              </AppText>
            )}
            <View style={styles.footer}>
              {record.kind === 'adjustment' ? (
                <Button
                  label={t('recordHistory.adjustAgain')}
                  onPress={() =>
                    router.push({
                      pathname: '/wallets/[id]/adjust',
                      params: { id: record.wallet.id },
                    })
                  }
                />
              ) : (
                <Button
                  label={t('recordHistory.change')}
                  onPress={() => router.push({ pathname: '/records/[id]/edit', params: { id } })}
                />
              )}
            </View>
          </>
        ) : (
          <EmptyState
            picture="search"
            title={t('recordEntry.savedMissing')}
            text={t('recordEntry.savedMissingText')}
            action={{
              label: t('recordHistory.openList'),
              onPress: () => router.dismissTo('/records'),
            }}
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
    maxWidth: CONTENT_WIDTH,
    gap: margin.button,
    paddingHorizontal: margin.button,
    paddingVertical: inset.row,
  },
  note: { textAlign: 'center' },
  footer: { marginTop: 'auto' },
});
