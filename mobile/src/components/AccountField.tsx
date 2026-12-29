import { useState, type ComponentRef, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { AppText } from './AppText';
import { FieldFrame } from './FieldFrame';
import { IconButton } from './IconButton';
import { t } from '@/i18n';
import { gap, inset, margin, textStyles, touchTarget, useTheme } from '@/theme';

export interface FieldProblem {
  readonly error: string;
  readonly help?: string;
}

interface AccountFieldProps extends Pick<TextInputProps, 'returnKeyType' | 'onSubmitEditing'> {
  kind: 'email' | 'password' | 'newPassword';
  label: string;
  value: string;
  help?: string;
  problem?: FieldProblem | null;
  isDisabled?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
  onChange: (value: string) => void;
}

const emailInput = {
  autoComplete: 'email',
  inputMode: 'email',
  keyboardType: 'email-address',
  textContentType: 'username',
} as const;
const inputs = {
  email: emailInput,
  password: { autoComplete: 'current-password', textContentType: 'password' },
  newPassword: { autoComplete: 'new-password', textContentType: 'newPassword' },
} as const satisfies Record<string, TextInputProps>;
const TILE = 40;

export function AccountField({
  kind,
  label,
  value,
  help,
  problem,
  isDisabled = false,
  ref,
  onChange,
  ...submit
}: AccountFieldProps) {
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [isShown, setIsShown] = useState(false);
  const isPassword = kind !== 'email';
  const problemHelp = problem?.help;
  return (
    <View>
      <FieldFrame
        label={label}
        icon={isPassword ? 'lock' : 'mail'}
        tone={isPassword ? 'orange' : 'lilac'}
        help={help}
        error={problem?.error}
        isFocused={isFocused}
      >
        <View style={styles.row}>
          <TextInput
            {...inputs[kind]}
            {...submit}
            ref={ref}
            accessibilityLabel={label}
            accessibilityHint={
              problem ? [problem.error, problemHelp].filter(Boolean).join('. ') : help
            }
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            editable={!isDisabled}
            secureTextEntry={isPassword && !isShown}
            value={value}
            onChangeText={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            selectionColor={colors.focus}
            style={[textStyles.bodyLead, styles.input, { color: colors.ink }]}
          />
          {isPassword && (
            <IconButton
              icon={isShown ? 'hide' : 'show'}
              label={t(isShown ? 'account.passwordHide' : 'account.passwordShow')}
              color="muted"
              onPress={() => setIsShown(!isShown)}
            />
          )}
        </View>
      </FieldFrame>
      {problemHelp && (
        <AppText variant="detailCaption" color="muted" style={styles.help}>
          {problemHelp}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  input: { flex: 1, minWidth: 0, minHeight: touchTarget, padding: 0, lineHeight: undefined },
  help: { paddingLeft: margin.row + TILE + inset.row, paddingRight: margin.row },
});
