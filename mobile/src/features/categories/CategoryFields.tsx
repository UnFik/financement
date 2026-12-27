import { View } from 'react-native';
import { TextField } from '@/components/TextField';
import { InputError } from '@/domain/records/inputError';
import { isSameName } from '@/domain/records/names';
import { t } from '@/i18n';
import { CategoryIconPicker } from './CategoryIconPicker';

export interface CategoryValues {
  name: string;
  icon: string;
}

interface CategoryFieldsProps {
  values: CategoryValues;
  otherNames: readonly string[];
  help?: string;
  error: Error | null;
  onChange: (values: CategoryValues) => void;
}

export function CategoryFields({ values, otherNames, help, error, onChange }: CategoryFieldsProps) {
  return (
    <View>
      <TextField
        label={t('categories.name')}
        icon="text"
        value={values.name}
        placeholder={t('categories.namePlaceholder')}
        help={help}
        error={nameError(error, values.name, otherNames)}
        onChangeText={(name) => onChange({ ...values, name })}
      />
      <CategoryIconPicker value={values.icon} onChange={(icon) => onChange({ ...values, icon })} />
    </View>
  );
}

function nameError(error: Error | null, name: string, otherNames: readonly string[]) {
  if (!(error instanceof InputError)) return undefined;
  switch (error.problems.name) {
    case 'empty':
      return t('categories.nameEmpty');
    case 'too_long':
      return t('categories.nameTooLong');
    case 'taken':
      return t('categories.nameTaken', {
        name: otherNames.find((other) => isSameName(other, name)) ?? name.trim(),
      });
    default:
      return undefined;
  }
}
