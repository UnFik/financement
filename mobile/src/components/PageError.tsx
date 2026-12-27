import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { t } from '@/i18n';
import { gap, inset, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';

interface PageErrorProps {
  retry: () => void;
}

export function PageError({ retry }: PageErrorProps) {
  const { colors } = useTheme();
  const text = t('common.errorText');
  useAnnouncement(text, { saysFirst: true });
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="titleSection" accessibilityRole="header">
          {t('common.errorTitle')}
        </AppText>
        <AppText color="muted" accessibilityLiveRegion="polite">
          {text}
        </AppText>
        <Button label={t('common.retry')} onPress={retry} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', gap: gap.stack, padding: inset.page },
});
