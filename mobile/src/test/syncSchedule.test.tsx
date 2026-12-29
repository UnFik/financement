import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { choose, enterText, expectPath, press, pressKeys } from './startApp';
import { AppFrame } from '@/components/AppFrame';
import { Button } from '@/components/Button';
import { openData } from '@/data/openData';
import { useWallets } from '@/hooks/queries/useWallets';
import { useSync } from '@/hooks/SyncProvider';
import { openAgain, setInternet } from './signals';
import { createPhone, mustSync, startTeam } from './sync/phones';
import { startPhone } from './syncStart';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const soon = { timeout: 8_000 };

const pairWithWallet = () => team.pair((first) => first.addWallet('Rekening Utama', 500_000));

it('SINK-1: a write starts a sync, and the other phone gets the record', async () => {
  const { first, second } = await pairWithWallet();
  await startPhone(first);
  await press('Catat transaksi');
  await pressKeys('2', '0', '000');
  await enterText('Nama', 'Kopi Anggrek');
  await press('Kategori, Pilih kategori');
  await choose(/^Makan & Minum/);
  await press('Simpan');
  await expectPath(/saved$/);
  await waitFor(async () => expect(await first.unsent()).toBe(0), soon);
  await mustSync(second);
  expect(await second.names()).toEqual(['Kopi Anggrek']);
});

it('SINK-2: Beranda and the other pages show the received items without a restart', async () => {
  const { first, second } = await pairWithWallet();
  const [wallet] = await second.context.database.all<{ id: string }>('SELECT id FROM wallets');
  await startPhone(first);
  await waitFor(() => screen.getAllByText('Rekening Utama'));
  await second.spend(wallet?.id ?? '', 'Kopi Anggrek', 20_000);
  await mustSync(second);
  await openAgain();
  await waitFor(() => screen.getByText('Kopi Anggrek'), soon);
});

it('SINK-13: without internet nothing is sent, and the return of the internet starts a sync', async () => {
  const { first, second } = await pairWithWallet();
  await first.addWallet('Amplop', 75_000);
  await startPhone(first, '/', false);
  await setInternet(true);
  await waitFor(async () => expect(await first.unsent()).toBe(0), soon);
  await mustSync(second);
  expect(await second.names('wallets')).toContain('Amplop');
});

it('SINK-9: the app uses a new database without a restart', async () => {
  const { first } = await pairWithWallet();
  const next = await createPhone('HP A');
  await next.addWallet('Dompet baru', 10_000);
  const opened = { context: next.context, isEncrypted: true };
  jest.mocked(openData).mockResolvedValue({ context: first.context, isEncrypted: true });
  function Probe() {
    const { replaceData } = useSync();
    const names = useWallets().data?.map(({ name }) => name) ?? [];
    return <Button label={names.join()} onPress={() => void replaceData(opened)} />;
  }
  await render(
    <AppFrame>
      <Probe />
    </AppFrame>,
  );
  await fireEvent.press(await screen.findByRole('button', { name: 'Rekening Utama' }));
  await waitFor(() => screen.getByRole('button', { name: 'Dompet baru' }));
  const count = team.network.sent.length;
  await first.addWallet('Amplop', 1_000);
  await openAgain();
  expect(team.network.sent).toHaveLength(count);
});

it('sends nothing without an account', async () => {
  const phone = await createPhone('HP A');
  const id = await phone.addWallet('Tunai', 100_000);
  const count = team.network.sent.length;
  await startPhone(phone);
  await waitFor(() => screen.getAllByText('Tunai'));
  await openAgain();
  await phone.spend(id, 'Kopi', 20_000);
  await openAgain();
  expect(team.network.sent).toHaveLength(count);
});
