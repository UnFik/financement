import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { IconTile } from '@/components/IconTile';
import { useChangeTime } from '@/hooks/useChangeTime';
import { t } from '@/i18n';
import { gap, inset, margin, radius, useTheme } from '@/theme';
import { captionOf, otherValues, valueText } from './questionTexts';
import type { ShownQuestion, ShownVersion } from './questionVersions';

const PHONE_HEIGHT = 280;
const PHONE_WIDTH = 220;

export function VersionPhones({ shown }: { shown: ShownQuestion }) {
  return (
    <View style={styles.phones}>
      {shown.versions.map((version) => (
        <VersionPhone key={version.id} shown={shown} version={version} />
      ))}
    </View>
  );
}

function VersionPhone({ shown, version }: { shown: ShownQuestion; version: ShownVersion }) {
  const { colors } = useTheme();
  const changeTime = useChangeTime();
  const { isDeleted, isShown, phone, look, time } = version;
  const isInUse = shown.question.hasDeletion ? isDeleted : isShown;
  const timeText = time === null ? null : versionTime(changeTime(time), isDeleted);
  const state = stateText(shown, version);
  const value = valueText(shown, version);
  const caption = isDeleted
    ? captionOf(shown, shown.versions.find((other) => !other.isDeleted) ?? version)
    : captionOf(shown, version);
  const others = otherValues(version);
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

const versionTime = ({ text, isToday }: { text: string; isToday: boolean }, isDeleted: boolean) => {
  if (!isDeleted) return t('syncQuestions.changedAt', { time: text });
  return isToday ? t('syncQuestions.deletedAt', { time: text }) : text;
};

const stateText = ({ question }: ShownQuestion, { isDeleted, isShown }: ShownVersion) => {
  if (question.hasDeletion) return t(isDeleted ? 'syncQuestions.gone' : 'syncQuestions.exists');
  return t(isShown ? 'syncQuestions.inUse' : 'syncQuestions.notInUse');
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
