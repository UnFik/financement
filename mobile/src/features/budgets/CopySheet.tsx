import { StyleSheet, View } from 'react-native';
import { periodLabel } from '@/components/periodNames';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { ListRow } from '@/components/ListRow';
import { Sheet } from '@/components/Sheet';
import type { CopyOffer } from '@/data/budgets/limits';
import { formatMoney } from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';

interface CopySheetProps {
  isOpen: boolean;
  offer: CopyOffer;
  isBusy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function CopySheet({ isOpen, offer, isBusy, onConfirm, onClose }: CopySheetProps) {
  const close = () => {
    if (!isBusy) onClose();
  };
  return (
    <Sheet
      isOpen={isOpen}
      onRequestClose={close}
      outside={{ label: t('common.close'), onPress: close }}
    >
      <View style={styles.texts}>
        <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
          {t('budgets.copyQuestion')}
        </AppText>
        <AppText variant="detailMuted" color="muted" style={styles.center}>
          {t('budgets.copyText')}
        </AppText>
      </View>
      <View>
        <ListRow title={t('budgets.copyFrom')} detail={periodLabel(offer.from)} />
        <ListRow title={t('budgets.copyTo')} detail={periodLabel(offer.to)} />
        {offer.limits.map(({ category, amount }) => {
          const icon = isCategoryIconName(category.icon) ? category.icon : 'category';
          return (
            <ListRow
              key={category.id}
              icon={icon}
              tone={categoryIconTones[icon]}
              title={nameOfCategory(category)}
              detail={formatMoney(amount)}
            />
          );
        })}
      </View>
      <View style={styles.buttons}>
        <Button label={t('budgets.copyConfirm')} isBusy={isBusy} onPress={onConfirm} />
        <Button label={t('common.cancel')} variant="text" isDisabled={isBusy} onPress={close} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: margin.button },
  center: { textAlign: 'center' },
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
