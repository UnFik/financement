import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import type { SyncNotice } from '@/data/sync/status';
import { useCloseNotices } from '@/hooks/queries/useSyncState';
import { t } from '@/i18n';
import { gap, inset, margin, radius, touchTarget, useTheme } from '@/theme';
import { noticeTexts, shownNotices } from './noticeTexts';

export function PhoneNotices({ notices }: { notices: readonly SyncNotice[] }) {
  const { colors } = useTheme();
  const router = useRouter();
  const close = useCloseNotices();
  return shownNotices(notices).map(({ notice, isOwnExit, ids }) => {
    const { title, text } = noticeTexts(notice, isOwnExit);
    const isWallet = notice.kind === 'wallet_activated';
    return (
      <View key={notice.id} style={[styles.card, { backgroundColor: colors.tint }]}>
        <View style={styles.top}>
          <View style={[styles.circle, { backgroundColor: colors.canvas }]}>
            <Icon name={isWallet ? 'wallet' : 'phone'} color="focus" />
          </View>
          <View style={styles.texts}>
            <AppText variant="bodyLabel" accessibilityRole="header">
              {title}
            </AppText>
            <AppText variant="detailCaption">{text}</AppText>
          </View>
        </View>
        <View style={styles.buttons}>
          {!isWallet && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                close.send(ids);
                router.navigate('/account/sync/phones');
              }}
              style={[styles.link, { backgroundColor: colors.canvas }]}
            >
              <AppText variant="bodyLabel" color="focus" style={styles.label}>
                {t('syncPhones.noticePhones')}
              </AppText>
            </Pressable>
          )}
          <Button
            label={t('syncPhones.notice')}
            variant="text"
            isCompact
            onPress={() => close.send(ids)}
          />
        </View>
      </View>
    );
  });
}

const CIRCLE = 36;

const styles = StyleSheet.create({
  card: {
    gap: gap.stack,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: inset.row,
  },
  top: { flexDirection: 'row', gap: gap.stack },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: CIRCLE / 2,
  },
  texts: { flex: 1, gap: gap.inline / 2 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: gap.inline },
  link: {
    minHeight: touchTarget,
    flexShrink: 1,
    justifyContent: 'center',
    borderRadius: radius.sheet,
    paddingHorizontal: margin.card,
    paddingVertical: gap.stack,
  },
  label: { textAlign: 'center' },
});
