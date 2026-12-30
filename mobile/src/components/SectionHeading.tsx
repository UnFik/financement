import { Pressable, StyleSheet, View } from 'react-native';
import { gap, margin, radius, touchTarget, useTheme } from '@/theme';
import { AmountText } from './AmountText';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface SectionHeadingProps {
  title: string;
  detail?: string;
  onPress?: () => void;
}

export function SectionHeading({ title, detail, onPress }: SectionHeadingProps) {
  const { colors } = useTheme();
  const label = [title, detail].filter(Boolean).join(', ');
  const isReadAsOne = !onPress && !!detail;
  const texts = (
    <View style={styles.texts}>
      <AppText
        variant="titleSection"
        accessibilityRole={onPress || isReadAsOne ? undefined : 'header'}
        style={styles.title}
      >
        {title}
      </AppText>
      {detail && (
        <AmountText variant="detailMuted" color="muted">
          {detail}
        </AmountText>
      )}
    </View>
  );
  if (!onPress) {
    return (
      <View
        accessible={isReadAsOne}
        accessibilityRole={isReadAsOne ? 'header' : undefined}
        accessibilityLabel={isReadAsOne ? label : undefined}
        style={styles.heading}
      >
        {texts}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.heading, pressed && { backgroundColor: colors.tint }]}
    >
      {texts}
      <Icon name="forward" color="muted" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heading: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.inline,
    borderRadius: radius.tile,
    paddingHorizontal: margin.row,
  },
  texts: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: gap.inline,
  },
  title: { flexGrow: 1, maxWidth: '100%' },
});
