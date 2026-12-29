import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AccountPage } from '@/components/AccountPage';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { InfoCard } from '@/components/InfoCard';
import { ListRow } from '@/components/ListRow';
import { usePhones } from '@/hooks/queries/useSyncState';
import { useBack } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { ActiveGate } from './ActiveGate';
import { shownPhones, type ShownPhone } from './phoneNames';

export function PhonesScreen() {
  return <ActiveGate>{() => <Phones />}</ActiveGate>;
}

function Phones() {
  const router = useRouter();
  const goBack = useBack();
  const { data: phones, error } = usePhones();
  const [asked, setAsked] = useState<ShownPhone | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  if (error) throw error;
  if (!phones) return <AccountPage header={t('sync.rowPhones')} onBack={goBack} />;

  const isOnly = phones.length === 1;
  const count = isOnly
    ? t('syncPhones.phonesOne')
    : t('syncPhones.phonesCount', { count: phones.length });
  return (
    <>
      <AccountPage
        header={t('sync.rowPhones')}
        onBack={goBack}
        footer={
          <>
            <Button
              label={t('syncPhones.connect')}
              onPress={() => router.navigate('/account/sync/phones/connect')}
            />
            {isOnly && (
              <Button
                label={t('syncPhones.phonesOneCode')}
                variant="second"
                onPress={() => router.navigate('/account/sync/code')}
              />
            )}
          </>
        }
      >
        <View style={styles.count}>
          <AppText variant="detailCaption" color="muted">
            {count}
          </AppText>
        </View>
        <View>
          {shownPhones(phones).map((phone) => (
            <ListRow
              key={phone.id}
              title={phone.name}
              detail={phone.detail}
              icon="phone"
              tone="lilac"
              amount={t(phone.isThisPhone ? 'syncPhones.phonesThis' : 'syncPhones.remove')}
              amountColor={phone.isThisPhone ? 'muted' : 'focus'}
              accessibilityLabel={
                phone.isThisPhone
                  ? undefined
                  : t('syncPhones.rowOf', {
                      action: t('syncPhones.remove'),
                      phone: phone.name,
                      detail: phone.detail,
                    })
              }
              onPress={
                phone.isThisPhone
                  ? undefined
                  : () => {
                      setAsked(phone);
                      setIsOpen(true);
                    }
              }
            />
          ))}
        </View>
        <InfoCard text={t(isOnly ? 'syncPhones.phonesOneInfo' : 'syncPhones.phonesUnknown')} />
      </AccountPage>
      {asked && (
        <ConfirmSheet
          isOpen={isOpen}
          icon="phone"
          question={t('syncPhones.removeAsk', { phone: asked.name })}
          effect={t('syncPhones.removeAskText')}
          confirmLabel={t('account.deleteNext')}
          cancelLabel={t('common.cancel')}
          onConfirm={() => {
            setIsOpen(false);
            router.navigate({
              pathname: '/account/sync/phones/[id]/remove',
              params: { id: asked.id },
            });
          }}
          onCancel={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({ count: { paddingHorizontal: margin.row } });
