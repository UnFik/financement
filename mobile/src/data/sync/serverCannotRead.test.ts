import { addFavorite } from '@/data/favorites/favoriteRepository';
import { addCategory } from '@/data/categories/categoryRepository';
import { parseLocalDate } from '@/domain/localDate';
import { addEachType, mustSync, startTeam } from '@/test/sync/phones';
import { testNames } from './testNames';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const forms = (text: string) =>
  [text, JSON.stringify(text).slice(1, -1)].flatMap((form) => [
    ...(['utf8', 'utf16le'] as const).map((encoding) => Buffer.from(form, encoding)),
    Buffer.from(Buffer.from(form).toString('hex')),
    ...[0, 1, 2].map((shift) => {
      const padded = Buffer.concat([Buffer.alloc(shift), Buffer.from(form)]).toString('base64');
      return Buffer.from(
        padded.slice(shift === 0 ? 0 : 4, Math.floor((shift + form.length) / 3) * 4),
      );
    }),
  ]);

const isIn = (text: string, places: readonly Buffer[]) =>
  forms(text).some((form) => places.some((place) => place.includes(form)));

async function readServer() {
  const tables = await team.server.read<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table'",
  );
  const rows = await Promise.all(
    tables.map(({ name }) => team.server.read<Record<string, unknown>>(`SELECT * FROM "${name}"`)),
  );
  const values = rows.flat().flatMap((row) => Object.values(row));
  return values.flatMap((value) => [
    Buffer.from(String(value)),
    Buffer.from(String(value), 'base64'),
  ]);
}

it('SINK-14: sends and stores no readable name, amount, category, wallet or date', async () => {
  const start = team.network.sent.length;
  const { first, second } = await team.pair(addEachType);
  const { context, fixtures } = first;
  const wallet = await first.addWallet('Dompet Rahasia Melati', 71_234_509);
  const own = context.newId();
  const category = { id: own, type: 'expense', name: 'Kategori Anggrek', icon: 'gift' } as const;
  await addCategory(context, category, testNames);
  await addFavorite(context, { id: context.newId(), type: 'expense', name: 'Favorit Kenanga' });
  const date = parseLocalDate('2026-12-19');
  const record = await first.spend(wallet, 'Rekaman Cempaka', 61_482_937, {
    categoryId: own,
    date,
  });
  await first.spend(wallet, 'Kopi', 20_000, { categoryId: fixtures.category('food') });
  await mustSync(first, second);
  await first.change(record, 51_739_246);
  await mustSync(first, second);
  expect(await second.names(`records WHERE name = 'Rekaman Cempaka'`)).toHaveLength(1);

  const secrets = [
    ...['Dompet Rahasia Melati', 'Kategori Anggrek', 'Favorit Kenanga', 'Rekaman Cempaka'],
    ...[
      'Saldo pribadi',
      'Kopi Anggrek',
      'Gaji Desember',
      'Kopi kantor',
      'Bubur ayam',
      'Bensin motor',
    ],
    ...['71234509', '61482937', '51739246', '12345678', '2026-12-19', '2026-12-21'],
    ...['local_date', 'opening_balance', 'wallet_id', testNames.food],
  ];
  expect(secrets.flatMap(forms).filter((form) => form.length < 8)).toEqual([]);
  const requests = team.network.sent.slice(start);
  const network = requests.flatMap(({ route, body, headers }) => [
    Buffer.from(`${route} ${JSON.stringify(headers)} ${body}`),
    ...[...body.matchAll(/"([\w+/=-]{8,})"/g)].map(([, text]) => Buffer.from(text ?? '', 'base64')),
  ]);
  await team.server.makeBackup();
  const places = {
    network,
    server: await readServer(),
    files: team.server.readFiles(),
  };
  for (const [place, contents] of Object.entries(places)) {
    expect(contents.length).toBeGreaterThan(5);
    expect(secrets.filter((secret) => isIn(secret, contents))).toEqual([]);
    expect([place, isIn('sari-1@example.com', contents)]).toEqual([place, place !== 'files']);
  }
});

it('SINK-14: the search of this test finds a text in each form', () => {
  const secret = 'Rekaman Cempaka';
  for (const text of [secret, `x${secret}`, `xy${secret}!`]) {
    const buffer = Buffer.from(text);
    expect(isIn(secret, [buffer])).toBe(true);
    expect(isIn(secret, [Buffer.from(buffer.toString('base64'))])).toBe(true);
    expect(isIn(secret, [Buffer.from(buffer.toString('hex'))])).toBe(true);
  }
  expect(isIn(secret, [Buffer.from('Rekaman lain')])).toBe(false);
});
