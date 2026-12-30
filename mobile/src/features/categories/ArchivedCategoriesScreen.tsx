import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ListRow } from '@/components/ListRow';
import { SaveFailed } from '@/components/SaveFailed';
import { useActivateCategory, useCategories } from '@/hooks/queries/useCategories';
import { useWaiting } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { categoryContent, CategoryFrame } from './CategoryPage';
import { listNameOf, nameOf, rowOf } from './categoryRows';

export function ArchivedCategoriesScreen() {
  const router = useRouter();
  const waiting = useWaiting('category');
  const { data: lists, error } = useCategories();
  const activation = useActivateCategory();
  if (error) throw error;
  if (!lists) return null;
  const { archived } = lists;
  const activate = (id: string) => {
    const fromBill = archived.find((category) => category.id === id)?.madeByBill;
    activation.mutate(id, {
      onSuccess: () =>
        router.dismissTo({
          pathname: '/categories',
          params: { changed: id, change: 'activated', fromBill },
        }),
    });
  };

  return (
    <CategoryFrame title={t('categories.archived')}>
      <FlatList
        data={archived}
        keyExtractor={({ id }) => id}
        contentContainerStyle={[categoryContent.content, styles.list]}
        ListHeaderComponent={
          archived.length > 0 ? (
            <AppText color="muted" style={styles.text}>
              {t('categories.archivedText')}
            </AppText>
          ) : undefined
        }
        renderItem={({ item }) => (
          <View>
            <ListRow
              {...rowOf(item, listNameOf(item))}
              mark={waiting.has(item.id) ? t('syncQuestions.mark') : undefined}
              onPress={waiting.has(item.id) ? () => waiting.open(item.id) : undefined}
            />
            <View style={styles.action}>
              <Button
                label={t('categories.activate', { name: nameOf(item) })}
                variant="second"
                isBusy={activation.isPending && activation.variables === item.id}
                isDisabled={activation.isPending}
                onPress={() => activate(item.id)}
              />
            </View>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            picture="search"
            title={t('categories.archivedEmpty')}
            text={t('categories.archivedEmptyText')}
            action={{
              label: t('categories.backToList'),
              onPress: () => router.dismissTo('/categories'),
            }}
          />
        }
      />
      <SaveFailed
        error={activation.error}
        onRetry={() => {
          if (activation.variables) activate(activation.variables);
        }}
        onClose={activation.reset}
      />
    </CategoryFrame>
  );
}

const styles = StyleSheet.create({
  list: { gap: gap.stack },
  text: { paddingHorizontal: margin.row },
  action: { paddingHorizontal: margin.button },
});
