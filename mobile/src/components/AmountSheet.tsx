import { useRef } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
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
  const scroll = useRef<ScrollViewInstance>(null);
  const viewHeight = useRef(0);
  const amountPlace = useRef({ top: 0, end: 0 });
  const removeEnd = useRef(0);
  const showAmount = () => {
    const { top, end } = amountPlace.current;
    const lowest = (remove ? removeEnd.current : end) - viewHeight.current;
    const highest = Math.max(top, end - viewHeight.current);
    scroll.current?.scrollTo({ y: Math.max(0, Math.min(lowest, highest)), animated: false });
  };
  const extraText = extra?.textFor(draft);
  return (
    <>
      <ScrollView
        ref={scroll}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={showAmount}
        onLayout={({ nativeEvent }) => {
          viewHeight.current = nativeEvent.layout.height;
          showAmount();
        }}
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
        <View
          style={styles.amount}
          onLayout={({ nativeEvent }) => {
            const { y, height } = nativeEvent.layout;
            amountPlace.current = { top: y, end: y + height };
            showAmount();
          }}
        >
          <EntryAmount value={draft} label={title} />
        </View>
        {remove && (
          <View
            style={styles.remove}
            onLayout={({ nativeEvent }) => {
              removeEnd.current = nativeEvent.layout.y + nativeEvent.layout.height;
              showAmount();
            }}
          >
            <Button label={remove.label} variant="text" onPress={remove.onPress} />
          </View>
        )}
      </ScrollView>
      <View style={styles.keys}>
        <Keys deleteLabel={t('recordEntry.deleteDigit')} onPress={change} />
        <Button label={t('common.save')} onPress={() => onSave(readNewest())} />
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
  amount: { paddingHorizontal: inset.row },
  remove: { alignSelf: 'center' },
  keys: {
    gap: inset.row,
    paddingHorizontal: margin.card,
    paddingTop: gap.stack,
    paddingBottom: inset.row,
  },
});
