import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { SectionHeading } from '@/components/SectionHeading';
import type { Category } from '@/data/types';
import { t } from '@/i18n';
import { CategoryPage } from './CategoryPage';
import { listNameOf, nameOf, rowOf } from './categoryRows';

interface CategoryChangedProps {
  category: Category;
  activeCount: number;
}

export function CategoryChanged({ category, activeCount }: CategoryChangedProps) {
  const router = useRouter();
  return (
    <CategoryPage
      title={t('categories.title')}
      footer={
        <Button
          label={t('categories.all')}
          variant="second"
          onPress={() => router.setParams({ changed: undefined, change: undefined })}
        />
      }
    >
      <Notice
        kind="success"
        title={t('categories.activated', { name: nameOf(category) })}
        text={t('categories.activatedText')}
      />
      <View>
        <SectionHeading
          title={listNameOf(category)}
          detail={t('categories.activeCount', { count: activeCount })}
        />
        <ListRow
          {...rowOf(category, t('categories.active'))}
          hasArrow
          onPress={() => router.push({ pathname: '/categories/[id]', params: { id: category.id } })}
        />
      </View>
    </CategoryPage>
  );
}
