import type { ReactNode } from 'react';
import { Circle, Rect } from 'react-native-svg';
import type { IconName } from './Icon';
import { Badge, Cloud, Coin, Phone, Sign, type BadgeTone } from './pictureParts';
import { colors as schemes, useTheme } from '@/theme';

export type SyncPictureName =
  | 'attention'
  | 'camera'
  | 'code'
  | 'erase'
  | 'join'
  | 'locked'
  | 'question'
  | 'stopped'
  | 'syncDone'
  | 'syncOffline'
  | 'syncing'
  | 'upload';

export const syncPictures: Record<SyncPictureName, () => ReactNode> = {
  upload: () => (
    <PhoneAndCloud badge="up">
      <SmallCard x={200} y={216} color="mint" />
      <SmallCard x={322} y={236} color="rose" />
    </PhoneAndCloud>
  ),
  syncing: () => (
    <PhoneAndCloud badge="sync">
      <SmallCard x={200} y={218} color="gold" />
      <SmallCard x={270} y={240} color="mint" />
      <SmallCard x={328} y={214} color="rose" />
    </PhoneAndCloud>
  ),
  syncOffline: () => <SafePhone badge="offline" />,
  stopped: () => <SafePhone badge="close" />,
  attention: () => (
    <PhoneAndCloud badge="attention" tone="late">
      <Dots x={215} />
    </PhoneAndCloud>
  ),
  question: () => (
    <>
      <RecordPhone x={66} isMarked />
      <RecordPhone x={212} isMarked />
      <Coin x={33} y={233} size={19} color="mint" />
      <Badge x={200} y={201} icon="question" tone="primary" />
    </>
  ),
  syncDone: () => (
    <>
      <RecordPhone x={40} y={136} />
      <RecordPhone x={238} y={136} />
      <Cloud x={144} y={120} />
      <Badge x={200} y={201} icon="check" tone="primary" />
    </>
  ),
  join: () => (
    <>
      <RecordPhone x={58} />
      <Cloud x={238} y={124} />
      <SmallCard x={232} y={212} color="iris" />
      <SmallCard x={298} y={212} color="mint" />
      <SmallCard x={232} y={246} color="gold" />
      <SmallCard x={298} y={246} color="rose" />
      <Badge x={203} y={199} icon="add" tone="primary" />
    </>
  ),
  code: () => <CodeSheet />,
  locked: () => <LockedPhone />,
  camera: () => <Camera />,
  erase: () => (
    <>
      <RecordPhone x={139} />
      <Coin x={84} y={234} size={19} color="mint" />
      <Badge x={254} y={256} icon="delete" tone="alert" />
    </>
  ),
};

const rows = [
  { color: 'mint', offset: 82 },
  { color: 'gold', offset: 112 },
  { color: 'rose', offset: 142 },
] as const;

interface RecordPhoneProps {
  x: number;
  y?: number;
  isMarked?: boolean;
}

function RecordPhone({ x, y = 118, isMarked = false }: RecordPhoneProps) {
  const { colors } = useTheme();
  return (
    <>
      <Phone x={x} y={y} width={122} />
      <Rect x={x + 11} y={y + 23} width={100} height={48} rx={12} fill={colors.iris} />
      <Rect x={x + 21} y={y + 34} width={30} height={5} rx={2.5} fill={schemes.light.canvas} />
      <Rect x={x + 21} y={y + 47} width={62} height={9} rx={4.5} fill={schemes.light.canvas} />
      {isMarked && <Rect x={x + 7} y={y + 107} width={108} height={32} rx={9} fill={colors.warm} />}
      {rows.map(({ color, offset }) => (
        <RecordLine
          key={color}
          x={x + 11}
          y={y + offset}
          color={color}
          isMarked={isMarked && color === 'gold'}
        />
      ))}
    </>
  );
}

interface RecordLineProps {
  x: number;
  y: number;
  color: 'mint' | 'gold' | 'rose';
  isMarked: boolean;
}

function RecordLine({ x, y, color, isMarked }: RecordLineProps) {
  const { colors } = useTheme();
  return (
    <>
      <Rect x={x} y={y} width={22} height={22} rx={7} fill={colors[color]} />
      <Rect x={x + 29} y={y + 4} width={37} height={5} rx={2.5} fill={colors.ink} />
      <Rect x={x + 29} y={y + 13} width={24} height={4} rx={2} fill={colors.key} />
      <Rect
        x={x + 80}
        y={y + 8}
        width={20}
        height={5}
        rx={2.5}
        fill={colors[isMarked ? 'late' : 'key']}
      />
    </>
  );
}

interface SmallCardProps {
  x: number;
  y: number;
  color: 'mint' | 'gold' | 'rose' | 'iris';
}

function SmallCard({ x, y, color }: SmallCardProps) {
  const { colors } = useTheme();
  return (
    <>
      <Rect x={x} y={y} width={58} height={26} rx={8} fill={colors.canvas} />
      <Rect x={x + 5} y={y + 5} width={16} height={16} rx={5} fill={colors[color]} />
      <Rect x={x + 27} y={y + 8} width={22} height={4} rx={2} fill={colors.ink} />
      <Rect x={x + 27} y={y + 16} width={14} height={3} rx={1.5} fill={colors.key} />
    </>
  );
}

function Dots({ x }: { x: number }) {
  const { colors } = useTheme();
  return [0, 16, 32].map((offset) => (
    <Circle key={offset} cx={x + offset} cy={246} r={3} fill={colors.muted} />
  ));
}

interface PhoneAndCloudProps {
  badge: IconName;
  tone?: BadgeTone;
  children: ReactNode;
}

function PhoneAndCloud({ badge, tone = 'primary', children }: PhoneAndCloudProps) {
  return (
    <>
      <RecordPhone x={66} />
      <Coin x={37} y={225} size={19} color="mint" />
      <Cloud x={240} y={130} />
      {children}
      <Badge x={295} y={205} icon={badge} tone={tone} />
    </>
  );
}

function SafePhone({ badge }: { badge: IconName }) {
  const { colors } = useTheme();
  return (
    <>
      <RecordPhone x={66} />
      <Coin x={37} y={225} size={19} color="mint" />
      <Circle
        cx={188}
        cy={218}
        r={16}
        fill={colors.positive}
        stroke={colors.tint}
        strokeWidth={4}
      />
      <Sign x={180} y={210} icon="check" color={colors.onPrimary} scale={0.66} />
      <Cloud x={246} y={130} isFaint />
      <Dots x={221} />
      <Dots x={293} />
      <Badge x={301} y={206} icon={badge} tone="primary" />
    </>
  );
}

const groups = [
  { x: 118, y: 172, color: 'mintTile' },
  { x: 162, y: 172, color: 'goldTile' },
  { x: 206, y: 172, color: 'roseTile' },
  { x: 250, y: 172, color: 'irisTile' },
  { x: 118, y: 208, color: 'mintTile' },
  { x: 162, y: 208, color: 'goldTile' },
  { x: 206, y: 208, color: 'roseTile' },
] as const;

function CodeSheet() {
  const { colors } = useTheme();
  return (
    <>
      <Phone x={96} y={122} width={208} hasSpeaker={false} />
      <Rect x={118} y={146} width={72} height={8} rx={4} fill={colors.ink} />
      {groups.map(({ x, y, color }) => (
        <Rect key={`${x} ${y}`} x={x} y={y} width={34} height={22} rx={7} fill={colors[color]} />
      ))}
      <Rect x={118} y={254} width={120} height={6} rx={3} fill={colors.key} />
      <Coin x={53} y={215} size={19} color="mint" />
      <Badge x={305} y={207} icon="key" tone="primary" />
    </>
  );
}

function LockedPhone() {
  const { colors } = useTheme();
  return (
    <>
      <Cloud x={20} y={152} />
      <Phone x={136} width={128} />
      <Circle cx={200} cy={182} r={34} fill={colors.warm} />
      <Sign x={182} y={163} icon="lock" color={colors.late} scale={1.5} />
      {[232, 258, 284].map((y) => (
        <Rect key={y} x={147} y={y} width={18} height={18} rx={6} fill={colors.key} />
      ))}
      {[232, 258, 284].map((y) => (
        <Rect key={y} x={172} y={y + 6} width={58} height={6} rx={3} fill={colors.key} />
      ))}
      <Coin x={349} y={235} size={19} color="mint" />
      <Badge x={265} y={219} icon="key" tone="primary" />
    </>
  );
}

function Camera() {
  const { colors } = useTheme();
  return (
    <>
      <Rect
        x={161}
        y={132}
        width={58}
        height={34}
        rx={10}
        fill={colors.gold}
        stroke={colors.ink}
        strokeWidth={2.5}
      />
      <Rect
        x={109}
        y={151}
        width={182}
        height={122}
        rx={22}
        fill={colors.iris}
        stroke={colors.ink}
        strokeWidth={2.5}
      />
      <Circle cx={201} cy={212} r={38} fill={colors.canvas} stroke={colors.ink} strokeWidth={2.5} />
      <Circle cx={201} cy={212} r={20} fill={colors.mint} stroke={colors.ink} strokeWidth={2.5} />
      <Rect x={256} y={171} width={18} height={10} rx={5} fill={schemes.light.canvas} />
      <Badge x={276} y={266} icon="close" tone="late" />
    </>
  );
}
