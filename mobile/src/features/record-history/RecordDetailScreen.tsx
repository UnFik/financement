import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { activatedParams } from '@/components/ActivatedWallets';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { SaveFailed } from '@/components/SaveFailed';
import { useDeleteRecord, useRecord } from '@/hooks/queries/useRecords';
import { t } from '@/i18n';
import { inset, margin, useTheme } from '@/theme';
import { deleteQuestion } from './deleteQuestion';
import { DetailReceipt } from './DetailReceipt';
import { recordDetail } from './recordDetail';

const CONTENT_WIDTH = 480;

export function RecordDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const { data: record, error } = useRecord(id);
  const deletion = useDeleteRecord();
  const [isAsking, setIsAsking] = useState(false);

  if (error) throw error;
  if (record === undefined || (record === null && deletion.isSuccess)) return null;
  if (record?.kind === 'fee') {
    return <Redirect href={{ pathname: '/records/[id]', params: { id: record.transferId } }} />;
  }
  const detail = record && recordDetail(record);
  const remove = () =>
    deletion.mutate(id, {
      onSuccess: (wallets) =>
        router.replace({ pathname: '/trash', params: activatedParams(wallets) }),
      onError: () => setIsAsking(false),
    });
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('recordHistory.detailTitle')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
        action={
          record
            ? {
                icon: 'delete',
                color: 'alert',
                label: t('recordHistory.delete'),
                onPress: () => setIsAsking(true),
              }
            : undefined
        }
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
      {record && (
        <ConfirmSheet
          isOpen={isAsking}
          icon="delete"
          {...deleteQuestion(record)}
          confirmLabel={t('common.delete')}
          cancelLabel={t('common.cancel')}
          isDanger
          isBusy={deletion.isPending}
          onConfirm={remove}
          onCancel={() => setIsAsking(false)}
        />
      )}
      <SaveFailed error={deletion.error} onRetry={remove} onClose={deletion.reset} />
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
