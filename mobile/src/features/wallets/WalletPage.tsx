import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormScroll } from '@/components/FormScroll';
import { PageHeader } from '@/components/PageHeader';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';

interface WalletFrameProps {
  title: string;
  children: ReactNode;
}

interface WalletPageProps extends WalletFrameProps {
  error?: Error | null;
  footer?: ReactNode;
}

export function WalletFrame({ title, children }: WalletFrameProps) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader title={title} back={{ label: t('common.back'), onPress: () => router.back() }} />
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function WalletPage({ error, footer, children, ...frame }: WalletPageProps) {
  return (
    <WalletFrame {...frame}>
      <FormScroll reason={error} contentContainerStyle={[walletContent.content, styles.sections]}>
        {children}
        {footer && <View style={styles.footer}>{footer}</View>}
      </FormScroll>
    </WalletFrame>
  );
}

export const walletContent = StyleSheet.create({
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    paddingVertical: inset.row,
  },
});

const styles = StyleSheet.create({
  page: { flex: 1 },
  sections: { gap: inset.row },
  footer: { marginTop: 'auto', gap: gap.inline, paddingHorizontal: margin.button },
});
