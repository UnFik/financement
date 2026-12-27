import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { PageStack } from '@/components/PageStack';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import type { EntryInput } from '@/data/types';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { RecordDetailScreen } from './RecordDetailScreen';
import { RecordsScreen } from './RecordsScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('Tunai', 1_450_000);
  await fixtures.addWallet('Rekening Utama', 24_800_000, { type: 'bank' });
});

const pages = {
  _layout: PageStack,
  'records/index': RecordsScreen,
  'records/[id]/index': RecordDetailScreen,
  'records/[id]/edit': () => null,
};
const press = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name }));
const openList = () =>
  renderRouter(pages, { initialUrl: '/records', wrapper: createWrapper(context) });

async function open(row: RegExp, ...entries: EntryInput[]) {
  for (const entry of entries) await saveRecord(context, entry);
  await openList();
  await press(row);
  await screen.findByText('Detail transaksi');
}
const expectTexts = (...texts: string[]) => {
  for (const text of texts) {
    expect(screen.getByText(text.replaceAll('Rp ', 'Rp\u00a0'))).toBeOnTheScreen();
  }
};

describe('the detail of an expense or an income', () => {
  it('PRD 2.1: an expense shows all its values', async () => {
    await open(/^Kopi/, fixtures.expense({ walletId: 'Tunai' }));
    expect(screen).toHavePathname('/records/coffee');
    await screen.findByText('Pengeluaran');
    expectTexts('−Rp 18.000', 'Kopi', 'Senin, 21 Des 2026', 'Tunai', 'Makan & Minum');
    expect(screen.getByLabelText('Tanggal, Senin, 21 Des 2026')).toBeOnTheScreen();
    await press('Ubah transaksi');
    expect(screen).toHavePathname('/records/coffee/edit');
  });

  it('PRD 2.1: an income shows all its values', async () => {
    await open(/^Gaji/, fixtures.income({ walletId: 'Rekening Utama', amount: rupiah(5_000_000) }));
    await screen.findByText('Pemasukan');
    expectTexts('+Rp 5.000.000', 'Senin, 21 Des 2026', 'Rekening Utama');
    expect(screen.getByLabelText('Kategori, Gaji')).toBeOnTheScreen();
  });

  it('PRD 2.1: a record that does not exist shows a calm page', async () => {
    await openList();
    await testRouter.push('/records/unknown');
    expect(await screen.findByText('Catatan tidak ditemukan')).toBeOnTheScreen();
    expect(screen.queryByText('Ubah transaksi')).toBeNull();
    await press('Lihat transaksi');
    expect(screen).toHavePathname('/records');
  });
});
