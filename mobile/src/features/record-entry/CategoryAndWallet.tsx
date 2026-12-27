import { StyleSheet, View } from 'react-native';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import type { CategoryOption } from '@/components/CategoryPanel';
import { Icon } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { walletIcons, type WalletOption } from '@/components/WalletPicker';
import { t } from '@/i18n';
import { gap, inset, radius, useTheme } from '@/theme';
import { EntryChoice } from './EntryChoice';

interface CategoryAndWalletProps {
  category?: CategoryOption;
  partCount: number;
  wallet?: WalletOption;
  categoryError?: string;
  walletError?: string;
  onOpenCategories: () => void;
  onOpenWallets: () => void;
}

const TILE = 36;

export function CategoryAndWallet({
  category,
  partCount,
  wallet,
  categoryError,
  walletError,
  onOpenCategories,
  onOpenWallets,
}: CategoryAndWalletProps) {
  const isSplit = partCount > 0;
  return (
    <View style={styles.row}>
      <EntryChoice
        label={t('recordEntry.categoryExpense')}
        value={
          isSplit
            ? t('recordEntry.splitCount', { count: partCount })
            : (category?.name ?? t('recordEntry.categoryExpenseTitle'))
        }
        error={categoryError}
        picture={
          isSplit ? (
            <IconTile name="split" tone="orange" size={TILE} />
          ) : (
            <CategoryPicture category={category} isWrong={Boolean(categoryError)} />
          )
        }
        onPress={onOpenCategories}
      />
      <EntryChoice
        label={t('recordEntry.wallet')}
        value={wallet?.name ?? t('recordEntry.walletTitle')}
        error={walletError}
        picture={<Icon name={wallet ? walletIcons[wallet.type] : 'wallet'} />}
        onPress={onOpenWallets}
      />
    </View>
  );
}

interface CategoryPictureProps {
  category?: CategoryOption;
  isWrong: boolean;
}

function CategoryPicture({ category, isWrong }: CategoryPictureProps) {
  const { colors } = useTheme();
  if (!category) {
    return (
      <View aria-hidden style={[styles.tile, { backgroundColor: colors.surface }]}>
        <Icon name="category" color={isWrong ? 'alert' : 'muted'} />
      </View>
    );
  }
  const icon = isCategoryIconName(category.icon) ? category.icon : 'category';
  return <IconTile name={icon} tone={categoryIconTones[icon]} size={TILE} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: inset.row,
    rowGap: gap.inline,
    paddingHorizontal: gap.inline,
  },
  tile: {
    width: TILE,
    height: TILE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.tile,
  },
});
