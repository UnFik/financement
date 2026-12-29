import { screen, waitFor, within } from '@testing-library/react-native';
import { choose, enterText, press, startApp } from './startApp';
import { setInternetBeforeStart } from './signals';
import { checkAccount, signIn } from '@/data/server/accountRepository';
import { openWithCode } from '@/data/sync/openRecords';
import { hasCode } from '@/data/sync/syncRequest';
import { createPhone, type Credentials, type Phone, type Team } from './sync/phones';
import { topPage } from './topPage';

export const PASSWORD = 'hujan sore di taman kota';
export const soon = { timeout: 8_000 };

export async function openSync(
  { context }: Pick<Phone, 'context'>,
  url = '/account/sync',
  isOnline = true,
) {
  setInternetBeforeStart(isOnline);
  await startApp(context, url);
}

export async function signUp(team: Team, phone: Phone) {
  const credentials = await team.signUp(phone);
  await checkAccount(phone.context);
  return credentials;
}

export async function pairWithWallet(team: Team) {
  const phones = await team.pair((first) => first.addWallet('Rekening Utama', 500_000));
  await checkAccount(phones.first.context);
  return phones;
}

export async function opens(credentials: Credentials, code: string, name = 'HP D') {
  const { context } = await createPhone(name);
  await signIn(context, credentials);
  try {
    await openWithCode(context, { text: code, phoneName: name });
    return true;
  } catch (error) {
    if (hasCode(error, 'code_not_correct')) return false;
    throw error;
  }
}

export const heading = (name: string | RegExp) =>
  waitFor(() => within(topPage()).getByRole('header', { name }), soon);

export const shows = (text: string | RegExp) =>
  waitFor(() => within(topPage()).getByText(text), soon);

export async function readCode(): Promise<string> {
  await heading(/^Simpan kode/);
  const groups = within(topPage()).getAllByLabelText(/^Kelompok \d/);
  return groups
    .map(({ props }) =>
      String(props['accessibilityLabel'])
        .replace(/^Kelompok \d+, /, '')
        .replaceAll(/\W/g, ''),
    )
    .join(' ');
}

export async function typeGroups(code: string, change = (text: string) => text) {
  await press('Aku sudah menyimpannya');
  const title = await heading(/^Ketik kelompok/);
  const numbers = String(title.props['children']).match(/\d+/g) ?? [];
  const typed = numbers.map((number) => code.split(' ')[Number(number) - 1] ?? '').join(' ');
  await enterText(`Kelompok ${numbers.join(' dan ')}`, change(typed));
}

export async function enterPassword(button: string, password = PASSWORD) {
  await enterText('Kata sandi akun', password);
  await press(button);
}

export { choose, press, screen, waitFor };
