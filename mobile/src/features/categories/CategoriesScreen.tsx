import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ListRow } from '@/components/ListRow';
import { SearchField } from '@/components/SearchField';
import { SectionHeading } from '@/components/SectionHeading';
import type { CategoryLists } from '@/data/categories/categoryRepository';
import { nameContains } from '@/domain/records/names';
import { useCategories } from '@/hooks/queries/useCategories';
import { useWaiting } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { gap, inset, margin } from '@/theme';
import { CategoryChanged } from './CategoryChanged';
import { categoryContent, CategoryFrame } from './CategoryPage';
import { listNameOf, nameOf, rowOf } from './categoryRows';

const FIRST_ROWS = 20;

export function CategoriesScreen() {
  const router = useRouter();
  const waiting = useWaiting('category');
  const { changed, change, fromBill } = useLocalSearchParams<{
    changed?: string;
    change?: string;
    fromBill?: string;
  }>();
  const [search, setSearch] = useState('');
  const { data: lists, error } = useCategories();
  if (error) throw error;
  if (!lists) return null;
  const active = [...lists.expense, ...lists.income];
  const category = active.find(({ id }) => id === changed);
  if (category) {
    return (
      <CategoryChanged
        category={category}
        activeCount={lists[category.type].length}
        isNew={change === 'added'}
        isFreedFromBill={fromBill === 'once' && !category.madeByBill}
        onShowAll={() => {
          setSearch('');
          router.setParams({ changed: undefined, change: undefined, fromBill: undefined });
        }}
      />
    );
  }
  const text = search.trim();
  const isSearch = text !== '';
  const sections = isSearch ? resultsOf(lists, text) : groupsOf(lists);
  const clear = () => setSearch('');
  const add = (name?: string) => router.navigate({ pathname: '/categories/new', params: { name } });

  return (
    <CategoryFrame
      title={t('categories.title')}
      action={
        isSearch ? undefined : { icon: 'add', label: t('categories.add'), onPress: () => add() }
      }
    >
      <SectionList
        sections={sections}
        keyExtractor={({ id }) => id}
        initialNumToRender={FIRST_ROWS}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={categoryContent.content}
        ListHeaderComponent={
          <View style={styles.search}>
            <SearchField label={t('categories.search')} value={search} onChange={setSearch} />
          </View>
        }
        renderSectionHeader={({ section }) => (
          <SectionHeading title={section.title} detail={section.detail} />
        )}
        renderItem={({ item }) => (
          <ListRow
            {...rowOf(item, isSearch ? listNameOf(item) : t('categories.active'))}
            mark={waiting.has(item.id) ? t('syncQuestions.mark') : undefined}
            hasArrow
            onPress={() =>
              waiting.has(item.id)
                ? waiting.open(item.id)
                : router.navigate({ pathname: '/categories/[id]', params: { id: item.id } })
            }
          />
        )}
        ListEmptyComponent={
          <EmptyState
            picture="search"
            title={t('categories.noResult')}
            text={t('categories.noResultText')}
            action={{ label: t('categories.searchClear'), onPress: clear }}
            secondAction={{
              label: t('categories.addName', { name: text }),
              onPress: () => add(text),
            }}
          />
        }
        ListFooterComponent={
          isSearch ? (
            <ClearSearch isShown={sections.length > 0} onPress={clear} />
          ) : (
            <ListRow
              title={t('categories.archived')}
              detail={t('categories.count', { count: lists.archived.length })}
              icon="archive"
              hasArrow
              onPress={() => router.navigate('/categories/archived')}
            />
          )
        }
      />
    </CategoryFrame>
  );
}

function ClearSearch({ isShown, onPress }: { isShown: boolean; onPress: () => void }) {
  if (!isShown) return null;
  return (
    <View style={styles.clear}>
      <Button label={t('categories.searchClear')} variant="second" onPress={onPress} />
    </View>
  );
}

const groupsOf = ({ expense, income }: CategoryLists) => [
  { title: t('categories.expense'), detail: activeText(expense), data: expense },
  { title: t('categories.income'), detail: activeText(income), data: income },
];

const activeText = ({ length }: readonly unknown[]) =>
  t('categories.activeCount', { count: length });

function resultsOf({ expense, income }: CategoryLists, text: string) {
  const data = [...expense, ...income].filter((category) => nameContains(nameOf(category), text));
  return data.length === 0
    ? []
    : [
        {
          title: t('categories.results'),
          detail: t('categories.count', { count: data.length }),
          data,
        },
      ];
}

const styles = StyleSheet.create({
  search: { marginBottom: gap.stack },
  clear: { paddingHorizontal: margin.button, paddingTop: inset.row },
});
