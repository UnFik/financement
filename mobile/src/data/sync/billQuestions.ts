import { readBills, readDue, saveDueRow, ownChange } from '@/data/bills/billRows';
import { todayOf } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { settlePayments } from '@/data/records/refundRows';
import { deleteRecordIn } from '@/data/records/trash';
import { readRoutines, savePeriodRow } from '@/data/routines/routineRows';
import { routineRecordId } from '@/data/routines/ids';
import { takeSkipBack } from '@/domain/bills/billChanges';
import type { MonthKey } from '@/domain/bills/billValues';
import { takePeriodSkipBack } from '@/domain/bills/routines';
import { dateOfKey, termAt } from '@/domain/bills/schedule';
import type { LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import { changeTimeOf, isSameValue } from '@/domain/sync/values';
import { readPhoneNames, readPhoneOfItem, type PhoneOfChange } from './phoneOfItem';
import {
  chooseVersion,
  readQuestions,
  readVersionQuestions,
  type Question,
  type BillItem,
  type SelectionResult,
} from './questions';
import { followStageOneRules } from './settle';
import type { SyncContext } from './syncState';
import { readVersions } from './versionRows';

export interface BillQuestionItem {
  readonly kind: 'versions' | 'payments' | 'paid_skipped' | 'confirmed_skipped';
  readonly id: string;
}

export type PaymentOption = PhoneOfChange & {
  readonly recordId: string;
  readonly amount: Money;
  readonly date: LocalDate;
  readonly walletId: string;
  readonly isCounted: boolean;
  readonly time: number | null;
};

interface PeriodSummary {
  readonly id: string;
  readonly key: MonthKey;
  readonly name: string;
  readonly date: LocalDate;
}

type DueQuestion<Kind> = PeriodSummary & {
  readonly kind: Kind;
  readonly billId: string;
  readonly amount: Money | null;
  readonly payments: readonly PaymentOption[];
};

export type BillQuestion =
  | {
      readonly kind: 'versions';
      readonly id: string;
      readonly question: Question<BillItem>;
      readonly since: { readonly key: MonthKey; readonly date: LocalDate } | null;
      readonly previousAmount: Money | null;
    }
  | DueQuestion<'payments'>
  | DueQuestion<'paid_skipped'>
  | (PeriodSummary & {
      readonly kind: 'confirmed_skipped';
      readonly routineId: string;
      readonly type: 'income' | 'transfer';
      readonly recordId: string;
      readonly amount: Money;
    });

export type BillAnswer =
  | {
      readonly kind: 'versions';
      readonly item: BillItem;
      readonly versionId: string;
      readonly seen: readonly string[];
    }
  | {
      readonly kind: 'payments';
      readonly billId: string;
      readonly key: MonthKey;
      readonly keptRecordIds: readonly string[];
      readonly seen: readonly string[];
    }
  | {
      readonly kind: 'paid_skipped';
      readonly billId: string;
      readonly key: MonthKey;
      readonly isPaid: boolean;
      readonly seen: readonly string[];
    }
  | {
      readonly kind: 'confirmed_skipped';
      readonly routineId: string;
      readonly key: MonthKey;
      readonly isRecorded: boolean;
    };

const versionTypes: readonly BillItem['type'][] = ['bill', 'due', 'routine', 'routine_period'];

interface DueWithPayments {
  readonly billId: string;
  readonly key: MonthKey;
  readonly isSkipped: number;
  readonly isUncounted: number;
}

const readAskedDues = (sql: Sql) =>
  sql.all<DueWithPayments>(
    `SELECT payment.bill_id AS billId, payment.due_key AS key,
       coalesce(max(due.is_skipped), 0) AS isSkipped,
       max(payment.is_counted = 0) AS isUncounted
     FROM bill_payments AS payment
     JOIN records AS record ON record.id = payment.record_id AND record.deleted_at IS NULL
     LEFT JOIN bill_dues AS due
       ON due.bill_id = payment.bill_id AND due.due_key = payment.due_key
     GROUP BY payment.bill_id, payment.due_key
     HAVING isSkipped = 1 OR isUncounted = 1
     ORDER BY payment.due_key, payment.bill_id`,
  );

async function readConfirmedSkips(sql: Sql, today: LocalDate) {
  const routines = await readRoutines(sql, today);
  return routines.flatMap((routine) =>
    routine.periods
      .filter(({ is_skipped, period_key: key }) => is_skipped && routine.recordedKeys.includes(key))
      .map((period) => ({ routine, period })),
  );
}

const paymentsId = ({ billId, key }: { billId: string; key: MonthKey }) =>
  `payments:${billId}:${key}`;
const skipId = ({ billId, key }: { billId: string; key: MonthKey }) => `skip:${billId}:${key}`;
const periodId = (routineId: string, key: MonthKey) => `routine:${routineId}:${key}`;

export async function listBillQuestionItems(sql: Sql): Promise<BillQuestionItem[]> {
  const versions = await readQuestions<BillItem>(sql, versionTypes);
  const dues = await readAskedDues(sql);
  const confirmed = await sql.all<{ routineId: string; key: MonthKey; recordId: string }>(
    `SELECT routine_id AS routineId, period_key AS key FROM routine_periods
     WHERE is_skipped = 1 ORDER BY period_key, routine_id`,
  );
  const recorded: BillQuestionItem[] = [];
  for (const { routineId, key } of confirmed) {
    const record = await sql.first('SELECT id FROM records WHERE id = ? AND deleted_at IS NULL', [
      routineRecordId(routineId, key),
    ]);
    if (record) recorded.push({ kind: 'confirmed_skipped', id: periodId(routineId, key) });
  }
  return [
    ...versions.map(({ item }): BillQuestionItem => ({
      kind: 'versions',
      id: `${item.type}:${item.id}`,
    })),
    ...dues.map((due): BillQuestionItem =>
      due.isSkipped
        ? { kind: 'paid_skipped', id: skipId(due) }
        : { kind: 'payments', id: paymentsId(due) },
    ),
    ...recorded,
  ];
}

interface Terms {
  readonly terms: readonly {
    readonly from: MonthKey;
    readonly first: MonthKey;
    readonly day: number;
    readonly amount: number | null;
  }[];
}

async function describeChange(sql: Sql, question: Question<BillItem>) {
  const none = { since: null, previousAmount: null };
  const { type } = question.item;
  if (type !== 'bill' && type !== 'routine') return none;
  const versions = question.versions.flatMap(({ values }) =>
    values ? [(values as unknown as Terms).terms] : [],
  );
  const [first] = versions
    .flat()
    .filter((term) => versions.some((terms) => !terms.some((other) => isSameValue(other, term))))
    .sort((one, two) => one.from.localeCompare(two.from));
  if (!first) return none;
  const { contents, resolution } = await readVersions(sql, question.item);
  const amounts = new Set(
    resolution.open.map(({ id }) => {
      const change = contents.get(id)?.history.find(({ item }) => item === undefined);
      const before = change?.before as Terms | null | undefined;
      return before ? termAt(before.terms, first.from).amount : null;
    }),
  );
  const [amount = null] = amounts;
  return {
    since: { key: first.from, date: dateOfKey(first, first.from) },
    previousAmount: amounts.size === 1 && amount !== null ? money(amount) : null,
  };
}

async function readPaymentOptions(
  sql: Sql,
  context: SyncContext,
  { billId, key }: DueWithPayments,
): Promise<PaymentOption[]> {
  const phoneOf = await readPhoneNames(sql);
  const rows = await sql.all<{
    recordId: string;
    amount: number;
    date: LocalDate;
    walletId: string;
    isCounted: number;
    updated_at: number;
  }>(
    `SELECT record.id AS recordId, abs(record.amount) AS amount, record.local_date AS date,
       record.wallet_id AS walletId, payment.is_counted AS isCounted, record.updated_at
     FROM bill_payments AS payment
     JOIN records AS record ON record.id = payment.record_id AND record.deleted_at IS NULL
     WHERE payment.bill_id = ? AND payment.due_key = ?
     ORDER BY payment.is_counted DESC, payment.created_at, payment.id`,
    [billId, key],
  );
  const options: PaymentOption[] = [];
  for (const { amount, isCounted, updated_at: updatedAt, ...row } of rows) {
    options.push({
      ...row,
      amount: money(amount),
      isCounted: isCounted === 1,
      time: changeTimeOf({ updated_at: updatedAt }),
      ...(await readPhoneOfItem(sql, phoneOf, { type: 'record', id: row.recordId })),
    });
  }
  return options;
}

export async function listBillQuestions(context: SyncContext): Promise<BillQuestion[]> {
  const { database } = context;
  const questions: BillQuestion[] = [];
  for (const question of await readVersionQuestions<BillItem>(context, versionTypes)) {
    questions.push({
      kind: 'versions',
      id: `${question.item.type}:${question.item.id}`,
      question,
      ...(await describeChange(database, question)),
    });
  }
  for (const asked of await readAskedDues(database)) {
    const [bill] = await readBills(database, asked.billId);
    if (!bill) continue;
    const due = readDue(bill, asked.key);
    const summary = {
      billId: asked.billId,
      key: asked.key,
      name: due.name,
      date: due.date,
      amount: due.amount,
      payments: await readPaymentOptions(database, context, asked),
    };
    questions.push(
      asked.isSkipped
        ? { kind: 'paid_skipped', id: skipId(asked), ...summary }
        : { kind: 'payments', id: paymentsId(asked), ...summary },
    );
  }
  for (const { routine, period } of await readConfirmedSkips(database, todayOf(context))) {
    const key = period.period_key;
    const term = termAt(routine.values.terms, key);
    const recordId = routineRecordId(routine.id, key);
    const record = await database.first<{ amount: number }>(
      'SELECT abs(amount) AS amount FROM records WHERE id = ?',
      [recordId],
    );
    questions.push({
      kind: 'confirmed_skipped',
      id: periodId(routine.id, key),
      routineId: routine.id,
      type: routine.values.type,
      key,
      name: term.name,
      date: dateOfKey(term, key),
      recordId,
      amount: money(record!.amount),
    });
  }
  return questions;
}

const isSameSet = (one: readonly string[], two: readonly string[]) =>
  one.length === two.length && one.every((id) => two.includes(id));

async function answerDue(
  sql: Sql,
  context: SyncContext,
  answer: Extract<BillAnswer, { kind: 'payments' | 'paid_skipped' }>,
): Promise<SelectionResult> {
  const { billId, key, kind, seen } = answer;
  const asked = (await readAskedDues(sql)).find((due) => due.billId === billId && due.key === key);
  if (!asked || (kind === 'paid_skipped') !== (asked.isSkipped === 1)) return 'changed';
  const present = (await readPaymentOptions(sql, context, asked)).map(({ recordId }) => recordId);
  if (!isSameSet(present, seen)) return 'changed';
  if (answer.kind === 'paid_skipped' && answer.isPaid) {
    const [bill] = await readBills(sql, billId);
    const previous = bill && ownChange(bill, key);
    if (!previous) return 'changed';
    await saveDueRow(sql, context, previous, takeSkipBack(previous, context.now()));
  } else {
    const kept = answer.kind === 'payments' ? answer.keptRecordIds : [];
    for (const id of present.filter((recordId) => !kept.includes(recordId))) {
      await deleteRecordIn(sql, context, id);
    }
  }
  await settlePayments(sql);
  await followStageOneRules(sql, context);
  return 'saved';
}

async function answerPeriod(
  sql: Sql,
  context: SyncContext,
  { routineId, key, isRecorded }: Extract<BillAnswer, { kind: 'confirmed_skipped' }>,
): Promise<SelectionResult> {
  const found = (await readConfirmedSkips(sql, todayOf(context))).find(
    ({ routine, period }) => routine.id === routineId && period.period_key === key,
  );
  if (!found) return 'changed';
  if (isRecorded) {
    const { period } = found;
    await savePeriodRow(sql, context, period, takePeriodSkipBack(period, context.now()));
  } else {
    await deleteRecordIn(sql, context, routineRecordId(routineId, key));
    await followStageOneRules(sql, context);
  }
  return 'saved';
}

export function chooseBillAnswer(
  context: SyncContext,
  answer: BillAnswer,
): Promise<SelectionResult> {
  if (answer.kind === 'versions') return chooseVersion(context, answer);
  return context.database.write((sql) =>
    answer.kind === 'confirmed_skipped'
      ? answerPeriod(sql, context, answer)
      : answerDue(sql, context, answer),
  );
}
