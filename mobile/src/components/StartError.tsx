import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import type { AppStart } from '@/hooks/useAppStart';
import { t } from '@/i18n';
import { gap, inset, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { ConfirmSheet } from './ConfirmSheet';

type FailedStart = Extract<AppStart, { status: 'failed' }>;

const OTHER = { title: 'start.otherTitle', text: 'start.otherText' } as const;

const MESSAGES = {
  database_unreadable: { title: 'start.unreadableTitle', text: 'start.unreadableText' },
  database_newer: { title: 'start.newerTitle', text: 'start.newerText' },
  encryption_missing: { title: 'start.encryptionTitle', text: 'start.encryptionText' },
} as const;

const messageOf = (code: FailedStart['code']) =>
  code in MESSAGES ? MESSAGES[code as keyof typeof MESSAGES] : OTHER;

export function StartError({ code, isBusy, retry, startNew }: FailedStart) {
  const { colors } = useTheme();
  const [isAsking, setIsAsking] = useState(false);
  const message = messageOf(code);
  useAnnouncement(t(message.text), { saysFirst: true });

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="titleSection" accessibilityRole="header">
          {t(message.title)}
        </AppText>
        <AppText color="muted" accessibilityLiveRegion="polite">
          {t(message.text)}
        </AppText>
        <Button label={t('start.retry')} isBusy={isBusy && !isAsking} onPress={retry} />
        {code === 'database_unreadable' && (
          <Button
            variant="second"
            label={t('start.startNew')}
            isDisabled={isBusy}
            onPress={() => setIsAsking(true)}
          />
        )}
      </ScrollView>
      <ConfirmSheet
        isOpen={isAsking}
        icon="warning"
        question={t('start.confirmTitle')}
        effect={t('start.confirmText')}
        confirmLabel={t('start.startNew')}
        cancelLabel={t('common.cancel')}
        isDanger
        isBusy={isBusy}
        onConfirm={startNew}
        onCancel={() => setIsAsking(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', gap: gap.stack, padding: inset.page },
});
