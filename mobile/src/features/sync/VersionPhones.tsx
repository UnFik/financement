import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { IconTile } from '@/components/IconTile';
import { useChangeTime } from '@/hooks/useChangeTime';
import { t } from '@/i18n';
import { gap, inset, margin, radius, useTheme } from '@/theme';
import type { Look } from './questionVersions';

const PHONE_HEIGHT = 280;
const PHONE_WIDTH = 220;

type TimeKind = 'changed' | 'added' | 'plain' | 'time';

export interface PhoneView {
  readonly id: string;
  readonly phone: string;
  readonly caption: string;
  readonly value: string;
  readonly others: readonly string[];
  readonly time: number | null;
  readonly timeKind?: TimeKind;
  readonly isDeleted: boolean;
  readonly state: string;
  readonly isInUse: boolean;
  readonly look: Look;
}

export function VersionPhones({ phones }: { phones: readonly PhoneView[] }) {
  return (
    <View style={styles.phones}>
      {phones.map((view) => (
        <VersionPhone key={view.id} view={view} />
      ))}
    </View>
  );
}

function VersionPhone({ view }: { view: PhoneView }) {
  const { colors } = useTheme();
  const changeTime = useChangeTime();
  const { isDeleted, isInUse, phone, look, time, caption, value, others, state } = view;
  const kind = isDeleted ? 'plain' : (view.timeKind ?? 'changed');
  const timeText = time === null ? null : versionTime(changeTime(time), kind);
  return (
    <View
      accessible
      accessibilityLabel={[phone, caption, value, ...others, timeText, state]
        .filter(Boolean)
        .join(', ')}
      style={[styles.phone, { backgroundColor: colors.canvas, borderColor: colors.ink }]}
    >
      <View style={[styles.speaker, { backgroundColor: colors.key }]} />
      <AppText variant="bodyRegular" color="muted" style={styles.center}>
        {phone}
      </AppText>
      <IconTile name={look.icon} tone={look.tone} />
      <View style={styles.texts}>
        <AppText variant="detailCaption" style={styles.center}>
          {caption}
        </AppText>
        <AppText variant="titleSection" color={isDeleted ? 'muted' : 'ink'} style={styles.center}>
          {value}
        </AppText>
        {others.map((text) => (
          <AppText key={text} variant="detailCaption" style={styles.center}>
            {text}
          </AppText>
        ))}
        {timeText && (
          <AppText variant="bodyRegular" color="muted" style={styles.center}>
            {timeText}
          </AppText>
        )}
      </View>
      <View style={[styles.state, { backgroundColor: colors[isInUse ? 'tint' : 'surface'] }]}>
        <AppText variant="detailStrong" color={isInUse ? 'focus' : 'ink'} style={styles.center}>
          {state}
        </AppText>
      </View>
    </View>
  );
}

const versionTime = ({ text, isToday }: { text: string; isToday: boolean }, kind: TimeKind) => {
  if (kind === 'changed') return t('syncQuestions.changedAt', { time: text });
  if (kind === 'added') return t('syncBudgets.addedAt', { time: text });
  if (kind === 'time') return text;
  return isToday ? t('syncQuestions.deletedAt', { time: text }) : text;
};

const styles = StyleSheet.create({
  phones: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: inset.row,
    paddingTop: gap.inline,
    paddingHorizontal: margin.row,
  },
  phone: {
    flex: 1,
    maxWidth: PHONE_WIDTH,
    minHeight: PHONE_HEIGHT,
    alignItems: 'center',
    gap: gap.inline,
    borderTopLeftRadius: radius.choice,
    borderTopRightRadius: radius.choice,
    borderWidth: 2.5,
    borderBottomWidth: 0,
    paddingHorizontal: gap.inline,
    paddingBottom: inset.page,
  },
  speaker: { width: 30, height: 5, marginVertical: gap.inline, borderRadius: 3 },
  texts: { alignSelf: 'stretch', gap: gap.inline / 2 },
  center: { textAlign: 'center' },
  state: {
    alignSelf: 'stretch',
    borderRadius: radius.tile,
    paddingHorizontal: gap.inline / 2,
    paddingVertical: gap.inline / 2,
  },
});
