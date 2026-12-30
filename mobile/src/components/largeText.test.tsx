import { render, screen } from '@testing-library/react-native';
import { resetWindow, setWindow } from '@/test/setWindow';
import { isLargeText } from './largeText';
import { ListRow } from './ListRow';

const ANDROID_130 = Math.fround(1.3);
const amount = 'Rp 999.999.999.999';

afterEach(resetWindow);

it('AKSES-3: counts the 130% of Android as large text', () => {
  expect(ANDROID_130).toBeLessThan(1.3);
  expect([1, 1.15, ANDROID_130, 2].map(isLargeText)).toEqual([false, false, true, true]);
});

it('AKSES-3: puts the amount under the name at 130%, so that the words stay whole', async () => {
  await setWindow({ width: 360, height: 640, fontScale: ANDROID_130 });
  await render(<ListRow title="Jumbo" amount={amount} />);

  expect(screen.getByText(amount)).not.toHaveStyle({ maxWidth: '70%' });
});
