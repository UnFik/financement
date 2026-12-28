import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { gap, margin, useTheme } from '@/theme';

interface LinkedFieldProps {
  isLast?: boolean;
  children: ReactNode;
}

export const TILE_CENTER = 20;

export function LinkedField({ isLast = false, children }: LinkedFieldProps) {
  const { colors } = useTheme();
  return (
    <View>
      <View
        style={[styles.link, isLast ? styles.last : styles.full, { backgroundColor: colors.track }]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  link: { position: 'absolute', top: 0, left: margin.row + TILE_CENTER - 1, width: 2 },
  full: { bottom: 0 },
  last: { height: gap.inline },
});
