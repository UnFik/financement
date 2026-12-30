import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { gap, margin } from '@/theme';
import type { BudgetPageView } from './budgetViews';

export function VersionBlocks({ blocks }: { blocks: NonNullable<BudgetPageView['blocks']> }) {
  return (
    <View style={styles.list}>
      {blocks.map(({ id, label, value }) => (
        <View key={id} accessible accessibilityLabel={`${label}, ${value}`}>
          <AppText variant="detailCaption" color="muted">
            {label}
          </AppText>
          <AppText variant="bodyLead">{value}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ list: { gap: gap.stack, paddingHorizontal: margin.card } });
