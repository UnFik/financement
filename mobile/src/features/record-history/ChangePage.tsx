import { useRouter } from 'expo-router';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PageHeader } from '@/components/PageHeader';
import { t } from '@/i18n';
import { inset, useTheme } from '@/theme';

export type PageScroll = ComponentRef<typeof ScrollView>;

interface ChangePageProps {
  scrollRef?: Ref<PageScroll>;
  children: ReactNode;
}

const CONTENT_WIDTH = 600;

export function ChangePage({ scrollRef, children }: ChangePageProps) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('recordHistory.change')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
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
    maxWidth: CONTENT_WIDTH,
    gap: inset.row,
    paddingVertical: inset.row,
  },
});
