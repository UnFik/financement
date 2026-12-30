import { randomUUID } from 'node:crypto';
import { archiveEndedBudgets } from '@/data/bills/archive';
import { changeBillDue, skipBillDue, takeBillSkipBack } from '@/data/bills/bills';
import { deleteRecord, removeExpiredRecords, restoreRecord } from '@/data/records/trash';
import { builtInIcons } from '@/data/categories/builtInCategories';
import type { MonthKey } from '@/domain/bills/billValues';
import { DomainError } from '@/domain/errors';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { InputError } from '@/domain/records/inputError';
import { DuePaidError, PaymentOverLeftError } from '@/domain/records/paymentErrors';
import {
  billIds,
  billPair,
  categoryIds,
  electricity,
  pay,
  readBillData,
  setDay,
} from '@/test/sync/bills';
import { expectEqual } from '@/test/sync/changesOnServer';
import { createPhone, mustSync, startTeam, type Phone } from '@/test/sync/phones';

type Rule = 'all' | 'without_rule_3' | 'without_rule_4';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));
jest.mock('@/domain/bills/countedPayments', () => {
  const actual = jest.requireActual<typeof import('@/domain/bills/countedPayments')>(
    '@/domain/bills/countedPayments',
  );
  const control: { rule: Rule } = { rule: 'all' };
  const countedPayments: typeof actual.countedPayments = (payments, amountOfDue) => {
    if (control.rule === 'all') return actual.countedPayments(payments, amountOfDue);
    const place = (payment: (typeof payments)[number]) => payment.firstPlace ?? Infinity;
    const [first, ...others] = payments
      .filter(({ isInTrash }) => !isInTrash)
      .sort(
        (one, two) =>
          (place(one) === place(two) ? 0 : place(one) < place(two) ? -1 : 1) ||
          one.values.created_at - two.values.created_at ||
          one.id.localeCompare(two.id),
      );
    if (!first) return [];
    const amount = amountOfDue(first);
    return others.reduce(
      (counted, payment) => {
        const sawAll = counted.every(({ id }) => payment.values.known.includes(id));
        const sum = counted.reduce((total, { amount: paid }) => total + paid, payment.amount);
        const isCounted = control.rule === 'without_rule_3' ? sum <= amount : sawAll;
        return isCounted ? [...counted, payment] : counted;
      },
      [first],
    );
  };
  return { control, countedPayments };
});

const { control } = jest.requireMock<{ control: { rule: Rule } }>('@/domain/bills/countedPayments');

const team = startTeam();
const SEEDS = [1, 2];
const STEPS = 70;
const ONCE = 'b1000000-0000-4000-8000-000000000009';
const onceCategory = 'c1000000-0000-4000-8000-000000000009';

const service = {
  ...electricity,
  id: ONCE,
  name: 'Servis motor',
  amount: rupiah(300_000),
  budget: { type: 'new' as const, categoryId: onceCategory },
  schedule: { kind: 'once' as const, date: parseLocalDate('2026-12-10') },
};

function randomOf(seed: number) {
  let state = seed;
  const next = (below: number) => {
    state = (state * 48271) % 2147483647;
    return state % below;
  };
  return { next, pick: <Item>(items: readonly Item[]) => items[next(items.length)]! };
}

interface Payment {
  id: string;
  bill_id: string;
  due_key: MonthKey;
  known: string;
  created_at: number;
  amount: number;
  deleted_at: number | null;
  place: number | null;
  is_counted: number;
  due_date: string;
}

async function expectedSettlement({ context }: Phone, today: string) {
  const { database } = context;
  const payments = await database.all<Payment>(
    `SELECT payment.id, payment.bill_id, payment.due_key, payment.known, payment.created_at,
       abs(record.amount) AS amount, record.deleted_at, payment.is_counted, payment.due_date,
       (SELECT min(place) FROM sync_versions WHERE type = 'payment' AND item_id = payment.id) AS place
     FROM bill_payments AS payment JOIN records AS record ON record.id = payment.record_id`,
  );
  const bills = await database.all<{ id: string; terms: string }>('SELECT id, terms FROM bills');
  const dues = await database.all<{ bill_id: string; due_key: string; changes: string }>(
    'SELECT bill_id, due_key, changes FROM bill_dues',
  );
  const dueOf = (billId: string, key: string) => {
    const terms = JSON.parse(bills.find(({ id }) => id === billId)!.terms) as {
      from: string;
      amount: number;
      day: number;
      date?: string;
    }[];
    const term = terms.filter(({ from }) => from <= key).at(-1) ?? terms[0]!;
    const own = dues.find((due) => due.bill_id === billId && due.due_key === key);
    const changes = JSON.parse(own?.changes ?? '{}') as { amount?: number; date?: string };
    const planned = term.date ?? `${key}-${String(term.day).padStart(2, '0')}`;
    return { amount: changes.amount ?? term.amount, date: changes.date ?? planned };
  };
  const counted = new Set<string>();
  const paid = new Map<string, number>();
  const groups = new Map<string, Payment[]>();
  for (const payment of payments) {
    const group = `${payment.bill_id} ${payment.due_key}`;
    groups.set(group, [...(groups.get(group) ?? []), payment]);
  }
  for (const [group, all] of groups) {
    const [billId = '', key = ''] = group.split(' ');
    const { amount } = dueOf(billId, key);
    const ordered = all
      .filter(({ deleted_at }) => deleted_at === null)
      .sort(
        (one, two) =>
          (one.place ?? 1e15) - (two.place ?? 1e15) ||
          one.created_at - two.created_at ||
          one.id.localeCompare(two.id),
      );
    const chosen: Payment[] = [];
    let sum = 0;
    for (const payment of ordered) {
      const known = JSON.parse(payment.known) as string[];
      const sawAll = chosen.every(({ id }) => known.includes(id));
      if (chosen.length > 0 && !sawAll && sum + payment.amount > amount) continue;
      chosen.push(payment);
      sum += payment.amount;
    }
    chosen.forEach(({ id }) => counted.add(id));
    if (chosen.length > 0) paid.set(group, sum - amount);
  }
  const { date } = dueOf(ONCE, '2026-12');
  const [year = 0, month = 0] = date.split('-').map(Number);
  const periodEnd = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  const isArchived = (paid.get(`${ONCE} 2026-12`) ?? -1) >= 0 && periodEnd < today;
  return {
    found: payments.map((it) => [it.id, it.is_counted, it.due_date]).sort(),
    wanted: payments
      .map((it) => [
        it.id,
        Number(it.deleted_at !== null || counted.has(it.id)),
        dueOf(it.bill_id, it.due_key).date,
      ])
      .sort(),
    archived: [
      (await database.first<{ auto_archived: number }>(
        'SELECT auto_archived FROM categories WHERE id = ?',
        [onceCategory],
      ))!.auto_archived,
      Number(isArchived),
    ],
  };
}

const isRefusal = (error: unknown) =>
  [DomainError, InputError, DuePaidError, PaymentOverLeftError].some(
    (type) => error instanceof type,
  );

async function run(seed: number) {
  const { first, second, wallet, credentials, code } = await billPair(team, [electricity, service]);
  const third = await createPhone('HP C');
  setDay('2026-12-26', third);
  await team.join(third, credentials, code);
  await mustSync(third, first, second);
  const phones = [first, second, third];
  const { next, pick } = randomOf(seed);
  const days = ['2026-12-26', '2026-12-29', '2027-01-04', '2027-02-05'];
  let day = 0;
  const records: string[] = [];
  const done = new Map<string, number>();
  const wrong: string[] = [];
  const dueRef = () =>
    pick([
      { billId: billIds.electricity, key: '2026-12' as MonthKey },
      { billId: billIds.electricity, key: '2026-12' as MonthKey },
      { billId: billIds.electricity, key: '2027-01' as MonthKey },
      { billId: ONCE, key: '2026-12' as MonthKey },
    ]);
  const payment = async (phone: Phone) => {
    const recordId = randomUUID();
    const amount = rupiah(pick([100_000, 185_000, 200_000, 300_000, 485_000]));
    await pay(phone, wallet, { ...dueRef(), recordId, amount });
    records.push(recordId);
  };
  const change = async ({ context }: Phone) => {
    const { billId, key } = dueRef();
    const isOnce = billId === ONCE;
    const dayOfMonth = isOnce ? pick(['10', '12']) : pick(['19', '21']);
    await changeBillDue(
      context,
      {
        billId,
        key,
        name: isOnce ? service.name : electricity.name,
        date: parseLocalDate(`${key}-${dayOfMonth}`),
        amount: rupiah(pick([200_000, 285_000, 300_000, 485_000, 600_000])),
        budget: { type: 'existing', categoryId: isOnce ? onceCategory : categoryIds.electricity },
        addsToLimit: false,
        reminder: 1,
      },
      builtInIcons,
    );
  };
  const known = async (phone: Phone) => {
    if (records.length === 0) return null;
    const id = pick(records);
    const row = await phone.context.database.first<{ deleted_at: number | null }>(
      'SELECT deleted_at FROM records WHERE id = ?',
      [id],
    );
    return row ? { id, isInTrash: row.deleted_at !== null } : null;
  };
  const actions: [string, (phone: Phone) => Promise<unknown>][] = [
    ['pay', payment],
    ['pay', payment],
    ['pay', payment],
    ['change', change],
    ['change', change],
    ['sync', (phone) => mustSync(phone)],
    ['sync', (phone) => mustSync(phone)],
    ['sync', (phone) => mustSync(phone)],
    [
      'delete or restore',
      async (phone) => {
        const record = await known(phone);
        if (!record) return;
        if (record.isInTrash) await restoreRecord(phone.context, record.id);
        else await deleteRecord(phone.context, record.id);
      },
    ],
    ['skip', (phone) => skipBillDue(phone.context, dueRef())],
    ['take skip back', (phone) => takeBillSkipBack(phone.context, dueRef())],
    [
      'later',
      async () => {
        day = Math.min(day + 1, days.length - 1);
        setDay(days[day]!, ...phones);
        for (const { context } of phones) await archiveEndedBudgets(context);
      },
    ],
    ['empty the trash', (phone) => removeExpiredRecords(phone.context)],
  ];
  const check = async (step: string) => {
    for (const phone of phones) {
      const { found, wanted, archived } = await expectedSettlement(phone, days[day]!);
      if (JSON.stringify(found) !== JSON.stringify(wanted)) wrong.push(`${step} ${phone.name}`);
      if (archived[0] !== archived[1]) wrong.push(`${step} ${phone.name} archive`);
    }
  };
  for (let step = 0; step < STEPS; step += 1) {
    const phone = pick(phones);
    const [name, action] = actions[next(actions.length)]!;
    try {
      await action(phone);
      done.set(name, (done.get(name) ?? 0) + 1);
    } catch (error) {
      if (!isRefusal(error)) throw error;
    }
    await check(`${step} ${name}`);
  }
  setDay('2027-02-05', ...phones);
  day = days.length - 1;
  await mustSync(first, second, third, first, second, third);
  for (const { context } of phones) await archiveEndedBudgets(context);
  await check('end');
  return { phones, wrong, done };
}

afterEach(() => {
  control.rule = 'all';
});

describe('D-10: three phones that make random changes offline', () => {
  it.each(SEEDS)('calculate the rules and end equal with seed %i', async (seed) => {
    const { phones, wrong, done } = await run(seed);
    expect(wrong).toEqual([]);
    expect(done.get('pay')).toBeGreaterThan(5);
    const [first, ...others] = phones;
    const data = await readBillData(first!);
    for (const other of others) expect(await readBillData(other)).toEqual(data);
    for (const phone of phones) expect(await phone.count('sync_inbox')).toBe(0);
    await expectEqual(...phones);
  });

  it.each(['without_rule_3', 'without_rule_4'] as const)('finds a product %s', async (rule) => {
    control.rule = rule;
    const found = [];
    for (const seed of SEEDS) found.push(...(await run(seed)).wrong);
    expect(found).not.toEqual([]);
  });
});
