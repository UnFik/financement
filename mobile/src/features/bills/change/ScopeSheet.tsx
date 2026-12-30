import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/ListRow';
import { Sheet } from '@/components/Sheet';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';

interface ScopeSheetProps {
  isOpen: boolean;
  name: string;
  date: string;
  offersThisPeriod: boolean;
  isBusy: boolean;
  onThisPeriod: () => void;
  onAndLater: () => void;
  onClose: () => void;
}

export function ScopeSheet({
  isOpen,
  name,
  date,
  offersThisPeriod,
  isBusy,
  onThisPeriod,
  onAndLater,
  onClose,
}: ScopeSheetProps) {
  return (
    <Sheet
      isOpen={isOpen}
      onRequestClose={onClose}
      outside={{ label: t('common.close'), onPress: onClose }}
    >
      <View style={styles.texts}>
        <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
          {t('billChange.scopeQuestion')}
        </AppText>
        <AppText variant="detailMuted" color="muted" style={styles.center}>
          {t('billChange.scopeText')}
        </AppText>
      </View>
      <ListRow title={name} detail={t('billChange.scopeDetail', { date })} />
      <View style={styles.buttons}>
        {offersThisPeriod && (
          <Button label={t('billChange.thisPeriod')} isBusy={isBusy} onPress={onThisPeriod} />
        )}
        <Button
          label={t('billChange.andLater')}
          variant={offersThisPeriod ? 'second' : 'main'}
          isBusy={isBusy}
          onPress={onAndLater}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: margin.button },
  center: { textAlign: 'center' },
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
