import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { t } from '@/i18n';
import { gap, inset, margin, useTheme } from '@/theme';
import { isLaterPart, laterParts } from './laterParts';
import { LaterPicture } from './LaterPicture';

const CONTENT_WIDTH = 600;

export function LaterScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { part } = useLocalSearchParams<{ part: string }>();
  const back = { label: t('common.back'), onPress: () => router.back() };
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader title={t('laterStage.title')} back={back} />
      <ScrollView contentContainerStyle={styles.content}>
        <LaterPicture />
        <View style={styles.texts}>
          {isLaterPart(part) && (
            <AppText variant="bodyLabel" style={styles.center}>
              {t(laterParts[part])}
            </AppText>
          )}
          <AppText variant="titleItem" accessibilityRole="header" style={styles.center}>
            {t('laterStage.whenReady')}
          </AppText>
          <AppText color="muted" style={styles.center}>
            {t('laterStage.text')}
          </AppText>
        </View>
        <View style={styles.button}>
          <Button {...back} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: CONTENT_WIDTH,
    alignSelf: 'center',
    alignItems: 'center',
    gap: inset.page,
    paddingHorizontal: margin.button,
    paddingVertical: inset.page,
  },
  texts: { alignSelf: 'stretch', gap: gap.inline },
  center: { textAlign: 'center' },
  button: { alignSelf: 'stretch' },
});
