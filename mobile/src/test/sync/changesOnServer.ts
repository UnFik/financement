import type { Phone, Team } from './phones';
import { readData } from './phones';

export interface OnServer {
  readonly place: number;
  readonly row: string;
}

export async function onServer({ context }: Phone, item: string): Promise<OnServer> {
  const version = await context.database.first<{ id: string; place: number }>(
    `SELECT change_id AS id, place FROM sync_versions
     WHERE item_id = ? AND place IS NOT NULL ORDER BY place DESC LIMIT 1`,
    [item],
  );
  if (!version) throw new Error('The change is not on the server.');
  return { place: version.place, row: `x'${version.id.replaceAll('-', '')}'` };
}

export async function walletOf({ context }: Phone): Promise<string> {
  const wallet = await context.database.first<{ id: string }>('SELECT id FROM wallets');
  return wallet?.id ?? '';
}

export const pairWithWallet = (team: Team) =>
  team.pair(async (phone) => {
    await phone.spend(await phone.addWallet('Tunai', 100_000), 'Gula', 1_000);
  });

export async function recordsWithout({ context }: Phone, names: readonly string[]) {
  const rows = await context.database.all<{ name: string }>('SELECT * FROM records ORDER BY id');
  return rows.filter(({ name }) => !names.includes(name));
}

export async function expectEqual(...phones: readonly Phone[]) {
  const [first, ...others] = await Promise.all(phones.map(readData));
  for (const other of others) expect(other).toEqual(first);
  for (const phone of phones) {
    expect(await phone.problems()).toEqual([]);
    expect(await phone.unsent()).toBe(0);
  }
}
