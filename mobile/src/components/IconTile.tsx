import { StyleSheet, View } from 'react-native';
import { radius, useTheme, type ColorName } from '@/theme';
import { Icon, type IconName } from './Icon';

export type IconTone = 'rose' | 'orange' | 'mint' | 'lilac' | 'grey';

interface IconTileProps {
  name: IconName;
  tone?: IconTone;
  size?: number;
}

const TONES: Record<IconTone, { glyph: ColorName; tile: ColorName }> = {
  rose: { glyph: 'alert', tile: 'roseTile' },
  orange: { glyph: 'late', tile: 'goldTile' },
  mint: { glyph: 'positive', tile: 'mintTile' },
  lilac: { glyph: 'focus', tile: 'irisTile' },
  grey: { glyph: 'muted', tile: 'key' },
};

export function IconTile({ name, tone = 'lilac', size = 44 }: IconTileProps) {
  const { colors } = useTheme();
  const { glyph, tile } = TONES[tone];
  return (
    <View
      aria-hidden
      style={[styles.tile, { width: size, height: size, backgroundColor: colors[tile] }]}
    >
      <Icon name={name} color={glyph} scheme={tone === 'grey' ? undefined : 'light'} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.tile },
});
