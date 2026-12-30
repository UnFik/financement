import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { pressKey, type Money } from '@/domain/money';
import { useNewestReducer } from '@/hooks/useNewestReducer';
import { t } from '@/i18n';
import { gap, inset, margin } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { EntryAmount, Keys } from './Keypad';
import { isLargeText } from './largeText';
import { Sheet } from './Sheet';

const SHORT_WINDOW = 700;
const LARGEST_AMOUNT_TEXT = 1.3;

interface EntryProps {
  title: string;
  value: Money;
  textsFor: (value: Money) => readonly string[];
  extra?: { textFor: (value: Money) => string | null; longest: string };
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
      hasOwnScroll
      outside={{ label: t('common.close'), onPress: onClose }}
    >
      <AmountEntry {...entry} />
    </Sheet>
  );
}

export function AmountEntry({ title, value, textsFor, extra, remove, onSave }: EntryProps) {
  const { state: draft, change, readNewest } = useNewestReducer(pressKey, value);
  const { fontScale, height } = useWindowDimensions();
  const isLarge = isLargeText(fontScale);
  const isCompact = isLarge || height < SHORT_WINDOW;
  const extraText = extra?.textFor(draft);
  return (
    <>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.texts}>
          <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
            {title}
          </AppText>
          {textsFor(draft).map((text) => (
            <AppText key={text} variant="detailCaption" color="muted" style={styles.center}>
              {text}
            </AppText>
          ))}
          {extra && (
            <View>
              <AppText aria-hidden variant="detailCaption" style={[styles.center, styles.space]}>
                {extra.longest}
              </AppText>
              {extraText && (
                <AppText
                  variant="detailCaption"
                  color="muted"
                  style={[styles.center, StyleSheet.absoluteFill]}
                >
                  {extraText}
                </AppText>
              )}
            </View>
          )}
        </View>
        {remove && (
          <View style={styles.remove}>
            <Button
              label={remove.label}
              variant="text"
              isCompact={isCompact}
              onPress={remove.onPress}
            />
          </View>
        )}
      </ScrollView>
      <View style={[styles.amount, isCompact && styles.compactAmount]}>
        <EntryAmount
          value={draft}
          label={title}
          largestScale={isLarge ? LARGEST_AMOUNT_TEXT : undefined}
        />
      </View>
      <View style={[styles.keys, isCompact && styles.compactKeys]}>
        <Keys deleteLabel={t('recordEntry.deleteDigit')} isCompact={isCompact} onPress={change} />
        <Button
          label={t('common.save')}
          isCompact={isCompact}
          onPress={() => onSave(readNewest())}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: gap.stack, paddingTop: inset.row },
  texts: { gap: gap.inline, paddingHorizontal: inset.page },
  center: { textAlign: 'center' },
  space: { opacity: 0 },
  amount: { gap: gap.stack, paddingHorizontal: inset.row, paddingTop: gap.stack },
  compactAmount: { gap: 0, paddingTop: 0 },
  remove: { alignSelf: 'center' },
  keys: {
    gap: inset.row,
    paddingHorizontal: margin.card,
    paddingTop: gap.stack,
    paddingBottom: inset.row,
  },
  compactKeys: { gap: gap.inline, paddingTop: gap.inline, paddingBottom: gap.inline },
});
