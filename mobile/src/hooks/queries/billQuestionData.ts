import { dueId } from '@/data/bills/ids';
import { ownChange, readBills, readDue } from '@/data/bills/billRows';
import { todayOf } from '@/data/context';
import { routinePeriodId } from '@/data/routines/ids';
import { readRoutines } from '@/data/routines/routineRows';
import { listBillQuestions, type BillQuestion } from '@/data/sync/billQuestions';
import type { ItemRef } from '@/data/sync/outbox';
import { readPhoneNames, readPhoneOfItem, type PhoneOfChange } from '@/data/sync/phoneOfItem';
import type { SyncContext } from '@/data/sync/syncState';
import type { BillData } from '@/domain/bills/billDues';
import type { BillValues, DueValues, MonthKey } from '@/domain/bills/billValues';
import { dueOf, type Due } from '@/domain/bills/due';
import type { RoutineData, RoutineValues } from '@/domain/bills/routines';
import { dateOfKey, termAt } from '@/domain/bills/schedule';
import { changeTimeOf } from '@/domain/sync/values';

export type Origin = PhoneOfChange & { readonly time: number | null };

export interface BillSubject {
  readonly name: string;
  readonly categoryId: string | null;
  readonly routineType: RoutineValues['type'] | null;
  readonly due: Due | null;
}

export type BillQuestionData = BillSubject & {
  readonly question: BillQuestion;
  readonly skip: Origin | null;
  readonly record: Origin | null;
};

type VersionQuestion = Extract<BillQuestion, { kind: 'versions' }>;

interface Rows {
  readonly bills: readonly BillData[];
  readonly routines: readonly RoutineData[];
}

const nothing: BillSubject = { name: '', categoryId: null, routineType: null, due: null };

function versionSubject({ question, since }: VersionQuestion, rows: Rows): BillSubject {
  const { item, versions, shownId } = question;
  const values = (versions.find(({ id }) => id === shownId) ?? versions[0])?.values;
  if (!values) return nothing;
  if (item.type === 'bill' || item.type === 'routine') {
    const { terms, type } = values as unknown as BillValues & Partial<RoutineValues>;
    const term = termAt(terms, since?.key ?? terms.at(-1)!.from);
    return {
      ...nothing,
      name: term.name,
      categoryId: term.category_id,
      routineType: item.type === 'routine' ? (type ?? null) : null,
    };
  }
  if (item.type === 'due') {
    const { bill_id: billId, due_key: key } = values as unknown as DueValues;
    const bill = rows.bills.find(({ id }) => id === billId);
    if (!bill) return nothing;
    const { name, categoryId } = readDue(bill, key);
    return { ...nothing, name, categoryId, due: dueOf(bill.values, key, []) };
  }
  const { routine_id: routineId, period_key: key } = values as {
    routine_id?: string;
    period_key?: MonthKey;
  };
  const routine = rows.routines.find(({ id }) => id === routineId);
  if (!routine || !key) return nothing;
  const term = termAt(routine.values.terms, key);
  return {
    name: term.name,
    categoryId: term.category_id,
    routineType: routine.values.type,
    due: {
      key,
      date: dateOfKey(term, key),
      kind: 'monthly',
      name: term.name,
      isChanging: false,
      termAmount: term.amount,
      ownAmount: null,
      categoryId: term.category_id,
      addsToLimit: false,
      reminder: null,
    },
  };
}

function subjectOf(question: BillQuestion, rows: Rows): BillSubject {
  if (question.kind === 'versions') return versionSubject(question, rows);
  if (question.kind === 'confirmed_skipped') {
    const routine = rows.routines.find(({ id }) => id === question.routineId);
    const term = routine && termAt(routine.values.terms, question.key);
    return {
      ...nothing,
      name: question.name,
      categoryId: term?.category_id ?? null,
      routineType: question.type,
    };
  }
  const bill = rows.bills.find(({ id }) => id === question.billId);
  return {
    ...nothing,
    name: question.name,
    categoryId: bill ? readDue(bill, question.key).categoryId : null,
  };
}

async function readRecordOrigin(
  context: SyncContext,
  question: BillQuestion,
): Promise<Origin | null> {
  if (question.kind !== 'confirmed_skipped') return null;
  const record = await context.database.first<{ updated_at: number }>(
    'SELECT updated_at FROM records WHERE id = ?',
    [question.recordId],
  );
  const phoneOf = await readPhoneNames(context.database);
  return {
    ...(await readPhoneOfItem(context.database, phoneOf, {
      type: 'record',
      id: question.recordId,
    })),
    time: record ? changeTimeOf(record) : null,
  };
}

async function readSkip(
  context: SyncContext,
  question: BillQuestion,
  rows: Rows,
): Promise<Origin | null> {
  if (question.kind !== 'paid_skipped' && question.kind !== 'confirmed_skipped') return null;
  let item: ItemRef;
  let changedAt: number | undefined;
  if (question.kind === 'paid_skipped') {
    const bill = rows.bills.find(({ id }) => id === question.billId);
    item = { type: 'due', id: dueId(question.billId, question.key) };
    changedAt = bill && ownChange(bill, question.key)?.updated_at;
  } else {
    const routine = rows.routines.find(({ id }) => id === question.routineId);
    item = { type: 'routine_period', id: routinePeriodId(question.routineId, question.key) };
    changedAt = routine?.periods.find(({ period_key }) => period_key === question.key)?.updated_at;
  }
  const phoneOf = await readPhoneNames(context.database);
  return {
    ...(await readPhoneOfItem(context.database, phoneOf, item)),
    time: changedAt === undefined ? null : changeTimeOf({ updated_at: changedAt }),
  };
}

export async function readBillQuestionData(context: SyncContext): Promise<BillQuestionData[]> {
  const questions = await listBillQuestions(context);
  if (questions.length === 0) return [];
  const rows: Rows = {
    bills: await readBills(context.database),
    routines: await readRoutines(context.database, todayOf(context)),
  };
  const data: BillQuestionData[] = [];
  for (const question of questions) {
    data.push({
      question,
      ...subjectOf(question, rows),
      skip: await readSkip(context, question, rows),
      record: await readRecordOrigin(context, question),
    });
  }
  return data;
}
