import { Pressable, StyleSheet, View } from 'react-native';
import { gap, margin, radius, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface SectionHeadingProps {
  title: string;
  detail?: string;
  onPress?: () => void;
}

export function SectionHeading({ title, detail, onPress }: SectionHeadingProps) {
  const { colors } = useTheme();
  const texts = (
    <>
      <AppText
        variant="titleSection"
        accessibilityRole={onPress ? undefined : 'header'}
        style={styles.title}
      >
        {title}
      </AppText>
      {detail && (
        <AppText variant="detailMuted" color="muted">
          {detail}
        </AppText>
      )}
    </>
  );
  if (!onPress) return <View style={styles.heading}>{texts}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, detail].filter(Boolean).join(', ')}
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
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: gap.inline,
    borderRadius: radius.tile,
    paddingHorizontal: margin.row,
  },
  title: { flexGrow: 1, flexShrink: 1 },
});
