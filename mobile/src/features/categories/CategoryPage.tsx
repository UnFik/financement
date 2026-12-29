import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { IconButtonProps } from '@/components/IconButton';
import { FormScroll } from '@/components/FormScroll';
import { PageHeader } from '@/components/PageHeader';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';

interface CategoryFrameProps {
  title: string;
  action?: IconButtonProps;
  children: ReactNode;
}

interface CategoryPageProps extends CategoryFrameProps {
  error?: Error | null;
  footer?: ReactNode;
}

export function CategoryFrame({ title, action, children }: CategoryFrameProps) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={title}
        back={{ label: t('common.back'), onPress: () => router.back() }}
        action={action}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function CategoryPage({ error, footer, children, ...frame }: CategoryPageProps) {
  return (
    <CategoryFrame {...frame}>
      <FormScroll reason={error} contentContainerStyle={[categoryContent.content, styles.form]}>
        {children}
        {footer && <View style={styles.footer}>{footer}</View>}
      </FormScroll>
    </CategoryFrame>
  );
}

export const categoryContent = StyleSheet.create({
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
  form: { gap: inset.row },
  footer: { marginTop: 'auto', gap: gap.inline, paddingHorizontal: margin.button },
});
