import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { t } from '@/i18n';
import { gap, inset, margin, radius, touchTarget, useTheme, type ColorName } from '@/theme';

interface InfoCardProps {
  icon?: IconName;
  tone?: Extract<ColorName, 'alert' | 'focus' | 'late' | 'positive'>;
  title?: string;
  titleColor?: ColorName;
  text: string;
  hasIcon?: boolean;
}

export function InfoCard({
  icon = 'info',
  tone = 'focus',
  title,
  titleColor,
  text,
  hasIcon = true,
}: InfoCardProps) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={[title, text].filter(Boolean).join('. ')}
      style={[styles.card, { backgroundColor: colors[icon === 'warning' ? 'warm' : 'surface'] }]}
    >
      {hasIcon && <Icon name={icon} color={tone} />}
      <View style={styles.texts}>
        {title && (
          <AppText variant="bodyLabel" color={titleColor}>
            {title}
          </AppText>
        )}
        <AppText variant="detailCaption" color={title ? 'muted' : 'ink'}>
          {text}
        </AppText>
      </View>
    </View>
  );
}

export const BankNotice = () => (
  <InfoCard icon="shield" tone="positive" text={t('account.bankNotice')} />
);

const styles = StyleSheet.create({
  card: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: inset.row,
  },
  texts: { flex: 1, gap: gap.inline / 2 },
});
