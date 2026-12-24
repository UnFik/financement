import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { gap, margin, radius, touchTarget, useTheme, type ColorName } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface CardProps {
  title?: string;
  background?: Extract<ColorName, 'surface' | 'warm' | 'tint'>;
  action?: { label: string; onPress: () => void };
  children: ReactNode;
}

export function Card({ title, background = 'surface', action, children }: CardProps) {
  const { colors } = useTheme();
  const content = (
    <>
      {(title || action) && (
        <View style={styles.heading}>
          <AppText variant="detailMuted" color="muted" style={styles.title}>
            {title}
          </AppText>
          {action && <Icon name="forward" color="muted" />}
        </View>
      )}
      {children}
    </>
  );
  if (!action) {
    return <View style={[styles.card, { backgroundColor: colors[background] }]}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={action.label}
      onPress={action.onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors[pressed ? 'key' : background] },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touchTarget,
    gap: gap.inline,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: margin.card,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  title: { flex: 1 },
});
