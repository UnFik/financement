import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { SaveFailed } from '@/components/SaveFailed';
import type { CategoryType } from '@/data/types';
import { useData } from '@/hooks/DataProvider';
import { useAddCategory, useCategories } from '@/hooks/queries/useCategories';
import { builtInCategoryNames, t } from '@/i18n';
import { gap, margin } from '@/theme';
import { CategoryFields, type CategoryValues } from './CategoryFields';
import { CategoryPage } from './CategoryPage';
import { listNameOf, otherNamesOf } from './categoryRows';

const TYPES = ['expense', 'income'] as const;

export function AddCategoryScreen() {
  const router = useRouter();
  const { newId } = useData();
  const { name = '' } = useLocalSearchParams<{ name?: string }>();
  const [id] = useState(() => newId());
  const [type, setType] = useState<CategoryType>('expense');
  const [values, setValues] = useState<CategoryValues>({ name, icon: 'category' });
  const { data: lists, error } = useCategories();
  const addition = useAddCategory(builtInCategoryNames);
  if (error) throw error;
  if (!lists) return null;
  const save = () =>
    addition.mutate(
      { id, type, ...values },
      {
        onSuccess: () =>
          router.dismissTo({ pathname: '/categories', params: { changed: id, change: 'added' } }),
      },
    );

  return (
    <CategoryPage
      title={t('categories.add')}
      error={addition.error}
      footer={<Button label={t('common.save')} isBusy={addition.isPending} onPress={save} />}
    >
      <View style={styles.types}>
        {TYPES.map((choice) => (
          <Chip
            key={choice}
            label={listNameOf({ type: choice })}
            isSelected={choice === type}
            onPress={() => {
              addition.reset();
              setType(choice);
            }}
          />
        ))}
      </View>
      <CategoryFields
        values={values}
        otherNames={otherNamesOf(lists, { id, type })}
        error={addition.error}
        onChange={(next) => {
          addition.reset();
          setValues(next);
        }}
      />
      <SaveFailed error={addition.error} onRetry={save} onClose={addition.reset} />
    </CategoryPage>
  );
}

const styles = StyleSheet.create({
  types: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: gap.inline,
    paddingHorizontal: margin.button,
  },
});
