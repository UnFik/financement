import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconTile } from '@/components/IconTile';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { Sheet } from '@/components/Sheet';
import type { SyncStatus } from '@/data/sync/status';
import { useKeepAndSignOut } from '@/hooks/queries/useSyncState';
import { useLeaveAccount } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { SyncCard } from './SyncCard';
import { changeText } from './syncTexts';

interface SignOutRowProps {
  status: SyncStatus;
  detail?: string;
}

export function SignOutRow({ status, detail }: SignOutRowProps) {
  const router = useRouter();
  const leave = useLeaveAccount();
  const [isAsking, setIsAsking] = useState(false);
  const signOut = useKeepAndSignOut(leave);
  const { state, lastSyncAt, unsentCount } = status;
  const hasCopy = state === 'active';
  const close = () => {
    if (!signOut.isPending) setIsAsking(false);
  };
  const text = !hasCopy
    ? t('sync.signOutTextNoCopy')
    : t(unsentCount > 0 ? 'sync.signOutText' : 'sync.signOutTextSent');
  return (
    <>
      <ListRow
        title={t('sync.rowSignOut')}
        detail={detail}
        icon="signOut"
        tone="rose"
        hasArrow
        onPress={() => {
          signOut.reset();
          setIsAsking(true);
        }}
      />
      <Sheet isOpen={isAsking} onRequestClose={close}>
        <View style={styles.content}>
          <IconTile name="signOut" tone="rose" />
          <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
            {t('sync.signOutQuestion')}
          </AppText>
          <AppText variant="detailMuted" color="muted" style={styles.center}>
            {text}
          </AppText>
        </View>
        {hasCopy && <SyncCard lastSyncAt={lastSyncAt} value={changeText(unsentCount)} isInSheet />}
        {signOut.error && <Notice kind="error" text={t('sync.signOutFailed')} />}
        <View style={styles.buttons}>
          <Button
            label={t('sync.signOutKeep')}
            isBusy={signOut.isPending}
            onPress={() => signOut.send()}
          />
          <Button
            label={t('sync.signOutDelete')}
            variant="danger"
            isDisabled={signOut.isPending}
            onPress={() => {
              setIsAsking(false);
              router.navigate('/account/sync/sign-out');
            }}
          />
          <Button
            label={t('common.cancel')}
            variant="text"
            isDisabled={signOut.isPending}
            onPress={close}
          />
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: gap.stack, paddingHorizontal: margin.button },
  center: { textAlign: 'center' },
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
