import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AppStart } from '@/hooks/useAppStart';
import { t } from '@/i18n';
import { gap, inset, radius, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';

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
  const message = isAsking
    ? ({ title: 'start.confirmTitle', text: 'start.confirmText' } as const)
    : messageOf(code);

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="titleSection" accessibilityRole="header">
          {t(message.title)}
        </AppText>
        <AppText color="muted" accessibilityLiveRegion="polite">
          {t(message.text)}
        </AppText>
        {isAsking ? (
          <>
            <StartButton label={t('start.confirm')} isBusy={isBusy} onPress={startNew} isMain />
            <StartButton
              label={t('common.cancel')}
              isBusy={isBusy}
              onPress={() => setIsAsking(false)}
            />
          </>
        ) : (
          <>
            <StartButton label={t('start.retry')} isBusy={isBusy} onPress={retry} isMain />
            {code === 'database_unreadable' && (
              <StartButton
                label={t('start.startNew')}
                isBusy={isBusy}
                onPress={() => setIsAsking(true)}
              />
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

interface StartButtonProps {
  label: string;
  isBusy: boolean;
  isMain?: boolean;
  onPress: () => void;
}

function StartButton({ label, isBusy, isMain = false, onPress }: StartButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: isBusy, disabled: isBusy }}
      disabled={isBusy}
      onPress={onPress}
      style={[styles.button, { backgroundColor: isMain ? colors.primary : colors.key }]}
    >
      <AppText variant="bodyStrong" color={isMain ? 'onPrimary' : 'ink'}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', gap: gap.stack, padding: inset.page },
  button: {
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.choice,
    paddingHorizontal: inset.page,
    paddingVertical: gap.stack,
  },
});
