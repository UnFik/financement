import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { SaveFailed } from '@/components/SaveFailed';
import type { ReminderSettings } from '@/data/reminders/reminderSettings';
import { useReminderSettings, useSaveReminderSettings } from '@/hooks/useReminders';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { LockedScreenExample } from './LockedScreenExample';
import { ReminderSwitch } from './ReminderSwitch';

export function NotificationsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data, error } = useReminderSettings();
  if (error) throw error;

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('settings.notifications')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      {data && <ReminderForm settings={data} />}
    </SafeAreaView>
  );
}

function ReminderForm({ settings }: { settings: ReminderSettings }) {
  const router = useRouter();
  const today = useToday();
  const [isOn, setOn] = useState(settings.isOn);
  const saving = useSaveReminderSettings();
  const isRefused = settings.isAvailable && !settings.isAllowed;
  const save = () => saving.send(isOn, { onSuccess: () => router.back() });
  const change = (next: boolean) => {
    saving.reset();
    setOn(next);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {isRefused && (
        <Notice
          kind="warning"
          icon="bellOff"
          title={t('reminders.offTitle')}
          text={t('reminders.offText')}
        />
      )}
      <ReminderSwitch
        title={t('reminders.bills')}
        detail={t(!isOn ? 'reminders.off' : isRefused ? 'reminders.waiting' : 'reminders.on')}
        isOn={isOn}
        onChange={change}
      />
      {!isOn && (
        <AppText variant="detailCaption" color="muted" style={styles.note}>
          {t('reminders.offNote')}
        </AppText>
      )}
      <AppText variant="bodyHeading" accessibilityRole="header" style={styles.note}>
        {t('reminders.example')}
      </AppText>
      <LockedScreenExample date={today} />
      <AppText variant="detailCaption" color="muted" style={styles.note}>
        {t('reminders.privacy')}
      </AppText>
      <View style={styles.buttons}>
        {isRefused && isOn === settings.isOn ? (
          <Button label={t('reminders.openSettings')} onPress={() => void Linking.openSettings()} />
        ) : (
          <Button label={t('common.save')} isBusy={saving.isPending} onPress={save} />
        )}
      </View>
      <SaveFailed error={saving.error} onRetry={save} onClose={saving.reset} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    gap: gap.stack,
    paddingVertical: inset.row,
  },
  note: { paddingHorizontal: margin.row },
  buttons: { marginTop: 'auto', paddingHorizontal: margin.button },
});
