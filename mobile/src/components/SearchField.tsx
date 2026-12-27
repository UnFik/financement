import { StyleSheet, TextInput, View } from 'react-native';
import { t } from '@/i18n';
import { gap, inset, margin, radius, textStyles, touchTarget, useTheme } from '@/theme';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchField({ label, value, onChange }: SearchFieldProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.field, { backgroundColor: colors.surface }]}>
      <Icon name="search" color={value === '' ? 'muted' : 'ink'} />
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={colors.muted}
        selectionColor={colors.focus}
        autoCorrect={false}
        returnKeyType="search"
        value={value}
        onChangeText={onChange}
        style={[textStyles.bodyRegular, styles.input, { color: colors.ink }]}
      />
      {value !== '' && (
        <IconButton
          icon="close"
          label={t('recordHistory.clearSearch')}
          onPress={() => onChange('')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.inline,
    borderRadius: radius.choice,
    marginHorizontal: margin.card,
    paddingLeft: inset.row,
  },
  input: { flex: 1, minHeight: touchTarget, padding: 0, lineHeight: undefined },
});
