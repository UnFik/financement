import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormScroll } from '@/components/FormScroll';
import { IconButton } from '@/components/IconButton';
import { useData } from '@/hooks/DataProvider';
import { useSkipIntroduction } from '@/hooks/queries/useIntroduction';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, touchTarget, useTheme } from '@/theme';
import { isLargeText } from '@/components/largeText';

interface IntroductionStepProps {
  step: 1 | 2 | 3;
  title: string;
  picture?: ReactNode;
  error?: Error | null;
  footer: ReactNode;
  children: ReactNode;
}

const STEPS = [1, 2, 3] as const;
const PICTURE_RADIUS = 36;

export function IntroductionStep({
  step,
  title,
  picture,
  error,
  footer,
  children,
}: IntroductionStepProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
  const isLarge = isLargeText(fontScale);
  const top = colors[picture ? 'tint' : 'canvas'];
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <SafeAreaView edges={['top']} style={{ backgroundColor: top }}>
        <View style={styles.header}>
          <View style={[styles.side, isLarge && styles.free]}>
            {step > 1 && (
              <IconButton icon="back" label={t('common.back')} onPress={() => router.back()} />
            )}
          </View>
          {!isLarge && <Progress step={step} />}
          <View style={[styles.side, styles.end, isLarge && styles.free]}>
            <SkipButton />
          </View>
        </View>
        {isLarge && (
          <View style={styles.progressLine}>
            <Progress step={step} />
          </View>
        )}
      </SafeAreaView>
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        <FormScroll reason={error} contentContainerStyle={styles.scroll} bounces={false}>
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
        </FormScroll>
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
  free: { flexBasis: 'auto' },
  end: { alignItems: 'flex-end' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  progressLine: { alignItems: 'center', paddingBottom: gap.inline },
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
    maxWidth: contentWidth,
    alignSelf: 'center',
    gap: inset.row,
    paddingVertical: inset.page,
  },
  title: { paddingHorizontal: margin.button },
  footer: { marginTop: 'auto', gap: gap.inline, paddingHorizontal: margin.button },
});
