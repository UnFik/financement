import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { SectionHeading } from '@/components/SectionHeading';
import type { Category } from '@/data/types';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { CategoryPage } from './CategoryPage';
import { listNameOf, nameOf, rowOf } from './categoryRows';

interface CategoryChangedProps {
  category: Category;
  activeCount: number;
  isNew: boolean;
  isFreedFromBill: boolean;
  onShowAll: () => void;
}

const ADDED_TEXTS = {
  expense: 'categories.addedExpense',
  income: 'categories.addedIncome',
} as const;

export function CategoryChanged({
  category,
  activeCount,
  isNew,
  isFreedFromBill,
  onShowAll,
}: CategoryChangedProps) {
  const router = useRouter();
  const name = nameOf(category);
  return (
    <CategoryPage
      title={t('categories.title')}
      footer={<Button label={t('categories.all')} variant="second" onPress={onShowAll} />}
    >
      <Notice
        kind="success"
        title={t(isNew ? 'categories.added' : 'categories.activated', { name })}
        text={t(isNew ? ADDED_TEXTS[category.type] : 'categories.activatedText')}
      />
      <View>
        <SectionHeading
          title={listNameOf(category)}
          detail={t('categories.activeCount', { count: activeCount })}
        />
        <ListRow
          {...rowOf(category, t('categories.active'))}
          hasArrow
          onPress={() =>
            router.navigate({ pathname: '/categories/[id]', params: { id: category.id } })
          }
        />
      </View>
      {isFreedFromBill && (
        <AppText color="muted" style={styles.note}>
          {t('categories.nowOrdinary')}
        </AppText>
      )}
    </CategoryPage>
  );
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: margin.row },
});
