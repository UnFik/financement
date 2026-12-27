import { useLocalSearchParams } from 'expo-router';
import { ListRow } from '@/components/ListRow';
import { useCategories } from '@/hooks/queries/useCategories';
import { t } from '@/i18n';
import { ArchiveCategory } from './ArchiveCategory';
import { CategoryNotFound } from './CategoryNotFound';
import { CategoryPage } from './CategoryPage';
import { listNameOf, rowOf } from './categoryRows';

export function ChangeCategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: lists, error } = useCategories();
  if (error) throw error;
  if (!lists) return null;
  const category = [...lists.expense, ...lists.income, ...lists.archived].find(
    (item) => item.id === id,
  );
  return (
    <CategoryPage
      title={t('categories.change')}
      footer={category && !category.isArchived && <ArchiveCategory category={category} />}
    >
      {category ? <ListRow {...rowOf(category, listNameOf(category))} /> : <CategoryNotFound />}
    </CategoryPage>
  );
}
