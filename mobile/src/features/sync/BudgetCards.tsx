import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { gap, inset, margin, radius, useTheme } from '@/theme';
import type { BudgetCardView } from './budgetViews';

export function BudgetCards({ cards }: { cards: readonly BudgetCardView[] }) {
  return (
    <View style={styles.cards}>
      {cards.map((card) => (
        <BudgetCardOption key={card.id} card={card} />
      ))}
    </View>
  );
}

function BudgetCardOption({ card }: { card: BudgetCardView }) {
  const { colors } = useTheme();
  const lines = card.lines.map(({ label, value }) => `${label} ${value}`);
  return (
    <View
      accessible
      accessibilityLabel={[card.title, card.state, card.detail, ...lines]
        .filter(Boolean)
        .join(', ')}
      style={[styles.card, { backgroundColor: colors[card.isUsed ? 'tint' : 'surface'] }]}
    >
      <View style={styles.line}>
        <AppText variant="bodyLead" style={styles.label}>
          {card.title}
        </AppText>
        <AppText variant="detailStrong" color={card.isUsed ? 'focus' : 'muted'}>
          {card.state}
        </AppText>
      </View>
      {card.detail !== '' && (
        <AppText variant="detailCaption" color="muted">
          {card.detail}
        </AppText>
      )}
      <View style={[styles.separator, { borderColor: colors.line }]} />
      {card.lines.map(({ label, value }) => (
        <View key={label} style={styles.line}>
          <AppText variant="detailCaption" style={styles.label}>
            {label}
          </AppText>
          <AppText variant="detailStrong">{value}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cards: { gap: gap.inline, paddingHorizontal: margin.card },
  card: { gap: gap.inline / 2, borderRadius: radius.card, padding: inset.row },
  line: { flexDirection: 'row', flexWrap: 'wrap', columnGap: gap.stack },
  label: { flexGrow: 1 },
  separator: { borderTopWidth: 1 },
});
