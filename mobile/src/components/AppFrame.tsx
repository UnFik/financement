import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DataProvider } from '@/hooks/DataProvider';
import { useAppStart } from '@/hooks/useAppStart';
import { t } from '@/i18n';
import { gap, inset, useTheme } from '@/theme';
import { AppText } from './AppText';
import { StartError } from './StartError';

export function AppFrame({ children }: PropsWithChildren) {
  const { colors } = useTheme();
  const start = useAppStart();
  if (start.status === 'loading') return null;
  if (start.status === 'failed') return <StartError {...start} />;
  return (
    <DataProvider context={start.data.context}>
      <View style={styles.fill}>{children}</View>
      {!start.data.isEncrypted && (
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.warm }}>
          <AppText variant="detailCaption" color="late" style={styles.notice}>
            {t('start.sampleNotice')}
          </AppText>
        </SafeAreaView>
      )}
    </DataProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  notice: { paddingHorizontal: inset.page, paddingVertical: gap.inline, textAlign: 'center' },
});
