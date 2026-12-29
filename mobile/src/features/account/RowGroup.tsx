import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { gap, margin } from '@/theme';

export function RowGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <AppText variant="bodyHeading" accessibilityRole="header" style={styles.heading}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: margin.row, paddingVertical: gap.inline },
});
