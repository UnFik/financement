import { CameraView } from 'expo-camera';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { PageHeader } from '@/components/PageHeader';
import { t } from '@/i18n';
import { colors as schemes, inset, margin, radius, touchTarget, useTheme } from '@/theme';

interface ScanPageProps {
  isPaused: boolean;
  onText: (text: string) => void;
  onBack: () => void;
}

const FRAME = 240;
const CORNER = 40;
const LINE = 4;

export function ScanPage({ isPaused, onText, onBack }: ScanPageProps) {
  const { scheme } = useTheme();
  const color = scheme === 'dark' ? 'ink' : 'canvas';
  return (
    <SafeAreaView style={styles.page}>
      <PageHeader
        title={t('syncPhones.connect')}
        color={color}
        back={{ label: t('common.back'), onPress: onBack }}
      />
      <View style={styles.camera}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={isPaused ? undefined : ({ data }) => onText(data)}
        />
        <View style={styles.frame}>
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
        </View>
        <View style={styles.hint}>
          <AppText variant="bodyLabel" color={color} style={styles.text}>
            {t('syncPhones.scan')}
          </AppText>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: schemes.dark.canvas },
  camera: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    gap: inset.page,
    padding: margin.button,
  },
  frame: { width: FRAME, height: FRAME },
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    borderColor: schemes.dark.primary,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: LINE,
    borderLeftWidth: LINE,
    borderTopLeftRadius: radius.tile,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: LINE,
    borderRightWidth: LINE,
    borderTopRightRadius: radius.tile,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: LINE,
    borderLeftWidth: LINE,
    borderBottomLeftRadius: radius.tile,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: LINE,
    borderRightWidth: LINE,
    borderBottomRightRadius: radius.tile,
  },
  hint: {
    minHeight: touchTarget,
    alignSelf: 'stretch',
    justifyContent: 'center',
    borderRadius: radius.sheet,
    paddingHorizontal: inset.row,
    paddingVertical: inset.row / 2,
    backgroundColor: schemes.dark.canvas,
  },
  text: { textAlign: 'center' },
});
