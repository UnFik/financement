import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { IconTile } from '@/components/IconTile';
import { Mark } from '@/components/Mark';
import type { PeriodBudget } from '@/data/budgets/periodBudgets';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { t } from '@/i18n';
import { gap, radius, touchTarget, useTheme } from '@/theme';
import { BudgetBar } from '@/components/BudgetBar';
import { amountLine, cameBackLine, isOver, percentageMark } from './budgetTexts';
import { isLargeText } from '@/components/largeText';

interface BudgetCardProps {
  budget: PeriodBudget;
  isWaiting: boolean;
  onPress: () => void;
}

export function BudgetCard({ budget: { category, use }, isWaiting, onPress }: BudgetCardProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const icon = isCategoryIconName(category.icon) ? category.icon : 'category';
  const tone = categoryIconTones[icon];
  const name = nameOfCategory(category);
  const amount = amountLine(use);
  const cameBack = cameBackLine(use);
  const mark = percentageMark(use);
  const archived = category.isArchived ? t('budgets.archived') : null;
  const color = isOver(use) ? 'alert' : 'ink';
  const waiting = isWaiting ? t('syncQuestions.mark') : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, mark, waiting, amount, cameBack, archived]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        isLargeText(fontScale) ? styles.wide : styles.half,
        { backgroundColor: colors[pressed ? 'key' : 'surface'] },
      ]}
    >
      <View style={styles.top}>
        <IconTile name={icon} tone={tone} />
        <View style={styles.marks}>
          <AppText variant="detailStrong" color={color}>
            {mark}
          </AppText>
          {archived && (
            <AppText variant="detailCaption" color="muted">
              {archived}
            </AppText>
          )}
        </View>
      </View>
      <AppText variant="bodyLead">{name}</AppText>
      {waiting && <Mark text={waiting} />}
      <AppText variant="detailCaption" color={isOver(use) ? 'alert' : 'muted'}>
        {amount}
      </AppText>
      <BudgetBar use={use} tone={tone} />
      {cameBack && <AppText variant="detailCaption">{cameBack}</AppText>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: touchTarget, gap: gap.inline, borderRadius: radius.card, padding: gap.stack },
  half: { flexGrow: 1, flexBasis: '45%', maxWidth: '49%' },
  wide: { alignSelf: 'stretch', width: '100%' },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: gap.inline },
  marks: { flex: 1, alignItems: 'flex-end' },
});
