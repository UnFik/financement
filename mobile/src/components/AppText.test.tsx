import { render, screen } from '@testing-library/react-native';
import { colors } from '@/theme';
import { AppText } from './AppText';

describe('AppText', () => {
  it('has the font and the colour of its style', async () => {
    await render(
      <AppText variant="titlePage" color="muted">
        Dompet
      </AppText>,
    );
    expect(screen.getByText('Dompet')).toHaveStyle({
      fontFamily: 'Manrope_700Bold',
      fontSize: 19,
      color: colors.light.muted,
    });
  });

  it('AKSES-3: follows the text size of the phone', async () => {
    await render(<AppText>Dompet</AppText>);
    const { allowFontScaling, maxFontSizeMultiplier, numberOfLines } =
      screen.getByText('Dompet').props;
    expect([allowFontScaling, maxFontSizeMultiplier, numberOfLines]).not.toContain(false);
    expect(maxFontSizeMultiplier).toBeUndefined();
    expect(numberOfLines).toBeUndefined();
  });
});
