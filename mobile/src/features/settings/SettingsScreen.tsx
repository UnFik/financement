import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import type { IconName } from '@/components/Icon';
import type { IconTone } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { PageHeader } from '@/components/PageHeader';
import { TestNotice } from '@/components/TestNotice';
import { useCategories } from '@/hooks/queries/useCategories';
import { t } from '@/i18n';
import { gap, inset, margin, radius, useTheme } from '@/theme';

const CONTENT_WIDTH = 600;

type LaterRow =
  | 'aiFeatures'
  | 'dataInfo'
  | 'import'
  | 'notifications'
  | 'receiptPhotos'
  | 'recurring'
  | 'security'
  | 'startDay';

export function SettingsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: categories } = useCategories();

  const later = (part: LaterRow, icon: IconName, tone: IconTone) => (
    <ListRow
      title={t(`settings.${part}`)}
      detail={t('settings.laterStage')}
      icon={icon}
      tone={tone}
      hasArrow
      onPress={() => router.push(`/later/${part}`)}
    />
  );

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('settings.title')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.account, { backgroundColor: colors.surface }]}>
          <ListRow
            title={t('settings.account')}
            detail={t('settings.accountText')}
            icon="profile"
            hasArrow
            onPress={() => router.push('/later/account')}
          />
        </View>
        <TestNotice />
        <Group title={t('settings.groupRecords')}>
          {later('startDay', 'calendar', 'lilac')}
          {later('notifications', 'phone', 'lilac')}
          <ListRow
            title={t('settings.categories')}
            detail={
              categories &&
              t('settings.activeCategories', {
                count: categories.expense.length + categories.income.length,
              })
            }
            icon="category"
            hasArrow
            onPress={() => router.push('/categories')}
          />
          {later('recurring', 'clock', 'orange')}
          {later('import', 'income', 'mint')}
        </Group>
        <Group title={t('settings.groupPhotos')}>
          {later('aiFeatures', 'star', 'lilac')}
          {later('receiptPhotos', 'camera', 'lilac')}
        </Group>
        <Group title={t('settings.groupData')}>
          {later('security', 'profile', 'orange')}
          {later('dataInfo', 'records', 'mint')}
        </Group>
      </ScrollView>
    </SafeAreaView>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <AppText variant="bodyHeading" accessibilityRole="header" style={styles.heading}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: CONTENT_WIDTH,
    alignSelf: 'center',
    gap: gap.stack,
    paddingVertical: inset.row,
  },
  account: { borderRadius: radius.card, marginHorizontal: margin.card },
  heading: { paddingHorizontal: margin.row, paddingVertical: gap.inline },
});
