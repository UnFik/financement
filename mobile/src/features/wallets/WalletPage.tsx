import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PageHeader } from '@/components/PageHeader';
import { t } from '@/i18n';
import { gap, inset, margin, useTheme } from '@/theme';

interface WalletPageProps {
  title: string;
  footer?: ReactNode;
  children: ReactNode;
}

const CONTENT_WIDTH = 600;

export function WalletPage({ title, footer, children }: WalletPageProps) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader title={title} back={{ label: t('common.back'), onPress: () => router.back() }} />
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
          {footer && <View style={styles.footer}>{footer}</View>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: CONTENT_WIDTH,
    alignSelf: 'center',
    gap: inset.row,
    paddingVertical: inset.row,
  },
  footer: { marginTop: 'auto', gap: gap.inline, paddingHorizontal: margin.button },
});
