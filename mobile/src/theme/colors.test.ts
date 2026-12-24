import { colors, type ColorName, type Scheme } from './colors';

const SCHEMES: Scheme[] = ['light', 'dark'];
const TEXTS: ColorName[] = ['ink', 'muted', 'alert', 'late', 'positive', 'focus'];
const BACKGROUNDS: ColorName[] = [
  'canvas',
  'surface',
  'panel',
  'key',
  'line',
  'track',
  'warm',
  'tint',
];

function luminance(color: string) {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(color.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(scheme: Scheme, text: ColorName, background: ColorName, textScheme = scheme) {
  const first = luminance(colors[textScheme][text]);
  const second = luminance(colors[scheme][background]);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

describe.each(SCHEMES)('%s colours', (scheme) => {
  it('have the contrast of the design document', () => {
    const expected = { light: [17.54, 5.95, 6.09], dark: [17.43, 8.75, 9.6] }[scheme];
    const pairs = [
      contrast(scheme, 'ink', 'canvas'),
      contrast(scheme, 'muted', 'surface'),
      contrast(scheme, 'late', 'warm'),
    ];
    expect(pairs.map((value) => Number(value.toFixed(2)))).toEqual(expected);
  });

  it.each(TEXTS.flatMap((text) => BACKGROUNDS.map((background) => [text, background] as const)))(
    'AKSES-2: %s on %s has a contrast of 4.5 or more',
    (text, background) => {
      expect(contrast(scheme, text, background)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each([
    ['alert', 'roseTile'],
    ['late', 'goldTile'],
    ['positive', 'mintTile'],
    ['focus', 'irisTile'],
  ] as const)('AKSES-2: the light %s icon has a contrast of 4.5 or more on %s', (icon, tile) => {
    expect(contrast(scheme, icon, tile, 'light')).toBeGreaterThanOrEqual(4.5);
    expect(BACKGROUNDS.map((name) => colors[scheme][name])).not.toContain(colors[scheme][tile]);
  });

  it.each(['primary', 'pressed'] as const)('AKSES-2: the text is readable on %s', (button) => {
    expect(contrast(scheme, 'onPrimary', button)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(BACKGROUNDS)('the border on %s has a contrast of 3 or more', (background) => {
    expect(contrast(scheme, 'border', background)).toBeGreaterThanOrEqual(3);
  });
});
