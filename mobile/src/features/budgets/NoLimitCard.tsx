import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { IconTile } from '@/components/IconTile';
import type { Category } from '@/data/types';
import type { DueState } from '@/domain/bills/dueStates';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { gap } from '@/theme';
import { billStatus } from './billBudgetTexts';

export function NoLimitCard({ category, dues }: { category: Category; dues: readonly DueState[] }) {
  const today = useToday();
  const icon = isCategoryIconName(category.icon) ? category.icon : 'category';
  const name = nameOfCategory(category);
  const status = billStatus(dues, today);
  return (
    <Card>
      <View
        accessible
        accessibilityLabel={[name, status, t('budgets.emptyTitle')].filter(Boolean).join(', ')}
        style={styles.content}
      >
        <View style={styles.heading}>
          <IconTile name={icon} tone={categoryIconTones[icon]} />
          <View style={styles.names}>
            <AppText variant="bodyLead">{name}</AppText>
            {status && <AppText variant="detailStrong">{status}</AppText>}
          </View>
        </View>
        <AppText variant="titleSection">{t('budgets.emptyTitle')}</AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: gap.inline },
  heading: { flexDirection: 'row', alignItems: 'center', gap: gap.stack },
  names: { flex: 1 },
});
