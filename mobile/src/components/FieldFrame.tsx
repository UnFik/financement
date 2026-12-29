import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { useScrollMark } from '@/hooks/useFormScroll';
import { gap, inset, margin, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { IconTile, type IconTone } from './IconTile';

export interface FieldProps {
  label: string;
  icon: IconName;
  tone?: IconTone;
  help?: string;
  error?: string;
}

interface FieldFrameProps extends FieldProps {
  isFocused?: boolean;
  children: ReactNode;
}

export function FieldFrame({
  label,
  icon,
  tone,
  help,
  error,
  isFocused = false,
  children,
}: FieldFrameProps) {
  const { colors } = useTheme();
  const errorLabel = error && `${label}: ${error}`;
  useAnnouncement(errorLabel);
  const mark = useScrollMark('problem');
  const line = error ? colors.alert : isFocused ? colors.focus : colors.line;
  return (
    <View style={styles.field}>
      <IconTile name={icon} tone={tone} size={40} />
      <View style={styles.content}>
        <AppText variant="detailCaption" color="muted" aria-hidden>
          {label}
        </AppText>
        {children}
        <View style={[styles.line, { backgroundColor: line }]} />
        {error ? (
          <View
            ref={mark}
            accessible
            accessibilityRole="alert"
            accessibilityLabel={errorLabel}
            accessibilityLiveRegion="polite"
            style={styles.error}
          >
            <Icon name="warning" size={18} color="alert" />
            <AppText variant="detailCaption" color="alert" style={styles.errorText}>
              {error}
            </AppText>
          </View>
        ) : (
          help && (
            <AppText variant="detailCaption" color="muted">
              {help}
            </AppText>
          )
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: inset.row,
    paddingHorizontal: margin.row,
    paddingVertical: gap.inline,
  },
  content: { flex: 1, gap: gap.inline / 2 },
  line: { height: 2 },
  error: { flexDirection: 'row', alignItems: 'flex-start', gap: gap.inline },
  errorText: { flex: 1 },
});
