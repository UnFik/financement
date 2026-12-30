import { StyleSheet, View } from 'react-native';
import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { gap } from '@/theme';

export interface CardLine {
  readonly label: string;
  readonly value: string;
}

interface BillCardProps {
  readonly name: string;
  readonly status: string;
  readonly isLate: boolean;
  readonly amount: string | undefined;
  readonly lines: readonly CardLine[];
}

export function BillCard({ name, status, isLate, amount, lines }: BillCardProps) {
  return (
    <Card>
      <View
        accessible
        accessibilityLabel={[name, status, amount].filter(Boolean).join(', ')}
        style={styles.head}
      >
        <AppText variant="bodyLead">{name}</AppText>
        <AppText variant="detailStrong" color={isLate ? 'late' : 'muted'}>
          {status}
        </AppText>
        {amount && <AmountText variant="titlePage">{amount}</AmountText>}
      </View>
      {lines.map(({ label, value }) => (
        <View key={label} accessible accessibilityLabel={`${label}, ${value}`} style={styles.line}>
          <AppText variant="detailMuted" color="muted">
            {label}
          </AppText>
          <AppText variant="bodyLabel" style={styles.value}>
            {value}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { gap: gap.inline },
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: gap.stack,
  },
  value: { flexGrow: 1, textAlign: 'right' },
});
