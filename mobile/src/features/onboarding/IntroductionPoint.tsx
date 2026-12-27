import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { colors as schemes, gap, inset, margin, radius } from '@/theme';

const GLYPHS = {
  fast: 'M12 3C17 3 21 7 21 12C21 17 17 21 12 21C7 21 3 17 3 12C3 7 7 3 12 3ZM12 7L12 12L16 14',
  noAccount:
    'M4 5.46L20 21.46M9.2 10.66C7.413 9.872 6.457 7.909 6.937 6.016C7.418 4.123 9.195 2.854 11.141 3.013C13.087 3.173 14.634 4.714 14.8 6.66C15.927 8.037 16.009 9.994 15 11.46M4.5 21.46C5.3 17.86 7.9 16.06 11.5 15.96M17 18.66C17.4 19.06 18.8 19.86 19.5 21.46',
  offline:
    'M4 4L20 20M3 10C4.5 8.7 6 7.8 7.7 7.2M12.5 6.5C15.8 6.6 18.7 7.9 21 10M7 14C8.1 13 9.4 12.4 10.8 12.1M12 18.4L12 18.5',
  plan: 'M4 11L20 11M9 4L9 7M15 4L15 7M9 16L11 18L15 14M4 6L20 6L20 21L4 21L4 6Z',
  private: 'M9 12L11 14L15 10M12 3L19 6L19 11C19 16 16 19.3 12 21C8 19.3 5 16 5 11L5 6L12 3Z',
};

const TILE = 44;

interface IntroductionPointProps {
  glyph: keyof typeof GLYPHS;
  text: string;
}

export function IntroductionPoint({ glyph, text }: IntroductionPointProps) {
  return (
    <View style={styles.row}>
      <View aria-hidden style={styles.tile}>
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            d={GLYPHS[glyph]}
            fill="none"
            stroke={schemes.light.focus}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
      <AppText variant="bodyLead" style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: inset.row,
    paddingHorizontal: margin.row,
    paddingVertical: gap.inline / 2,
  },
  tile: {
    width: TILE,
    height: TILE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.tile,
    backgroundColor: schemes.light.irisTile,
  },
  text: { flex: 1 },
});
