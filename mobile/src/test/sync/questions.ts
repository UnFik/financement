import { chooseVersion, listQuestions, type QuestionVersion } from '@/data/sync/questions';
import { listHistory } from '@/data/records/history';
import { rupiah } from '@/domain/money';
import { createPhone, mustSync, readData, type Phone, type Team } from './phones';
import { pairWithWallet, walletOf } from './changesOnServer';

export async function questionOf({ context }: Phone, id: string) {
  const question = (await listQuestions(context)).find(({ item }) => item.id === id);
  if (!question) throw new Error('The item has no question.');
  return question;
}

export async function choose(
  phone: Phone,
  id: string,
  isWanted: (version: QuestionVersion) => boolean,
) {
  const { item, versions } = await questionOf(phone, id);
  const version = versions.find(isWanted);
  const selection = { item, versionId: version?.id ?? '', seen: versions.map((it) => it.id) };
  return chooseVersion(phone.context, selection);
}

export const hasAmount = (whole: number) => (version: QuestionVersion) =>
  version.values?.amount === rupiah(whole).amount;
export const hasName = (name: string) => (version: QuestionVersion) =>
  version.values?.name === name;
export const isDeletion = (version: QuestionVersion) => version.kind === 'deleted';

export async function amountsOf(phone: Phone, id: string) {
  const { versions } = await questionOf(phone, id);
  return versions.map(({ values, kind }) =>
    kind === 'kept' ? Number(values?.amount) / rupiah(1).amount : kind,
  );
}

export async function amountOf({ context }: Phone, id: string) {
  const row = await context.database.first<{ amount: number }>(
    'SELECT amount FROM records WHERE id = ? AND deleted_at IS NULL',
    [id],
  );
  return row && row.amount / rupiah(1).amount;
}

export async function balanceOf(phone: Phone, wallet: string) {
  return ((await readData(phone)).balances[wallet] ?? NaN) / rupiah(1).amount;
}

export async function amountsInHistory({ context }: Phone, id: string) {
  const rows = await listHistory(context, 'record', id);
  const values = rows.flatMap(({ valueBefore, valueAfter }) => [valueBefore, valueAfter]);
  return new Set(values.map((value) => Number(value?.amount) / rupiah(1).amount));
}

export async function phonesWithRecord(team: Team, name: string, whole: number, count = 2) {
  const { first, second, credentials, code } = await pairWithWallet(team);
  const wallet = await walletOf(first);
  const id = await first.spend(wallet, name, whole);
  await mustSync(first, second);
  const phones = [first, second];
  if (count === 3) {
    const third = await createPhone('HP C');
    await team.join(third, credentials, code);
    await mustSync(third, first, second);
    phones.push(third);
  }
  return { first, second, third: phones[2] ?? first, phones, wallet, id };
}

export async function expectNoQuestion(...phones: readonly Phone[]) {
  for (const { context } of phones) expect(await listQuestions(context)).toEqual([]);
}
