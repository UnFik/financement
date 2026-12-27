import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { IconButtonProps } from '@/components/IconButton';
import { PageHeader } from '@/components/PageHeader';
import { t } from '@/i18n';
import { gap, inset, margin, useTheme } from '@/theme';

interface CategoryFrameProps {
  title: string;
  action?: IconButtonProps;
  children: ReactNode;
}

interface CategoryPageProps extends CategoryFrameProps {
  footer?: ReactNode;
}

const CONTENT_WIDTH = 600;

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

export function CategoryPage({ footer, children, ...frame }: CategoryPageProps) {
  return (
    <CategoryFrame {...frame}>
      <ScrollView
        contentContainerStyle={[categoryContent.content, styles.form]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
        {footer && <View style={styles.footer}>{footer}</View>}
      </ScrollView>
    </CategoryFrame>
  );
}

export const categoryContent = StyleSheet.create({
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: CONTENT_WIDTH,
    alignSelf: 'center',
    paddingVertical: inset.row,
  },
});

const styles = StyleSheet.create({
  page: { flex: 1 },
  form: { gap: inset.row },
  footer: { marginTop: 'auto', gap: gap.inline, paddingHorizontal: margin.button },
});
