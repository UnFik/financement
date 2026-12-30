import { useRef, type ComponentRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { useScrollMark } from '@/hooks/useFormScroll';
import { gap, inset, margin, radius, touchTarget, useTheme, type ColorName } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export type NoticeKind = 'info' | 'warning' | 'error' | 'success';

interface NoticeProps {
  kind?: NoticeKind;
  icon?: IconName;
  title?: string;
  text: string;
  action?: { label: string; onPress: () => void };
  accessibilityLabel?: string;
  takesFocus?: boolean;
}

interface Look {
  background: ColorName;
  icon: IconName;
  iconColor: ColorName;
  text: ColorName;
}

const LOOKS: Record<NoticeKind, Look> = {
  info: { background: 'tint', icon: 'clock', iconColor: 'focus', text: 'ink' },
  warning: { background: 'warm', icon: 'warning', iconColor: 'late', text: 'ink' },
  error: { background: 'surface', icon: 'warning', iconColor: 'alert', text: 'alert' },
  success: { background: 'primary', icon: 'check', iconColor: 'onPrimary', text: 'onPrimary' },
};

export function Notice({
  kind = 'info',
  icon,
  title,
  text,
  action,
  accessibilityLabel,
  takesFocus = false,
}: NoticeProps) {
  const { colors } = useTheme();
  const mark = useScrollMark('problem');
  const look = LOOKS[kind];
  const isError = kind === 'error';
  const message = useRef<ComponentRef<typeof View>>(null);
  const label = accessibilityLabel ?? [title, text].filter(Boolean).join('. ');
  const focus = () => {
    if (message.current) AccessibilityInfo.sendAccessibilityEvent(message.current, 'focus');
  };
  useAnnouncement(label, { saysFirst: isError || kind === 'success' });
  return (
    <View
      ref={isError ? mark : undefined}
      style={[styles.notice, { backgroundColor: colors[look.background] }]}
    >
      <View
        ref={message}
        onLayout={takesFocus ? focus : undefined}
        accessible
        accessibilityRole={isError ? 'alert' : undefined}
        accessibilityLiveRegion={isError ? 'assertive' : 'polite'}
        accessibilityLabel={label}
        style={styles.message}
      >
        <Icon name={icon ?? look.icon} color={look.iconColor} />
        <View style={styles.texts}>
          {title && (
            <AppText variant="bodyLabel" color={look.text}>
              {title}
            </AppText>
          )}
          <AppText variant="detailMuted" color={look.text}>
            {text}
          </AppText>
        </View>
      </View>
      {action && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <AppText variant="detailStrong" color={look.text} style={styles.actionLabel}>
            {action.label}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    paddingHorizontal: inset.row,
    paddingVertical: gap.inline,
  },
  message: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    paddingVertical: gap.inline,
  },
  texts: { flex: 1 },
  action: { minHeight: touchTarget, alignSelf: 'flex-end', justifyContent: 'center' },
  actionLabel: { textDecorationLine: 'underline' },
  pressed: { opacity: 0.8 },
});
