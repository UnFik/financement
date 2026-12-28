import { fireEvent, render, screen } from '@testing-library/react-native';
import { parseLocalDate } from '@/domain/localDate';
import { OpeningBalanceQuestion, type WalletOpening } from './OpeningBalanceQuestion';

const onMove = jest.fn();
const onChangeDate = jest.fn();
const onClose = jest.fn();

const wallet = (name: string, date: string): WalletOpening => ({
  name,
  openingDate: parseLocalDate(date),
});

const ask = (...wallets: WalletOpening[]) => askOn('2026-12-21', wallets);

const askOn = (today: string, wallets: WalletOpening[]) =>
  render(
    <OpeningBalanceQuestion
      isOpen
      wallets={wallets}
      date={parseLocalDate('2026-12-19')}
      today={parseLocalDate(today)}
      onMove={onMove}
      onChangeDate={onChangeDate}
      onClose={onClose}
    />,
  );

describe('OpeningBalanceQuestion', () => {
  beforeEach(() => jest.clearAllMocks());

  it('closes with the back button of the phone and does not change the date', async () => {
    await ask(wallet('Uang harian', '2026-12-21'));
    const [modal] = screen.container.queryAll(({ props }) => 'onRequestClose' in props);
    await fireEvent(modal!, 'requestClose');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onChangeDate).not.toHaveBeenCalled();
    expect(onMove).not.toHaveBeenCalled();
  });

  it('asks about one wallet', async () => {
    await ask(wallet('Uang harian', '2026-12-21'));
    expect(screen.getByRole('header', { name: 'Sebelum saldo awal' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Saldo awal Uang harian dicatat 21 Des. Kalau dimajukan ke 19 Des, saldo sekarang tetap sama.',
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Majukan saldo awal ke 19 Des' }));
    expect(onMove).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Ganti tanggal catatan' }));
    expect(onChangeDate).toHaveBeenCalledTimes(1);
  });

  it('TGL-1, decision 97: shows the year of a date of a different year', async () => {
    await askOn('2027-01-02', [wallet('Rekening', '2026-12-21'), wallet('Tunai', '2027-01-01')]);
    expect(
      screen.getByText(
        'Saldo awal Rekening dicatat 21 Des 2026 dan Tunai dicatat 1 Jan. Kalau dimajukan ke 19 Des 2026, saldo sekarang tetap sama.',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Majukan saldo awal ke 19 Des 2026' }),
    ).toBeOnTheScreen();
  });

  it('asks about two wallets with the same date in one text', async () => {
    await ask(wallet('Rekening Utama', '2026-12-21'), wallet('Tunai', '2026-12-21'));
    expect(
      screen.getByText(
        'Saldo awal Rekening Utama dan Tunai dicatat 21 Des. Kalau dimajukan ke 19 Des, saldo sekarang tetap sama.',
      ),
    ).toBeOnTheScreen();
  });

  it('shows the date of each wallet when the dates are different', async () => {
    await ask(wallet('Rekening Utama', '2026-12-21'), wallet('Tunai', '2026-12-20'));
    expect(
      screen.getByText(
        'Saldo awal Rekening Utama dicatat 21 Des dan Tunai dicatat 20 Des. Kalau dimajukan ke 19 Des, saldo sekarang tetap sama.',
      ),
    ).toBeOnTheScreen();
  });
});
