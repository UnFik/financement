import type { TextStyle } from 'react-native';
import type { FontFamily } from './fonts';

interface FontStyle extends TextStyle {
  fontFamily: FontFamily;
  fontSize: number;
}

const regular = (fontSize: number): FontStyle => ({ fontFamily: 'Manrope_400Regular', fontSize });
const medium = (fontSize: number): FontStyle => ({ fontFamily: 'Manrope_500Medium', fontSize });
const semiBold = (fontSize: number): FontStyle => ({ fontFamily: 'Manrope_600SemiBold', fontSize });
const bold = (fontSize: number): FontStyle => ({ fontFamily: 'Manrope_700Bold', fontSize });

export const textStyles = {
  amountEntry: { ...semiBold(53), fontVariant: ['tabular-nums'] },
  amountTotal: { ...semiBold(40), fontVariant: ['tabular-nums'] },
  keyDigit: semiBold(26),
  keyTriple: semiBold(20),
  titleOnboarding: bold(28),
  titleSection: bold(21),
  titleItem: medium(20),
  titlePage: bold(19),
  titleDialog: semiBold(18),
  bodyBold: bold(17),
  bodyStrong: semiBold(17),
  bodyLead: medium(17),
  bodyHeading: bold(16),
  bodyLabel: semiBold(16),
  bodyRegular: regular(16),
  detailStrong: bold(15),
  detailValue: semiBold(15),
  detailMuted: medium(15),
  detailCaption: medium(14),
  navigationLabel: semiBold(12),
} satisfies Record<string, FontStyle>;

export type TextStyleName = keyof typeof textStyles;
