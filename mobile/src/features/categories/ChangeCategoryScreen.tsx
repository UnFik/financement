import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { SaveFailed } from '@/components/SaveFailed';
import type { Category } from '@/data/types';
import { useCategories, useChangeCategory } from '@/hooks/queries/useCategories';
import { builtInCategoryNames, t } from '@/i18n';
import { ArchiveCategory } from './ArchiveCategory';
import { CategoryFields, type CategoryValues } from './CategoryFields';
import { CategoryNotFound } from './CategoryNotFound';
import { CategoryPage } from './CategoryPage';
import { allOf, nameOf, otherNamesOf } from './categoryRows';

export function ChangeCategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: lists, error } = useCategories();
  if (error) throw error;
  if (!lists) return null;
  const category = allOf(lists).find((item) => item.id === id);
  if (!category) {
    return (
      <CategoryPage title={t('categories.change')}>
        <CategoryNotFound />
      </CategoryPage>
    );
  }
  return (
    <ChangeCategory
      key={category.id}
      category={category}
      otherNames={otherNamesOf(lists, category)}
    />
  );
}

interface ChangeCategoryProps {
  category: Category;
  otherNames: readonly string[];
}

function ChangeCategory({ category, otherNames }: ChangeCategoryProps) {
  const router = useRouter();
  const [values, setValues] = useState<CategoryValues>({
    name: nameOf(category),
    icon: category.icon,
  });
  const change = useChangeCategory(builtInCategoryNames);
  const save = () =>
    change.mutate(
      { id: category.id, ...values },
      { onSuccess: () => router.dismissTo('/categories') },
    );

  return (
    <CategoryPage
      title={t('categories.change')}
      error={change.error}
      footer={
        <>
          <Button label={t('common.save')} isBusy={change.isPending} onPress={save} />
          {!category.isArchived && <ArchiveCategory category={category} />}
        </>
      }
    >
      <CategoryFields
        values={values}
        otherNames={otherNames}
        help={t('categories.nameHelp')}
        error={change.error}
        onChange={(next) => {
          change.reset();
          setValues(next);
        }}
      />
      <SaveFailed error={change.error} onRetry={save} onClose={change.reset} />
    </CategoryPage>
  );
}
