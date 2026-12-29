import { StyleSheet, View } from 'react-native';
import { pressKey, type Money } from '@/domain/money';
import { useNewestReducer } from '@/hooks/useNewestReducer';
import { t } from '@/i18n';
import { gap, inset, margin } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { EntryAmount, Keys } from './Keypad';
import { Sheet } from './Sheet';

interface EntryProps {
  title: string;
  value: Money;
  textsFor: (value: Money) => readonly string[];
  remove?: { label: string; onPress: () => void };
  onSave: (value: Money) => void;
}

interface AmountSheetProps extends EntryProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AmountSheet({ isOpen, onClose, ...entry }: AmountSheetProps) {
  return (
    <Sheet
      isOpen={isOpen}
      onRequestClose={onClose}
      outside={{ label: t('common.close'), onPress: onClose }}
    >
      <AmountEntry {...entry} />
    </Sheet>
  );
}

export function AmountEntry({ title, value, textsFor, remove, onSave }: EntryProps) {
  const { state: draft, change, readNewest } = useNewestReducer(pressKey, value);
  return (
    <>
      <View style={styles.texts}>
        <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
          {title}
        </AppText>
        {textsFor(draft).map((text) => (
          <AppText key={text} variant="detailCaption" color="muted" style={styles.center}>
            {text}
          </AppText>
        ))}
      </View>
      <View style={styles.amount}>
        <EntryAmount value={draft} label={title} />
      </View>
      {remove && (
        <View style={styles.remove}>
          <Button label={remove.label} variant="text" onPress={remove.onPress} />
        </View>
      )}
      <View style={styles.keys}>
        <Keys deleteLabel={t('recordEntry.deleteDigit')} onPress={change} />
        <Button label={t('common.save')} onPress={() => onSave(readNewest())} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: inset.page },
  center: { textAlign: 'center' },
  amount: { paddingHorizontal: inset.row },
  remove: { alignSelf: 'center' },
  keys: { gap: inset.row, paddingHorizontal: margin.card },
});
