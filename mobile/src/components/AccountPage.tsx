import type { ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { FormScroll } from './FormScroll';
import { PageHeader } from './PageHeader';
import { useIsKeyboardOpen } from '@/hooks/useIsKeyboardOpen';
import type { ScrollReason } from '@/hooks/useFormScroll';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { AccountPicture, type AccountPictureName } from './AccountPicture';

interface AccountPageProps {
  header: string;
  onBack?: () => void;
  picture?: AccountPictureName;
  art?: ReactNode;
  title?: string;
  text?: string;
  problem?: ScrollReason | null;
  footer?: ReactNode;
  children?: ReactNode;
}

const PICTURE_RADIUS = 36;
const LARGEST_TITLE = 1.6;

export function AccountPage({
  header,
  onBack,
  picture,
  art,
  title,
  text,
  problem,
  footer,
  children,
}: AccountPageProps) {
  const { colors } = useTheme();
  const isTyping = useIsKeyboardOpen();
  const hasPicture = Boolean(picture ?? art) && !isTyping;
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <SafeAreaView
        edges={['top']}
        style={{ backgroundColor: colors[hasPicture ? 'tint' : 'canvas'] }}
      >
        <PageHeader title={header} back={onBack && { label: t('common.back'), onPress: onBack }} />
      </SafeAreaView>
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        <FormScroll reason={problem} contentContainerStyle={styles.scroll} bounces={false}>
          {hasPicture && (
            <View style={[styles.picture, { backgroundColor: colors.tint }]}>
              {picture ? <AccountPicture name={picture} /> : art}
            </View>
          )}
          <View style={styles.content}>
            {title && !isTyping && (
              <View style={styles.texts}>
                <AppText
                  variant="titleOnboarding"
                  accessibilityRole="header"
                  maxFontSizeMultiplier={LARGEST_TITLE}
                >
                  {title}
                </AppText>
                {text && (
                  <AppText variant="detailCaption" color="muted">
                    {text}
                  </AppText>
                )}
              </View>
            )}
            {children}
            {footer && <View style={styles.footer}>{footer}</View>}
          </View>
        </FormScroll>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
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
  texts: { gap: gap.inline, paddingHorizontal: margin.row },
  footer: { marginTop: 'auto', gap: gap.inline, paddingHorizontal: margin.button },
});
