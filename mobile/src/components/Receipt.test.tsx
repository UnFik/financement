import { render, screen } from '@testing-library/react-native';
import { parseLocalDate } from '@/domain/localDate';
import { formatMoney, largestEntry } from '@/domain/money';
import { resetWindow, setWindow } from '@/test/setWindow';
import { Receipt } from './Receipt';

const amount = formatMoney(largestEntry);
const record = {
  kind: 'adjustment',
  id: 'r1',
  date: parseLocalDate('2026-12-21'),
  wallet: { name: 'Tunai' },
} as const;

describe.each([1, Math.fround(1.3), 2])('a receipt with text at %d times', (fontScale) => {
  beforeEach(() => setWindow({ width: 360, height: 640, fontScale }));
  afterEach(resetWindow);

  it('AKSES-3: keeps the amount of a value row on one line', async () => {
    await render(
      <Receipt
        record={record}
        amount="Rp 1"
        type="Transfer"
        values={[
          { label: 'Biaya transfer', value: amount },
          { label: 'Dari', value: 'Rekening Utama' },
        ]}
      />,
    );
    const fee = screen.getByText(amount);
    expect(fee).toHaveProp('numberOfLines', 1);
    expect(fee).toHaveProp('adjustsFontSizeToFit', true);
    expect(screen.getByText('Rekening Utama').props.numberOfLines).toBeUndefined();
  });
});
