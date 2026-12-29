import { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Coin, Glyph, Phone, Picture } from '@/components/pictureParts';
import { t } from '@/i18n';
import { colors as schemes, textStyles, useTheme, type ColorName } from '@/theme';

export function WelcomePicture() {
  const { colors } = useTheme();
  return (
    <Picture>
      <Phone x={128} width={144} />
      <Rect x={142} y={142} width={116} height={58} rx={14} fill={colors.iris} />
      <Rect x={154} y={154} width={36} height={6} rx={3} fill={schemes.light.canvas} />
      <Rect x={154} y={170} width={74} height={11} rx={5.5} fill={schemes.light.canvas} />
      <Line y={214} color="rose" width={77.4} />
      <Line y={244} color="gold" width={53.3} />
      <Line y={274} color="mint" width={30.1} />
      <G x={24} y={138}>
        <Label
          width={122}
          title={t('onboarding.pictureRecord')}
          detail={t('onboarding.pictureRecordAmount')}
          tile="roseTile"
        />
        <Glyph
          path="M21 23C19 21.67 19.33 20 22 18M27 23C25 21.67 25.33 20 28 18M32 27L39 18M17 28L39 28C37.67 34.67 34 38 28 38C22 38 18.33 34.67 17 28Z"
          color={schemes.light.alert}
        />
      </G>
      <G x={262} y={176}>
        <Label
          width={116}
          title={t('onboarding.pictureBill')}
          detail={t('onboarding.pictureBillDate')}
          tile="mintTile"
        />
        <Glyph
          path="M18 25C24 20 32 20 38 25M21 30C25 26 31 26 35 30M24.5 35C26.5 33 29.5 33 31.5 35M28 37L28.2 37"
          color={schemes.light.positive}
        />
      </G>
      <Coin x={84} y={242} size={24} color="mint" />
      <Coin x={317} y={141} size={17} color="gold" />
      <Circle
        cx={268}
        cy={264}
        r={25.5}
        fill={colors.primary}
        stroke={colors.tint}
        strokeWidth={5}
      />
      <Glyph path="M259 264L277 264M268 255L268 273" color={colors.onPrimary} width={2.5} />
      <Glyph
        path="M36 121L46 121M41 116L41 126M352 137L362 137M357 132L357 142"
        color={colors.focus}
        width={2.5}
      />
    </Picture>
  );
}

export function PrivacyPicture() {
  const { colors } = useTheme();
  return (
    <Picture>
      <Phone x={132} width={136} />
      <Path
        d="M200 150L237 163L237 192C237 216 221 232 200 242C179 232 163 216 163 192L163 163L200 150Z"
        fill={colors.mint}
        stroke={schemes.light.ink}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Glyph path="M184 196L195 207L216 184" color={schemes.light.ink} width={3.5} />
      <Rect x={156} y={260} width={88} height={8} rx={4} fill={colors.key} />
      <Rect x={172} y={276} width={56} height={7} rx={3.5} fill={colors.key} />
      <Rect x={34} y={190} width={86} height={70} rx={18} fill={colors.gold} />
      <Rect x={46} y={204} width={48} height={5} rx={2.5} fill={schemes.light.canvas} />
      <Rect x={88} y={216} width={32} height={24} rx={12} fill={schemes.light.canvas} />
      <Circle cx={101} cy={228} r={4} fill={colors.gold} />
      <Rect x={290} y={184} width={76} height={76} rx={20} fill={colors.canvas} />
      <Glyph
        path="M317 235C309 235 305 230 305 224C305 218 309 214 315 214C317 210 322 207 328 207C336 207 341 212 342 219C348 219 351 223 351 227C351 232 347 235 342 235L317 235Z"
        color={colors.muted}
        width={2.5}
      />
      <Glyph path="M308 200L350 242" color={colors.alert} width={2.5} />
      <Coin x={85} y={151} size={19} color="iris" />
      <Glyph
        path="M300 141L310 141M305 136L305 146M40 173L50 173M45 168L45 178"
        color={colors.focus}
        width={2.5}
      />
    </Picture>
  );
}

interface LineProps {
  y: number;
  color: 'rose' | 'gold' | 'mint';
  width: number;
}

function Line({ y, color, width }: LineProps) {
  const { colors } = useTheme();
  return (
    <>
      <Rect x={142} y={y} width={22} height={22} rx={8} fill={colors[color]} />
      <Rect x={172} y={y + 7} width={86} height={8} rx={4} fill={colors.track} />
      <Rect x={172} y={y + 7} width={width} height={8} rx={4} fill={colors[color]} />
    </>
  );
}

interface LabelProps {
  width: number;
  title: string;
  detail: string;
  tile: Extract<ColorName, 'roseTile' | 'mintTile'>;
}

function Label({ width, title, detail, tile }: LabelProps) {
  const { colors } = useTheme();
  const { fontFamily } = textStyles.detailCaption;
  return (
    <>
      <Rect width={width} height={56} rx={18} fill={colors.canvas} />
      <Rect x={6} y={6} width={44} height={44} rx={14} fill={colors[tile]} />
      <SvgText x={58} y={23} fontFamily={fontFamily} fontSize={14} fill={colors.ink}>
        {title}
      </SvgText>
      <SvgText x={58} y={43} fontFamily={fontFamily} fontSize={14} fill={colors.muted}>
        {detail}
      </SvgText>
    </>
  );
}
