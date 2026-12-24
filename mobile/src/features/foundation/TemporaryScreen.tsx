import { usePathname } from 'expo-router';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { inset, useTheme } from '@/theme';

export function TemporaryScreen() {
  const { colors } = useTheme();
  const path = usePathname();
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <AppText variant="titlePage" accessibilityRole="header">
        {path}
      </AppText>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'center', padding: inset.page },
});
