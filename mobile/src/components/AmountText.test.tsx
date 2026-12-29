import { render, screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { formatMoney, largestEntry } from '@/domain/money';
import { ChoiceList } from './ChoiceSheet';
import { ListRow } from './ListRow';
import { DayHeading } from './RecordDays';
import { SectionHeading } from './SectionHeading';

const amount = formatMoney(largestEntry);
const window = Dimensions.get('window');

const PLACES = [
  ['a row', () => <ListRow title="Kopi" amount={amount} />],
  ['a row with a type', () => <ListRow title="Lama" detail="Tunai" detailAmount={amount} />],
  ['the heading of a day', () => <DayHeading title="Hari ini" total={largestEntry} />],
  ['the heading of a part', () => <SectionHeading title="Hari ini" detail={amount} />],
  [
    'a choice of a wallet',
    () => (
      <ChoiceList
        title="Dompet"
        choices={[{ value: 'w1', title: 'Rekening Utama', detailAmount: amount }]}
        onSelect={jest.fn()}
      />
    ),
  ],
] as const;

describe.each([1, 2])('the largest amount with text at %d times', (fontScale) => {
  beforeEach(() => Dimensions.set({ window: { ...window, width: 360, fontScale } }));
  afterEach(() => Dimensions.set({ window }));

  it.each(PLACES)('AKSES-3: stays on one line in %s', async (_, place) => {
    await render(place());
    const text = screen.getByText(amount);
    expect(text).toHaveProp('numberOfLines', 1);
    expect(text).toHaveProp('adjustsFontSizeToFit', true);
  });
});
