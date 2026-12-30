import { StyleSheet, View } from 'react-native';
import { gap, margin, touchTarget, type ColorName } from '@/theme';
import { AppText } from './AppText';
import { IconButton, type IconButtonProps } from './IconButton';

interface PageHeaderProps {
  title: string;
  back?: { label: string; onPress: () => void };
  lead?: IconButtonProps;
  action?: IconButtonProps;
  color?: ColorName;
}

const LARGEST_TITLE = 1.5;

export function PageHeader({ title, back, lead, action, color }: PageHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.side}>
        {back && <IconButton icon="back" color={color} {...back} />}
        {lead && <IconButton color={color} {...lead} />}
      </View>
      <AppText
        variant="titlePage"
        color={color}
        accessibilityRole="header"
        maxFontSizeMultiplier={LARGEST_TITLE}
        style={styles.title}
      >
        {title}
      </AppText>
      <View style={styles.side}>{action && <IconButton {...action} />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.inline,
    paddingHorizontal: margin.button,
  },
  side: { width: touchTarget },
  title: { flex: 1, textAlign: 'center' },
});
