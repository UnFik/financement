import { readPlan } from '@/data/budgets/rows';
import type { BuiltInNames } from '@/data/categories/builtInCategories';
import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { skipDue, takeSkipBack, type DueRef } from '@/domain/bills/billChanges';
import { stoppedFrom, type BillData } from '@/domain/bills/billDues';
import { changeFromDue, changeThisDue } from '@/domain/bills/billEdits';
import type { BillTerm, DueFields, MonthKey, ReminderDays } from '@/domain/bills/billValues';
import { dueStates, type DueState } from '@/domain/bills/dueStates';
import { dateOfKey, firstSchedule, monthOf, onceSchedule, termAt } from '@/domain/bills/schedule';
import { DomainError } from '@/domain/errors';
import { addDays, partsOf, type LocalDate } from '@/domain/localDate';
import type { Money } from '@/domain/money';
import { amountProblem } from '@/domain/records/entryAmount';
import { throwProblems } from '@/domain/records/inputError';
import { cleanName, nameProblem } from '@/domain/records/names';
import { takeBudget, type BudgetChoice } from './billBudget';
import { readBill, readBills, saveBillRow, saveDueRow } from './billRows';

const MOVED_DATE_MARGIN_DAYS = 366;

export type BillSchedule =
  | { readonly kind: 'once'; readonly date: LocalDate }
  | { readonly kind: 'monthly'; readonly day: number }
  | { readonly kind: 'yearly'; readonly month: number; readonly day: number };

interface BillFields {
  readonly name: string;
  readonly amount: Money | null;
  readonly budget: BudgetChoice;
  readonly addsToLimit: boolean;
  readonly reminder: ReminderDays | null;
}

export interface BillInput extends BillFields {
  readonly isChanging: boolean;
  readonly schedule: BillSchedule;
  readonly payments: number | null;
}

export interface NewBill extends BillInput {
  readonly id: string;
}

export interface BillDueRef {
  readonly billId: string;
  readonly key: MonthKey;
}

export type BillChange = BillInput & BillDueRef;

export type BillDueChange = BillFields & BillDueRef & { readonly date: LocalDate };

const refOf = ({ billId, key }: BillDueRef): DueRef => ({ bill_id: billId, due_key: key });

function checkInput({ name, amount, budget, isChanging, schedule, payments }: BillInput) {
  const isWithoutEstimate = isChanging && (amount === null || budget.type === 'none');
  throwProblems({
    name: nameProblem(name),
    amount: isWithoutEstimate
      ? undefined
      : amount === null
        ? 'not_positive'
        : amountProblem(amount),
  });
  const isCount = payments === null || (Number.isInteger(payments) && payments > 0);
  if (schedule.kind === 'monthly' && !isCount) throw new DomainError('input_invalid');
}

function termValues(
  input: BillInput,
  categoryId: string | null,
): Omit<BillTerm, 'from' | 'first' | 'day'> {
  const { name, amount, budget, isChanging, addsToLimit, reminder, schedule } = input;
  return {
    kind: schedule.kind,
    name: cleanName(name),
    is_changing: isChanging,
    amount: isChanging && budget.type === 'none' ? null : (amount?.amount ?? null),
    category_id: categoryId,
    adds_to_limit: budget.type === 'existing' && addsToLimit,
    reminder,
  };
}

function newSchedule(schedule: BillSchedule, today: LocalDate) {
  if (schedule.kind === 'once') return onceSchedule(schedule.date);
  return firstSchedule(schedule, today);
}

function scheduleAt(schedule: BillSchedule, current: LocalDate) {
  if (schedule.kind === 'once') {
    const { first, day } = onceSchedule(schedule.date);
    return { first, day };
  }
  if (schedule.kind === 'monthly') return { first: monthOf(current), day: schedule.day };
  const month = String(schedule.month).padStart(2, '0');
  return { first: `${partsOf(current).year}-${month}` as MonthKey, day: schedule.day };
}

const termDate = ({ values }: BillData, key: MonthKey) => dateOfKey(termAt(values.terms, key), key);

function readDue(bill: BillData, key: MonthKey): DueState {
  const until = addDays(termDate(bill, key), MOVED_DATE_MARGIN_DAYS);
  const due = dueStates(bill, until).find((state) => state.key === key);
  if (!due) throw new DomainError('due_not_found');
  return due;
}

const ownChange = ({ changes }: BillData, key: MonthKey) =>
  changes.find(({ due_key }) => due_key === key);

export function listBills(context: DataContext) {
  return context.database.write(async (sql) => ({
    bills: await readBills(sql),
    history: (await readPlan(sql)).changes,
  }));
}

export function saveBill(
  context: DataContext,
  input: NewBill,
  builtInNames: BuiltInNames,
): Promise<void> {
  checkInput(input);
  return context.database.write(async (sql) => {
    if ((await readBills(sql, input.id)).length > 0) return;
    const { budget, name, schedule, payments } = input;
    const request = { budget, name, currentCategoryId: null };
    const categoryId = await takeBudget(sql, context, request, builtInNames);
    const rule = newSchedule(schedule, todayOf(context));
    const now = context.now();
    await saveBillRow(sql, context, input.id, null, {
      terms: [{ ...rule, ...termValues(input, categoryId) }],
      payments: schedule.kind === 'monthly' ? payments : null,
      made_category: budget.type === 'new',
      stopped_from: null,
      created_at: now,
      updated_at: now,
    });
  });
}

const dueMeta = new Set(['bill_id', 'due_key', 'is_skipped', 'created_at', 'updated_at']);

function isSameTerm(bill: BillData, key: MonthKey, next: BillTerm, payments: number | null) {
  const { terms } = bill.values;
  const current = termAt(terms, key);
  const { from: _, first: __, ...values } = next;
  return (
    Object.entries(values).every(([name, value]) => current[name as keyof BillTerm] === value) &&
    dateOfKey(current, key) === dateOfKey(next, key) &&
    terms.every(({ from }) => from <= key) &&
    bill.values.payments === payments &&
    Object.keys(ownChange(bill, key) ?? {}).every((name) => dueMeta.has(name))
  );
}

export function changeBill(
  context: DataContext,
  input: BillChange,
  builtInNames: BuiltInNames,
): Promise<void> {
  checkInput(input);
  return context.database.write(async (sql) => {
    const bill = await readBill(sql, input.billId);
    const { key, budget, name, schedule } = input;
    const current = readDue(bill, key);
    const currentCategoryId = termAt(bill.values.terms, key).category_id;
    const request = { budget, name, currentCategoryId: current.categoryId };
    const categoryId = await takeBudget(sql, context, request, builtInNames);
    const term = {
      ...scheduleAt(schedule, termDate(bill, key)),
      ...termValues(input, categoryId),
    };
    const payments = schedule.kind === 'monthly' ? input.payments : null;
    if (isSameTerm(bill, key, { ...term, from: key }, payments)) return;
    const now = context.now();
    const edit = changeFromDue(bill, { key, term, payments, now });
    const isSameCategory = categoryId === currentCategoryId;
    await saveBillRow(sql, context, bill.id, bill.values, {
      ...edit.values,
      made_category: budget.type === 'new' || (isSameCategory && bill.values.made_category),
    });
    for (const change of edit.changes) {
      await saveDueRow(sql, context, ownChange(bill, change.due_key), change);
    }
  });
}

function checkDueDate(bill: BillData, key: MonthKey, date: LocalDate) {
  const { kind } = termAt(bill.values.terms, key);
  const planned = termDate(bill, key);
  const length = kind === 'monthly' ? 7 : 4;
  if (kind !== 'once' && date.slice(0, length) !== planned.slice(0, length)) {
    throw new DomainError('date_invalid');
  }
}

export function changeBillDue(
  context: DataContext,
  input: BillDueChange,
  builtInNames: BuiltInNames,
): Promise<void> {
  const { billId, key, name, date, amount, budget, addsToLimit, reminder } = input;
  throwProblems({
    name: nameProblem(name),
    amount: amount === null ? undefined : amountProblem(amount),
  });
  return context.database.write(async (sql) => {
    const bill = await readBill(sql, billId);
    const due = readDue(bill, key);
    checkDueDate(bill, key, date);
    const request = { budget, name, currentCategoryId: due.categoryId };
    const categoryId = await takeBudget(sql, context, request, builtInNames);
    const adds = budget.type === 'existing' && addsToLimit;
    const fields: DueFields = {
      ...(cleanName(name) !== due.name && { name: cleanName(name) }),
      ...(date !== due.date && { date }),
      ...(amount !== null &&
        amount.amount !== (due.ownAmount ?? due.termAmount) && { amount: amount.amount }),
      ...(categoryId !== due.categoryId && { category_id: categoryId }),
      ...(adds !== due.addsToLimit && { adds_to_limit: adds }),
      ...(reminder !== due.reminder && { reminder }),
    };
    if (Object.keys(fields).length === 0) return;
    const previous = ownChange(bill, key);
    const change = changeThisDue(previous, refOf(input), fields, context.now());
    await saveDueRow(sql, context, previous, change);
  });
}

async function writeDue(
  sql: Sql,
  context: DataContext,
  ref: BillDueRef,
  isSkipped: boolean,
): Promise<void> {
  const bill = await readBill(sql, ref.billId);
  const previous = ownChange(bill, ref.key);
  if ((previous?.is_skipped ?? false) === isSkipped) return;
  const due = readDue(bill, ref.key);
  const isInstallment = due.kind === 'monthly' && bill.values.payments !== null;
  const isAllowed = isSkipped ? !isInstallment && due.payments.length === 0 : due.canTakeSkipBack;
  if (!isAllowed) throw new DomainError('due_fixed');
  const change = isSkipped
    ? skipDue(previous, refOf(ref), context.now())
    : takeSkipBack(previous!, context.now());
  await saveDueRow(sql, context, previous, change);
}

export function skipBillDue(context: DataContext, ref: BillDueRef): Promise<void> {
  return context.database.write((sql) => writeDue(sql, context, ref, true));
}

export function takeBillSkipBack(context: DataContext, ref: BillDueRef): Promise<void> {
  return context.database.write((sql) => writeDue(sql, context, ref, false));
}

export function stopBill(context: DataContext, billId: string): Promise<void> {
  return context.database.write(async (sql) => {
    const { values } = await readBill(sql, billId);
    if (values.stopped_from !== null) return;
    const { changes } = await readPlan(sql);
    await saveBillRow(sql, context, billId, values, {
      ...values,
      stopped_from: stoppedFrom(todayOf(context), changes),
      updated_at: context.now(),
    });
  });
}
