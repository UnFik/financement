import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import type { EntryType } from '@/domain/records/recordType';
import { t } from '@/i18n';
import { gap, radius, touchTarget, useTheme } from '@/theme';
import { entryTypeLooks } from './entryTypes';
import { TypeMenu } from './TypeMenu';

interface EntryTypeButtonProps {
  type: EntryType;
  above?: number;
  onSelect: (type: EntryType) => void;
}

const BUTTONS_BESIDE = 244;
const LONGEST_NAME = 116;

export const hasTypeInHeader = (window: { width: number; fontScale: number }) =>
  BUTTONS_BESIDE + LONGEST_NAME * window.fontScale <= window.width;

export function EntryTypeButton({ type, above = 0, onSelect }: EntryTypeButtonProps) {
  const { colors } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [height, setHeight] = useState(touchTarget);
  const { name, icon, color } = entryTypeLooks[type];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(name)}
        accessibilityHint={t('recordEntry.typeChange')}
        aria-expanded={isMenuOpen}
        onPress={() => setIsMenuOpen(true)}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        style={({ pressed }) => [
          styles.title,
          { backgroundColor: colors[pressed ? 'tint' : 'surface'] },
        ]}
      >
        <Icon name={icon} color={color} />
        <AppText variant="titleDialog" style={styles.text}>
          {t(name)}
        </AppText>
        <Icon name="swap" color="muted" />
      </Pressable>
      <TypeMenu
        isOpen={isMenuOpen}
        top={above + height + gap.inline}
        type={type}
        onSelect={(next) => {
          setIsMenuOpen(false);
          onSelect(next);
        }}
        onClose={() => setIsMenuOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    minHeight: touchTarget,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.inline,
    borderRadius: radius.choice,
    paddingHorizontal: gap.stack,
    paddingVertical: gap.inline,
  },
  text: { flexShrink: 1 },
});
