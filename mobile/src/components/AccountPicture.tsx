import type { ReactNode } from 'react';
import { Circle, Rect } from 'react-native-svg';
import type { IconName } from './Icon';
import {
  Badge,
  Cloud,
  Coin,
  Glyph,
  Phone,
  Picture,
  Sign,
  Sparks,
  type BadgeTone,
} from './pictureParts';
import { syncPictures, type SyncPictureName } from './syncPictures';
import { colors as schemes, useTheme } from '@/theme';

export type AccountPictureName =
  | SyncPictureName
  | 'accounts'
  | 'deleted'
  | 'link'
  | 'mail'
  | 'mailDone'
  | 'noAnswer'
  | 'offline'
  | 'signIn'
  | 'signedOut'
  | 'wait';

const pictures: Record<AccountPictureName, () => ReactNode> = {
  ...syncPictures,
  accounts: () => <TwoPhones badge="profile" />,
  signIn: () => <TwoPhones badge="swap" />,
  signedOut: () => <OnePhone glyph="profile" badge="signOut" tone="focus" />,
  wait: () => <OnePhone glyph="lock" badge="clock" tone="late" />,
  deleted: () => <OnePhone glyph="profile" badge="delete" tone="alert" />,
  mail: () => <Envelope badge="next" tone="focus" />,
  mailDone: () => <Envelope badge="check" tone="positive" />,
  link: () => <Envelope badge="close" tone="alert" />,
  offline: () => <Server badge="internet" tone="late" />,
  noAnswer: () => <Server badge="warning" tone="late" />,
};

export function AccountPicture({ name }: { name: AccountPictureName }) {
  return (
    <Picture>
      {pictures[name]()}
      <Sparks />
    </Picture>
  );
}

const rows = [
  { y: 214, color: 'mint', width: 46 },
  { y: 242, color: 'gold', width: 34 },
  { y: 270, color: 'rose', width: 20 },
] as const;

function FilledPhone({ x }: { x: number }) {
  const { colors } = useTheme();
  return (
    <>
      <Phone x={x} width={112} />
      <Rect x={x + 13} y={144} width={86} height={54} rx={14} fill={colors.iris} />
      <Rect x={x + 25} y={156} width={28} height={6} rx={3} fill={schemes.light.canvas} />
      <Rect x={x + 25} y={172} width={54} height={10} rx={5} fill={schemes.light.canvas} />
      {rows.map(({ y, color, width }) => (
        <Row key={y} x={x + 13} y={y} color={color} width={width} />
      ))}
    </>
  );
}

interface RowProps {
  x: number;
  y: number;
  color: 'rose' | 'gold' | 'mint';
  width: number;
}

function Row({ x, y, color, width }: RowProps) {
  const { colors } = useTheme();
  return (
    <>
      <Rect x={x} y={y} width={20} height={20} rx={7} fill={colors[color]} />
      <Rect x={x + 28} y={y + 6} width={58} height={8} rx={4} fill={colors.track} />
      <Rect x={x + 28} y={y + 6} width={width} height={8} rx={4} fill={colors[color]} />
    </>
  );
}

function TwoPhones({ badge }: { badge: IconName }) {
  const { colors } = useTheme();
  return (
    <>
      <FilledPhone x={78} />
      <FilledPhone x={210} />
      <Rect x={18} y={208} width={74} height={62} rx={16} fill={colors.gold} />
      <Rect x={30} y={221} width={40} height={5} rx={2.5} fill={schemes.light.canvas} />
      <Rect x={64} y={232} width={28} height={22} rx={11} fill={schemes.light.canvas} />
      <Circle cx={76} cy={243} r={4} fill={colors.gold} />
      <Coin x={344} y={192} size={18} color="mint" />
      <Rect x={308} y={224} width={74} height={58} rx={16} fill={colors.canvas} />
      <Rect x={322} y={250} width={10} height={18} rx={3} fill={colors.iris} />
      <Rect x={340} y={238} width={10} height={30} rx={3} fill={colors.mint} />
      <Rect x={358} y={244} width={10} height={24} rx={3} fill={colors.rose} />
      <Badge x={200} y={212} icon={badge} tone="primary" />
    </>
  );
}

interface BadgedProps {
  badge: IconName;
  tone: BadgeTone;
}

function OnePhone({ glyph, badge, tone }: BadgedProps & { glyph: IconName }) {
  const { colors } = useTheme();
  return (
    <>
      <Phone x={128} width={144} />
      <Rect x={152} y={148} width={96} height={86} rx={24} fill={colors.iris} />
      <Sign x={176} y={167} icon={glyph} color={schemes.light.ink} scale={2} />
      <Rect x={156} y={252} width={88} height={8} rx={4} fill={colors.key} />
      <Rect x={170} y={270} width={60} height={8} rx={4} fill={colors.key} />
      <Coin x={84} y={234} size={22} color="mint" />
      <Coin x={322} y={210} size={18} color="gold" />
      <Badge x={262} y={246} icon={badge} tone={tone} />
    </>
  );
}

function Envelope({ badge, tone }: BadgedProps) {
  const { colors } = useTheme();
  return (
    <>
      <Rect
        x={104}
        y={138}
        width={192}
        height={134}
        rx={22}
        fill={colors.canvas}
        stroke={colors.ink}
        strokeWidth={2.5}
      />
      <Glyph path="M110 150L200 214L290 150" color={colors.ink} width={2.5} />
      <Rect x={124} y={236} width={58} height={8} rx={4} fill={colors.iris} />
      <Rect x={124} y={252} width={36} height={7} rx={3.5} fill={colors.key} />
      <Coin x={74} y={238} size={20} color="mint" />
      <Rect x={318} y={196} width={56} height={56} rx={16} fill={colors.canvas} />
      <Rect x={330} y={210} width={32} height={6} rx={3} fill={colors.gold} />
      <Rect x={330} y={226} width={22} height={6} rx={3} fill={colors.key} />
      <Badge x={284} y={264} icon={badge} tone={tone} />
    </>
  );
}

function Server({ badge, tone }: BadgedProps) {
  const { colors } = useTheme();
  return (
    <>
      <FilledPhone x={72} />
      {[204, 218, 232].map((x) => (
        <Circle key={x} cx={x} cy={206} r={3.5} fill={colors.muted} />
      ))}
      <Cloud x={246} y={174} />
      <Badge x={334} y={252} icon={badge} tone={tone} />
      <Badge x={176} y={264} icon="check" tone="positive" />
    </>
  );
}
