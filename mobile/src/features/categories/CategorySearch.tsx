import { StyleSheet, TextInput, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { t } from '@/i18n';
import { gap, inset, margin, radius, textStyles, touchTarget, useTheme } from '@/theme';

interface CategorySearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function CategorySearch({ value, onChange }: CategorySearchProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.field, { backgroundColor: colors.surface }]}>
      <Icon name="search" color="muted" />
      <TextInput
        accessibilityLabel={t('categories.search')}
        placeholder={t('categories.search')}
        placeholderTextColor={colors.muted}
        selectionColor={colors.focus}
        returnKeyType="search"
        value={value}
        onChangeText={onChange}
        style={[textStyles.bodyRegular, styles.input, { color: colors.ink }]}
      />
      {value !== '' && (
        <IconButton icon="close" label={t('categories.searchEmpty')} onPress={() => onChange('')} />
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
    marginBottom: gap.stack,
    paddingLeft: inset.row,
  },
  input: { flex: 1, minHeight: touchTarget, padding: 0, lineHeight: undefined },
});
