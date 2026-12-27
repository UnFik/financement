import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { useData } from '@/hooks/DataProvider';
import { useSkipIntroduction } from '@/hooks/queries/useIntroduction';
import { t } from '@/i18n';
import { gap, inset, margin, touchTarget, useTheme } from '@/theme';

interface IntroductionStepProps {
  step: 1 | 2 | 3;
  title: string;
  picture?: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

const STEPS = [1, 2, 3] as const;
const CONTENT_WIDTH = 480;
const PICTURE_RADIUS = 36;

export function IntroductionStep({
  step,
  title,
  picture,
  footer,
  children,
}: IntroductionStepProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const top = colors[picture ? 'tint' : 'canvas'];
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <SafeAreaView edges={['top']} style={{ backgroundColor: top }}>
        <View style={styles.header}>
          <View style={styles.side}>
            {step > 1 && (
              <IconButton icon="back" label={t('common.back')} onPress={() => router.back()} />
            )}
          </View>
          <Progress step={step} />
          <View style={[styles.side, styles.end]}>
            <SkipButton />
          </View>
        </View>
      </SafeAreaView>
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          {picture && (
            <View style={[styles.picture, { backgroundColor: colors.tint }]}>{picture}</View>
          )}
          <View style={styles.content}>
            <AppText variant="titleOnboarding" accessibilityRole="header" style={styles.title}>
              {title}
            </AppText>
            {children}
            <View style={styles.footer}>{footer}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SkipButton() {
  const { newId } = useData();
  const [id] = useState(() => newId());
  const skip = useSkipIntroduction();
  if (skip.error) throw skip.error;
  return (
    <Button
      label={t('onboarding.skip')}
      variant="text"
      isCompact
      isBusy={skip.isPending}
      onPress={() => skip.mutate({ id, name: t('onboarding.skippedWallet') })}
    />
  );
}

function Progress({ step }: { step: number }) {
  const { colors } = useTheme();
  const numbers = { step, count: STEPS.length };
  return (
    <View
      accessible
      accessibilityLabel={t('onboarding.progressName', numbers)}
      style={styles.progress}
    >
      {STEPS.map((number) => (
        <View
          key={number}
          style={[
            styles.bar,
            number <= step
              ? { height: 6, backgroundColor: colors.ink }
              : { height: 2, backgroundColor: colors.muted },
          ]}
        />
      ))}
      <AppText variant="detailStrong">{t('onboarding.progress', numbers)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.inline,
    paddingHorizontal: margin.button,
    paddingVertical: gap.inline,
  },
  side: { flex: 1, minHeight: touchTarget, justifyContent: 'center', alignItems: 'flex-start' },
  end: { alignItems: 'flex-end' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  bar: { width: 28, borderRadius: 3 },
  scroll: { flexGrow: 1 },
  picture: {
    alignItems: 'center',
    borderBottomLeftRadius: PICTURE_RADIUS,
    borderBottomRightRadius: PICTURE_RADIUS,
    overflow: 'hidden',
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: CONTENT_WIDTH,
    alignSelf: 'center',
    gap: inset.row,
    paddingVertical: inset.page,
  },
  title: { paddingHorizontal: margin.button },
  footer: { marginTop: 'auto', gap: gap.inline, paddingHorizontal: margin.button },
});
