import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon, type IconName } from '@/components/Icon';
import { t } from '@/i18n';
import { gap, margin, radius, touchTarget, useTheme } from '@/theme';
import { isLargeText } from '@/components/largeText';

interface WalletActionsProps {
  onAdjust: () => void;
  onChange: () => void;
}

interface ActionProps {
  label: string;
  icon: IconName;
  onPress: () => void;
}

export function WalletActions({ onAdjust, onChange }: WalletActionsProps) {
  const { fontScale } = useWindowDimensions();
  return (
    <View style={[styles.actions, !isLargeText(fontScale) && styles.sideBySide]}>
      <Action label={t('wallets.adjust')} icon="adjust" onPress={onAdjust} />
      <Action label={t('wallets.change')} icon="edit" onPress={onChange} />
    </View>
  );
}

function Action({ label, icon, onPress }: ActionProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: colors[pressed ? 'key' : 'surface'] },
      ]}
    >
      <Icon name={icon} />
      <AppText variant="detailMuted" style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  actions: { gap: gap.stack, paddingHorizontal: margin.card },
  sideBySide: { flexDirection: 'row' },
  action: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap.inline,
    borderRadius: radius.choice,
    padding: gap.stack,
  },
  label: { flexShrink: 1 },
});
