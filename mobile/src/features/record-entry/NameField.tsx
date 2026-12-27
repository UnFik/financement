import { useRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { IconButton } from '@/components/IconButton';
import { useKeyboardClose } from '@/hooks/useKeyboardClose';
import { t } from '@/i18n';
import { gap, margin, textStyles, touchTarget, useTheme } from '@/theme';
import { FieldError } from './FieldError';

interface NameFieldProps {
  value: string;
  isFocused: boolean;
  error?: string;
  onChange: (name: string) => void;
  onFocusChange: (isFocused: boolean) => void;
}

export function NameField({ value, isFocused, error, onChange, onFocusChange }: NameFieldProps) {
  const { colors } = useTheme();
  const input = useRef<TextInputInstance>(null);
  useKeyboardClose(() => input.current?.blur());
  return (
    <View>
      <View style={styles.field}>
        <View style={styles.side} />
        <View style={styles.content}>
          <TextInput
            ref={input}
            accessibilityLabel={t('recordEntry.name')}
            accessibilityHint={error}
            placeholder={t('recordEntry.namePlaceholder')}
            placeholderTextColor={colors.muted}
            selectionColor={colors.focus}
            returnKeyType="done"
            value={value}
            onChangeText={onChange}
            onFocus={() => onFocusChange(true)}
            onBlur={() => onFocusChange(false)}
            style={[textStyles.titleItem, styles.input, { color: colors.ink }]}
          />
          <View style={[styles.line, isFocused && !error && { backgroundColor: colors.focus }]} />
        </View>
        <View style={styles.side}>
          {!isFocused && (
            <IconButton
              icon="edit"
              label={t('recordEntry.nameEdit')}
              onPress={() => input.current?.focus()}
            />
          )}
        </View>
      </View>
      {error && <FieldError field={t('recordEntry.name')} text={error} isCentered />}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  side: { width: touchTarget },
  content: { flex: 1 },
  input: { minHeight: touchTarget, padding: 0, lineHeight: undefined, textAlign: 'center' },
  line: { height: 2, marginHorizontal: margin.row },
});
