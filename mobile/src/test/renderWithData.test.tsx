import { useQuery } from '@tanstack/react-query';
import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { todayOf } from '@/data/context';
import { useData } from '@/hooks/DataProvider';
import { createTestData } from './createTestData';
import { renderWithData } from './renderWithData';

function Sample() {
  const { database } = useData();
  const { data } = useQuery({
    queryKey: ['sample'],
    queryFn: () => database.first<{ value: string }>("SELECT value FROM settings WHERE key = 'a'"),
  });
  return <Text>{data?.value}</Text>;
}

describe('test tools', () => {
  it('shows a value from the database', async () => {
    const data = await createTestData();
    await data.database.run("INSERT INTO settings VALUES ('a', 'Contoh')");
    await renderWithData(<Sample />, data);
    expect(await screen.findByText('Contoh')).toBeOnTheScreen();
  });

  it('has a clock and a time zone that a test can set', async () => {
    const data = await createTestData();
    expect(todayOf(data)).toBe('2026-12-21');
    data.setNow('2026-12-31T23:30:00+07:00');
    expect(todayOf(data)).toBe('2026-12-31');
    data.setTimeZone('Asia/Jayapura');
    expect(todayOf(data)).toBe('2027-01-01');
    expect(data.newId()).not.toBe(data.newId());
  });
});
