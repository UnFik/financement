import { StyleSheet, View } from 'react-native';
import { AccountPage } from '@/components/AccountPage';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/Icon';
import { IconTile, type IconTone } from '@/components/IconTile';
import { InfoCard } from '@/components/InfoCard';
import { recordText } from '@/components/recordText';
import { t } from '@/i18n';
import { gap, margin, useTheme, type ColorName } from '@/theme';

interface ConsentPageProps {
  count: number;
  onAgree: () => void;
  onRefuse: () => void;
  onBack: () => void;
}

const TILE = 40;
const SMALL_ICON = 18;

export function ConsentPage({ count, onAgree, onRefuse, onBack }: ConsentPageProps) {
  return (
    <AccountPage
      header={t('sync.title')}
      onBack={onBack}
      picture="upload"
      title={t('sync.consentTitle')}
      text={t('sync.consentText')}
      footer={
        <>
          <Button label={t('sync.consentYes')} onPress={onAgree} />
          <Button label={t('sync.consentNo')} variant="second" onPress={onRefuse} />
        </>
      }
    >
      <View style={styles.facts}>
        <Fact
          icon="up"
          tone="lilac"
          title={t('sync.consentSent')}
          text={t('sync.consentSentText', { records: recordText(count) })}
        />
        <Fact
          icon="devices"
          tone="orange"
          title={t('sync.consentPurpose')}
          text={t('sync.consentPurposeText')}
        />
        <Fact
          icon="stop"
          tone="mint"
          title={t('sync.consentStop')}
          text={t('sync.consentStopText')}
          isLast
        />
      </View>
      <Heading text={t('sync.consentVisible')} />
      <Card>
        {[
          t('sync.consentVisibleEmail'),
          t('sync.consentVisibleSends'),
          t('sync.consentVisibleUse'),
          t('sync.consentVisibleItems'),
          t('sync.consentVisiblePhones'),
          t('sync.consentVisibleRemoval'),
          t('sync.consentVisibleKeys'),
          t('sync.consentVisibleShared'),
        ].map((text) => (
          <Point key={text} icon="show" color="muted" text={text} />
        ))}
      </Card>
      <Heading text={t('sync.consentHidden')} />
      <Card background="tint">
        <Point icon="lock" color="focus" text={t('sync.consentHiddenText')} />
      </Card>
      <InfoCard text={t('sync.consentAi')} />
      <InfoCard text={t('sync.consentStorage')} />
    </AccountPage>
  );
}

function Heading({ text }: { text: string }) {
  return (
    <AppText variant="bodyLabel" accessibilityRole="header" style={styles.heading}>
      {text}
    </AppText>
  );
}

function Point({ icon, color, text }: { icon: IconName; color: ColorName; text: string }) {
  return (
    <View style={styles.point}>
      <View style={styles.pointIcon}>
        <Icon name={icon} size={SMALL_ICON} color={color} />
      </View>
      <AppText variant="detailValue" style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

interface FactProps {
  icon: IconName;
  tone: IconTone;
  title: string;
  text: string;
  isLast?: boolean;
}

function Fact({ icon, tone, title, text, isLast = false }: FactProps) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={`${title}, ${text}`} style={styles.fact}>
      <View style={styles.rail}>
        <IconTile name={icon} tone={tone} size={TILE} />
        {!isLast && <View style={[styles.line, { backgroundColor: colors.line }]} />}
      </View>
      <View style={[styles.text, styles.factText]}>
        <AppText variant="detailCaption" color="muted">
          {title}
        </AppText>
        <AppText variant="bodyLabel">{text}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { paddingHorizontal: margin.row },
  fact: { flexDirection: 'row', gap: margin.card },
  rail: { alignItems: 'center' },
  line: { flex: 1, width: 2, minHeight: gap.stack, marginVertical: gap.inline / 2 },
  factText: { paddingBottom: gap.stack },
  heading: { paddingHorizontal: margin.row, marginTop: gap.inline },
  point: { flexDirection: 'row', gap: gap.inline },
  pointIcon: { paddingTop: 2 },
  text: { flex: 1 },
});
