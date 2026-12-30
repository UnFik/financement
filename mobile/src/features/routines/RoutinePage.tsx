import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormScroll } from '@/components/FormScroll';
import { PageHeader } from '@/components/PageHeader';
import { t } from '@/i18n';
import { contentWidth, gap, inset, useTheme } from '@/theme';

interface RoutinePageProps {
  title: string;
  problem?: Error | null;
  children: ReactNode;
}

export function RoutinePage({ title, problem, children }: RoutinePageProps) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <PageHeader title={title} back={{ label: t('common.back'), onPress: () => router.back() }} />
      <FormScroll reason={problem} style={styles.page} contentContainerStyle={styles.content}>
        {children}
      </FormScroll>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    gap: gap.stack,
    paddingBottom: inset.page,
  },
});
