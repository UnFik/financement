const light = {
  ink: '#19191C',
  canvas: '#FFFFFF',
  muted: '#605D69',
  surface: '#F6F6F7',
  key: '#E8E8EB',
  panel: '#F5F5F7',
  line: '#ECECEF',
  track: '#E5E5EA',
  alert: '#AD2448',
  warm: '#FFF4DD',
  late: '#944700',
  primary: '#19191C',
  onPrimary: '#FFFFFF',
  pressed: '#393941',
  focus: '#5943CA',
  positive: '#006B58',
  tint: '#EDE9FF',
  border: '#827E8D',
  rose: '#F87898',
  mint: '#4ED6B6',
  gold: '#FFBC5D',
  iris: '#AA91FF',
};

export type Colors = typeof light;
export type ColorName = keyof Colors;
export type Scheme = 'light' | 'dark';

const dark: Colors = {
  ink: '#F9F9FC',
  canvas: '#14141C',
  muted: '#C4C2D0',
  surface: '#24242F',
  key: '#323240',
  panel: '#1D1D28',
  line: '#404052',
  track: '#464654',
  alert: '#FF97AE',
  warm: '#392D23',
  late: '#FFD496',
  primary: '#D4FA75',
  onPrimary: '#14141C',
  pressed: '#B1D755',
  focus: '#C3B6FF',
  positive: '#74E7CC',
  tint: '#322E49',
  border: '#9391A4',
  rose: '#F87898',
  mint: '#4ED6B6',
  gold: '#FFBC5D',
  iris: '#AA91FF',
};

export const colors: Record<Scheme, Colors> = { light, dark };
