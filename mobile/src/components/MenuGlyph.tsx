import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme';

export type MenuPage = 'home' | 'budgets' | 'bills' | 'reports';

interface Glyph {
  shape: string;
  detail: string;
  mark?: string;
}

const GLYPHS: Record<MenuPage, Glyph> = {
  home: {
    shape:
      'M4 10.5L10.7 4.6C11.5 3.9 12.5 3.9 13.3 4.6L20 10.5L20 18C20 19.1 19.1 20 18 20L6 20C4.9 20 4 19.1 4 18L4 10.5Z',
    detail: 'M9 15.5L15 15.5',
  },
  budgets: {
    shape:
      'M3.5 7.5C3.5 6.1 4.6 5 6 5L15.5 5C16.6 5 17.5 5.9 17.5 7L17.5 8.5L18 8.5C19.4 8.5 20.5 9.6 20.5 11L20.5 17C20.5 18.4 19.4 19.5 18 19.5L6 19.5C4.6 19.5 3.5 18.4 3.5 17L3.5 7.5Z',
    detail: 'M7 8.5L17.5 8.5M16 14L16.6 14',
  },
  bills: {
    shape:
      'M6.5 5.5L17.5 5.5C18.88 5.5 20 6.62 20 8L20 17.5C20 18.88 18.88 20 17.5 20L6.5 20C5.12 20 4 18.88 4 17.5L4 8C4 6.62 5.12 5.5 6.5 5.5Z',
    detail: 'M8.7 13L11 15.3L15.3 11',
    mark: 'M8 3.5L8 6.5M16 3.5L16 6.5',
  },
  reports: {
    shape:
      'M7.5 3.5L16.5 3.5C18.71 3.5 20.5 5.29 20.5 7.5L20.5 16.5C20.5 18.71 18.71 20.5 16.5 20.5L7.5 20.5C5.29 20.5 3.5 18.71 3.5 16.5L3.5 7.5C3.5 5.29 5.29 3.5 7.5 3.5Z',
    detail: 'M8 16.3L8 13M12 16.3L12 7.7M16 16.3L16 10.8',
  },
};

export function MenuGlyph({ page, isCurrent }: { page: MenuPage; isCurrent: boolean }) {
  const { colors } = useTheme();
  const { shape, detail, mark } = GLYPHS[page];
  const main = isCurrent ? colors.ink : colors.muted;
  const line = {
    fill: 'none',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  return (
    <View aria-hidden>
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path {...line} d={shape} stroke={main} fill={isCurrent ? main : 'none'} />
        <Path {...line} d={detail} stroke={isCurrent ? colors.canvas : main} />
        {mark && <Path {...line} d={mark} stroke={main} />}
      </Svg>
    </View>
  );
}
