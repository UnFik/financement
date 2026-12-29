import { useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';
import { textStyles, touchTarget, useTheme } from '@/theme';
import { FieldFrame, type FieldProps } from './FieldFrame';

interface TextFieldProps
  extends
    FieldProps,
    Pick<
      TextInputProps,
      | 'autoCapitalize'
      | 'autoComplete'
      | 'autoCorrect'
      | 'autoFocus'
      | 'editable'
      | 'keyboardType'
      | 'maxLength'
      | 'multiline'
      | 'onSubmitEditing'
      | 'placeholder'
      | 'returnKeyType'
      | 'spellCheck'
    > {
  value: string;
  onChangeText: (value: string) => void;
}

export function TextField({
  label,
  icon,
  tone,
  help,
  error,
  value,
  onChangeText,
  ...input
}: TextFieldProps) {
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  return (
    <FieldFrame
      label={label}
      icon={icon}
      tone={tone}
      help={help}
      error={error}
      isFocused={isFocused}
    >
      <TextInput
        {...input}
        accessibilityLabel={label}
        accessibilityHint={error ?? help}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholderTextColor={colors.muted}
        selectionColor={colors.focus}
        style={[textStyles.titleItem, styles.input, { color: colors.ink }]}
      />
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: touchTarget, padding: 0, lineHeight: undefined },
});
