import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormScroll } from '@/components/FormScroll';
import { PageHeader } from '@/components/PageHeader';
import type { ScrollReason } from '@/hooks/useFormScroll';
import { t } from '@/i18n';
import { contentWidth, inset, useTheme } from '@/theme';

interface ChangePageProps {
  reason?: ScrollReason;
  children: ReactNode;
}

export function ChangePage({ reason, children }: ChangePageProps) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('recordHistory.change')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        <FormScroll reason={reason} contentContainerStyle={styles.content}>
          {children}
        </FormScroll>
      </KeyboardAvoidingView>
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
    gap: inset.row,
    paddingVertical: inset.row,
  },
});
