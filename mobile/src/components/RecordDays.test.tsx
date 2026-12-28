import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { RecordDays, type RecordDaysDay } from './RecordDays';
import type { RowRecord } from './RecordRow';

const today = parseLocalDate('2026-12-21');
const thursday = parseLocalDate('2026-12-17');
const row = (id: string, date: typeof today, whole: number) => ({
  record: {
    id,
    date,
    kind: whole < 0 ? ('expense' as const) : ('income' as const),
    name: id,
    wallet: { name: 'Tunai' },
    category: { icon: 'food' },
  },
  shownAmount: rupiah(whole),
});
const days: RecordDaysDay<RowRecord>[] = [
  {
    date: today,
    total: rupiah(-50_000),
    records: [row('Makan siang', today, -32_000), row('Kopi', today, -18_000)],
  },
  { date: thursday, total: null, records: [row('Bonus', thursday, 500_000)] },
];

describe('RecordDays', () => {
  it('PRD 2.1, TGL-1: the newest day is first, with "Hari ini" and "Kam, 17 Des"', async () => {
    await render(<RecordDays days={days} today={today} onOpen={jest.fn()} />);
    expect(
      screen.getAllByRole('header').map(({ props }) => props.accessibilityLabel as string),
    ).toEqual(['Hari ini, −Rp\u00a050.000', 'Kam, 17 Des']);
    expect(
      screen.getAllByRole('button').map(({ props }) => props.accessibilityLabel as string),
    ).toEqual([
      'Makan siang, Tunai, −Rp\u00a032.000',
      'Kopi, Tunai, −Rp\u00a018.000',
      'Bonus, Tunai, +Rp\u00a0500.000',
    ]);
  });

  it('TGL-1, decision 97: only a day of a different year has the year', async () => {
    const [newYear, december] = [parseLocalDate('2027-01-01'), parseLocalDate('2026-12-31')];
    await render(
      <RecordDays
        days={[newYear, december].map((date) => ({
          date,
          total: null,
          records: [row(date, date, 1_000)],
        }))}
        today={parseLocalDate('2027-01-02')}
        onOpen={jest.fn()}
      />,
    );
    expect(
      screen.getAllByRole('header').map(({ props }) => props.accessibilityLabel as string),
    ).toEqual(['Jum, 1 Jan', 'Kam, 31 Des 2026']);
  });

  it('PRD 2.1: opens a record, and shows the detail that the page gives', async () => {
    const onOpen = jest.fn();
    await render(
      <RecordDays
        days={days}
        today={today}
        detailOf={({ id }) => `Kategori ${id}`}
        onOpen={onOpen}
      />,
    );
    await fireEvent.press(screen.getByText('Kategori Kopi'));
    expect(onOpen).toHaveBeenCalledWith('Kopi');
  });

  it('UMUM-3: shows the parts of the page above and below, and the empty text', async () => {
    await render(
      <RecordDays
        days={[]}
        today={today}
        header={<Text>Atas</Text>}
        footer={<Text>Bawah</Text>}
        empty={<Text>Kosong</Text>}
        onOpen={jest.fn()}
      />,
    );
    for (const text of ['Atas', 'Kosong', 'Bawah']) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
  });
});
