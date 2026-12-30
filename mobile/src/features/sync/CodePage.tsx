import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { AccountPage } from '@/components/AccountPage';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { t } from '@/i18n';
import { gap, margin, radius, useTheme } from '@/theme';
import { isLargeText } from '@/components/largeText';

interface CodePageProps {
  title: string;
  text: string;
  info: string;
  code: string;
  extra?: ReactNode;
  onSaved: () => void;
  onBack: () => void;
}

export function CodePage({ title, text, info, code, extra, onSaved, onBack }: CodePageProps) {
  return (
    <AccountPage
      header={t('sync.codeHeader')}
      onBack={onBack}
      title={title}
      text={text}
      footer={
        <>
          <Button label={t('sync.codeSaved')} onPress={onSaved} />
          {extra}
        </>
      }
    >
      <CodeGroups code={code} />
      <InfoCard icon="warning" tone="late" text={t('sync.codeWarning')} />
      <InfoCard text={info} />
    </AccountPage>
  );
}

function CodeGroups({ code }: { code: string }) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const width = isLargeText(fontScale) ? '48%' : '23%';
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      {code.split(' ').map((symbols, index) => (
        <View
          key={index}
          accessible
          accessibilityLabel={t('sync.codeGroup', {
            number: index + 1,
            symbols: symbols.split('').join(' '),
          })}
          style={[styles.group, { width }]}
        >
          <AppText variant="detailCaption" color="muted">
            {String(index + 1)}
          </AppText>
          <AppText variant="bodyStrong" selectable>
            {symbols}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: '2%',
    rowGap: gap.stack,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: margin.card,
  },
  group: { gap: gap.inline / 2 },
});
