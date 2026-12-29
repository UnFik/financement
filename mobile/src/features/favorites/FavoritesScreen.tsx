import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { ListRow } from '@/components/ListRow';
import { PageHeader } from '@/components/PageHeader';
import type { Favorite } from '@/data/types';
import type { EntryType } from '@/domain/records/recordType';
import { useData } from '@/hooks/DataProvider';
import { useFavorites, useSelectFavorite } from '@/hooks/queries/useFavorites';
import { useWaiting } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { contentWidth, inset, margin, useTheme } from '@/theme';
import { FavoritePanels } from './FavoritePanels';
import { useFavoritePanel } from './useFavoritePanel';

const emptyTexts = {
  expense: 'favorites.emptyExpense',
  income: 'favorites.emptyIncome',
  transfer: 'favorites.emptyTransfer',
} as const;

const typeOf = (type?: string): EntryType =>
  type === 'income' || type === 'transfer' ? type : 'expense';

export function FavoritesScreen() {
  const params = useLocalSearchParams<{ type: string; add?: string }>();
  const type = typeOf(params.type);
  const { colors } = useTheme();
  const router = useRouter();
  const waiting = useWaiting('favorite');
  const { newId } = useData();
  const { data: lists, error } = useFavorites();
  const { mutate: saveUse } = useSelectFavorite();
  const panel = useFavoritePanel(type, params.add !== undefined);
  if (error) throw error;
  if (!lists) return null;
  const favorites = lists[type];

  const select = ({ id }: Favorite) => {
    saveUse(id);
    router.dismissTo({ pathname: '/records/new', params: { favoriteId: id, pick: newId() } });
  };

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('favorites.title')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      {favorites.length === 0 ? (
        <ScrollView contentContainerStyle={[styles.content, styles.empty]}>
          <EmptyState
            picture="favorites"
            title={t('favorites.emptyTitle')}
            text={t(emptyTexts[type])}
            action={{ label: t('favorites.add'), onPress: panel.openAdd }}
          />
        </ScrollView>
      ) : (
        <>
          <FlatList
            data={favorites}
            keyExtractor={({ id }) => id}
            contentContainerStyle={styles.content}
            ListHeaderComponent={
              <AppText color="muted" style={styles.text}>
                {t('favorites.useText')}
              </AppText>
            }
            renderItem={({ item }) => {
              const isWaiting = waiting.has(item.id);
              return (
                <View style={styles.row}>
                  <View style={styles.name}>
                    <ListRow
                      title={item.name}
                      icon="star"
                      tone="orange"
                      mark={isWaiting ? t('syncQuestions.mark') : undefined}
                      onPress={() => select(item)}
                    />
                  </View>
                  <IconButton
                    icon="edit"
                    label={t(isWaiting ? 'syncQuestions.openItem' : 'favorites.changeName', {
                      name: item.name,
                    })}
                    color="muted"
                    onPress={() => (isWaiting ? waiting.open(item.id) : panel.openChange(item))}
                  />
                </View>
              );
            }}
          />
          <View style={styles.footer}>
            <Button label={t('favorites.add')} onPress={panel.openAdd} />
          </View>
        </>
      )}
      <FavoritePanels panel={panel} type={type} favorites={favorites} />
    </SafeAreaView>
  );
}

const width = { width: '100%', maxWidth: contentWidth, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { ...width, paddingVertical: inset.row },
  empty: { flexGrow: 1, justifyContent: 'center' },
  text: { paddingHorizontal: margin.row, paddingBottom: inset.row },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: inset.row },
  name: { flex: 1 },
  footer: { ...width, paddingHorizontal: margin.button, paddingVertical: inset.row },
});
