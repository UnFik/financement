import { categoryChoice } from '@/components/CategoryPanel';
import type { BillAnswer, BillQuestion, PaymentOption } from '@/data/sync/billQuestions';
import type { Selection } from '@/data/sync/questions';
import type { BillValues } from '@/domain/bills/billValues';
import type { RoutineValues } from '@/domain/bills/routines';
import { dateOfKey, termAt } from '@/domain/bills/schedule';
import { parseLocalDate, partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, money, sumMoney } from '@/domain/money';
import type { BillQuestionData } from '@/hooks/queries/billQuestionData';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import type { Questions } from '@/hooks/queries/useQuestions';
import { formatDate, formatDay, t } from '@/i18n';
import { labelled, sidesView, type AnswerView, type Screen, type Side } from './answerView';
import { numberText } from './questionTexts';
import { type Look, type ShownQuestion, type ShownVersion } from './questionVersions';

export interface BillRow {
  readonly question: BillQuestion;
  readonly title: string;
  readonly detail: string;
  readonly look: Look;
}

type Values = Readonly<Record<string, unknown>>;
type FieldKey =
  | 'amount'
  | 'name'
  | 'date'
  | 'kind'
  | 'category'
  | 'wallet'
  | 'destination'
  | 'reminder'
  | 'limit'
  | 'payments'
  | 'status';

interface Field {
  readonly key: FieldKey;
  readonly label: string;
  readonly value: string;
}

const skipLook: Look = { icon: 'clock', tone: 'orange' };

const kindTexts = {
  once: 'billForm.once',
  monthly: 'billForm.monthly',
  yearly: 'billForm.yearly',
} as const;

const dayText = (date: LocalDate, today: LocalDate) =>
  formatDay(partsOf(date), partsOf(today), 'dayMonth');

function lookOf({ question, categoryId, routineType }: BillQuestionData, data: Questions): Look {
  const icon = data.categories.find(({ id }) => id === categoryId)?.icon;
  if (icon) {
    const choice = categoryChoice({ id: '', name: '', icon });
    return { icon: choice.icon ?? 'category', tone: choice.tone ?? 'lilac' };
  }
  const isRoutine = routineType !== null || question.kind === 'confirmed_skipped';
  return { icon: isRoutine ? 'transfer' : 'card', tone: 'lilac' };
}

const sinceText = (date: LocalDate) => formatDate(partsOf(date), 'dayMonth');

const isRoutineItem = (type: string) => type === 'routine' || type === 'routine_period';

export function billRow(entry: BillQuestionData, data: Questions, today: LocalDate): BillRow {
  const { question } = entry;
  return {
    question,
    title: entry.name,
    detail: detailOf(question, today),
    look: lookOf(entry, data),
  };
}

function detailOf(question: BillQuestion, today: LocalDate): string {
  if (question.kind === 'versions') {
    return t('syncBills.rowVersions', {
      type: t(isRoutineItem(question.question.item.type) ? 'syncBills.routine' : 'syncBills.bill'),
      count: question.question.versions.length,
    });
  }
  const date = dayText(question.date, today);
  if (question.kind === 'paid_skipped') return t('syncBills.rowPaidSkipped', { date });
  if (question.kind === 'confirmed_skipped') return t('syncBills.rowConfirmedSkipped', { date });
  return question.payments.length === 2
    ? t('syncBills.rowPaidTwice', { date })
    : t('syncBills.rowPaidTimes', { date, times: numberText(question.payments.length) });
}

export function billPage(
  entry: BillQuestionData,
  data: Questions,
  today: LocalDate,
  screen: Screen,
): AnswerView<BillAnswer> {
  const { question } = entry;
  if (question.kind === 'versions') return versionsPage(entry, question, data, today, screen);
  if (question.kind === 'payments') return paymentsPage(entry, question, data, today, screen);
  return skippedPage(entry, question, data, today, screen);
}

const asMoney = (value: unknown) =>
  typeof value === 'number' ? formatMoney(money(value)) : t('billForm.changing');

const categoryText = (data: Questions, id: unknown) => {
  if (id === null) return t('billForm.budgetCard');
  const category = data.categories.find((entry) => entry.id === id);
  return category ? nameOfCategory(category) : t('syncQuestions.unknown');
};

const reminderText = (days: unknown) => {
  if (days === null) return t('billForm.reminderNone');
  return days === 0 ? t('billForm.reminder0') : t('syncBills.reminderDays', { days: String(days) });
};

const field = (key: FieldKey, label: string, value: string): Field => ({ key, label, value });

function fieldsOf(
  entry: BillQuestionData,
  type: string,
  since: Extract<BillQuestion, { kind: 'versions' }>['since'],
  values: Values,
  data: Questions,
  today: LocalDate,
): Field[] {
  if (type === 'bill') {
    const bill = values as unknown as BillValues;
    const key = since?.key ?? bill.terms.at(-1)!.from;
    const term = termAt(bill.terms, key);
    return [
      field('amount', t('recordEntry.amount'), asMoney(term.amount)),
      field('name', t('syncQuestions.name'), term.name),
      field('date', t('billForm.dateTitle'), dayText(dateOfKey(term, key), today)),
      field('kind', t('billForm.scheduleLabel'), t(kindTexts[term.kind])),
      field('category', t('billForm.budgetLabel'), categoryText(data, term.category_id)),
      field('reminder', t('billForm.reminderLabel'), reminderText(term.reminder)),
      field('limit', t('billForm.addToLimit'), yesOrNo(term.adds_to_limit)),
      field(
        'payments',
        t('billForm.paymentsLabel'),
        bill.payments === null
          ? t('billForm.paymentsAlways')
          : t('billForm.paymentsValue', { count: bill.payments }),
      ),
      field('status', t('syncBills.status'), stopText(bill.stopped_from)),
    ];
  }
  if (type === 'routine') {
    const routine = values as unknown as RoutineValues;
    const key = since?.key ?? routine.terms.at(-1)!.from;
    const term = termAt(routine.terms, key);
    return [
      field('amount', t('recordEntry.amount'), asMoney(term.amount)),
      field('name', t('syncQuestions.name'), term.name),
      field('date', t('recordHistory.date'), dayText(dateOfKey(term, key), today)),
      field('category', t('recordHistory.category'), categoryText(data, term.category_id)),
      field('wallet', t('recordHistory.wallet'), walletName(data, term.wallet_id)),
      ...(term.to_wallet_id
        ? [field('destination', t('recordEntry.destination'), walletName(data, term.to_wallet_id))]
        : []),
      field('status', t('syncBills.status'), stopText(routine.stopped_on)),
    ];
  }
  const skipText = t(values.is_skipped ? 'syncBills.skipped' : 'syncBills.notSkipped');
  if (type === 'routine_period') return [field('status', t('syncBills.status'), skipText)];
  const due = entry.due;
  if (!due) return [];
  const own = <Value>(name: string, usual: Value) =>
    values[name] === undefined ? usual : (values[name] as Value);
  return [
    field('amount', t('recordEntry.amount'), asMoney(own('amount', due.termAmount))),
    field('name', t('syncQuestions.name'), own('name', due.name)),
    field('date', t('billForm.dateTitle'), dayText(own('date', due.date), today)),
    field(
      'category',
      t('billForm.budgetLabel'),
      categoryText(data, own('category_id', due.categoryId)),
    ),
    field('reminder', t('billForm.reminderLabel'), reminderText(own('reminder', due.reminder))),
    field('limit', t('billForm.addToLimit'), yesOrNo(own('adds_to_limit', due.addsToLimit))),
    field('status', t('syncBills.status'), skipText),
  ];
}

const yesOrNo = (value: boolean) => t(value ? 'syncBills.yes' : 'syncBills.no');
const stopText = (stoppedOn: LocalDate | null) =>
  t(stoppedOn === null ? 'syncBills.running' : 'syncBills.stopped');

function versionsPage(
  entry: BillQuestionData,
  { question, since, previousAmount }: Extract<BillQuestion, { kind: 'versions' }>,
  data: Questions,
  today: LocalDate,
  screen: Screen,
): AnswerView<BillAnswer> {
  const { item, versions, shownId } = question;
  const { type } = item;
  const look = lookOf(entry, data);
  const compared = versions.map((version) => ({
    version,
    fields: version.values
      ? fieldsOf(entry, type, since, version.values as Values, data, today)
      : [],
  }));
  const isDifferent = (key: FieldKey) =>
    new Set(compared.map(({ fields }) => fields.find((it) => it.key === key)?.value)).size > 1;
  const different = (compared[0]?.fields ?? []).map(({ key }) => key).filter(isDifferent);
  const [mainKey] = different;
  const typeText = t(isRoutineItem(type) ? 'syncBills.routine' : 'syncBills.bill');
  const sides = labelled(
    compared.map(({ version, fields }) => {
      const main = fields.find(({ key }) => key === mainKey);
      const changedAt = version.values?.updated_at;
      return {
        id: version.id,
        phoneName: version.phoneName,
        isThisPhone: version.isThisPhone,
        caption: captionOf(main, entry.name, typeText, since && sinceText(since.date)),
        value: main?.value ?? entry.name,
        others: fields
          .filter(({ key }) => key !== mainKey && different.includes(key))
          .map(({ label, value }) => t('syncQuestions.field', { label, value })),
        time: typeof changedAt === 'number' ? changedAt : null,
        isChange: true,
        isInUse: version.id === shownId,
        look,
      };
    }),
  );
  const phones = numberText(versions.length);
  const due = type === 'due' && entry.due;
  const name = previousAmount ? `${entry.name} ${formatMoney(previousAmount)}` : entry.name;
  const subject = due ? `${entry.name} ${dayText(due.date, today)}` : name;
  const seen = versions.map(({ id }) => id);
  return {
    header: t('syncQuestions.header'),
    title: t('syncQuestions.title'),
    text: since
      ? t('syncBills.sinceText', {
          item: subject,
          phones,
          all: t(versions.length === 2 ? 'syncBudgets.groupTwo' : 'syncBudgets.groupAll'),
          date: sinceText(since.date),
        })
      : t('syncQuestions.changedText', { item: subject, phones }),
    info: usedText(sides, mainKey),
    ...sidesView(sides, screen),
    choices: sides.map((side) => ({
      id: side.id,
      label:
        mainKey === 'amount'
          ? t('syncQuestions.useFrom', { value: side.value, phone: side.phone })
          : t('syncQuestions.useVersion', { phone: side.phone }),
      answer: { kind: 'versions', item, versionId: side.id, seen },
    })),
  };
}

function captionOf(
  main: Field | undefined,
  name: string,
  typeText: string,
  since: string | null,
): string {
  if (main?.key === 'amount') return since ? t('syncBills.since', { date: since }) : name;
  if (main?.key === 'name') return typeText;
  return main?.label ?? typeText;
}

function usedText(sides: readonly (Side & { phone: string })[], mainKey?: FieldKey): string {
  const used = sides.find(({ isInUse }) => isInUse);
  if (used && mainKey === 'amount') return t('syncQuestions.usedByAll', { value: used.value });
  if (used && mainKey === 'name') return t('syncQuestions.usedNameByAll', { value: used.value });
  return t('syncQuestions.usedVersionByAll', { phone: used?.phone ?? t('sync.otherPhone') });
}

const byThisPhone = (one: ShownVersion, two: ShownVersion) =>
  Number(two.isThisPhone) - Number(one.isThisPhone);

export function routineAmountPage(
  shown: ShownQuestion,
  data: Questions,
  today: LocalDate,
  screen: Screen,
): AnswerView<Selection> {
  const { question, versions } = shown;
  const { item } = question;
  const routine = question.routine!;
  const sides = [...versions].sort(byThisPhone).map((version) => ({
    id: version.id,
    phone: version.phone,
    phoneName: null,
    isThisPhone: version.isThisPhone,
    caption: routine.name,
    value: version.main?.value ?? '',
    others: version.others.map(({ label, value }) => t('syncQuestions.field', { label, value })),
    time: version.time,
    isInUse: version.isShown,
    look: version.look,
  }));
  const seen = versions.map(({ id }) => id);
  const used = sides.find(({ isInUse }) => isInUse);
  return {
    header: t('syncBills.headerAmount'),
    title: t('syncBills.routineAmountQuestion', { name: routine.name }),
    text: t('syncBills.routineAmountText', {
      name: routine.name,
      date: dayText(parseLocalDate(routine.date), today),
      phones: numberText(versions.length),
    }),
    info: t('syncBills.routineAmountUsed', { value: used?.value ?? '' }),
    ...sidesView(sides, screen),
    choices: sides.map((side) => ({
      id: side.id,
      label: t('syncQuestions.useFrom', { value: side.value, phone: side.phone }),
      answer: { item, versionId: side.id, seen },
    })),
  };
}

export const isRoutineAmount = ({ question, mainKey }: ShownQuestion) =>
  Boolean(question.routine) && !question.hasDeletion && mainKey === 'amount';

export const routineRecordDetail = (shown: ShownQuestion, today: LocalDate): string | null => {
  if (!isRoutineAmount(shown)) return null;
  const { type, date } = shown.question.routine!;
  return t('syncBills.rowRoutineAmount', {
    type: t(type === 'income' ? 'recordEntry.typeIncome' : 'recordEntry.typeTransfer'),
    date: dayText(parseLocalDate(date), today),
    count: shown.versions.length,
  });
};

const walletName = (data: Questions, id: unknown) =>
  data.wallets.find((wallet) => wallet.id === id)?.name ?? t('syncQuestions.unknown');

function paymentOthers(
  payment: PaymentOption,
  payments: readonly PaymentOption[],
  data: Questions,
  today: LocalDate,
): string[] {
  const others: string[] = [];
  if (new Set(payments.map(({ walletId }) => walletId)).size > 1) {
    others.push(walletName(data, payment.walletId));
  }
  if (new Set(payments.map(({ date }) => date)).size > 1) {
    others.push(dayText(payment.date, today));
  }
  return others;
}

function paymentsPage(
  entry: BillQuestionData,
  question: Extract<BillQuestion, { kind: 'payments' }>,
  data: Questions,
  today: LocalDate,
  screen: Screen,
): AnswerView<BillAnswer> {
  const { billId, key, payments } = question;
  const look = lookOf(entry, data);
  const sides = labelled(
    payments.map((payment) => ({
      ...payment,
      id: payment.recordId,
      caption: t('syncBills.payment'),
      value: formatMoney(payment.amount),
      others: paymentOthers(payment, payments, data, today),
      isInUse: payment.isCounted,
      look,
    })),
  );
  const counted = payments.filter(({ isCounted }) => isCounted);
  const seen = payments.map(({ recordId }) => recordId);
  return {
    header: t('syncBills.headerPayment'),
    title: t('syncBills.paymentQuestion'),
    text: t('syncBills.paymentsText', {
      name: entry.name,
      date: dayText(question.date, today),
      phones: numberText(payments.length),
    }),
    info: t('syncBills.paymentsUsed', {
      value: formatMoney(sumMoney(counted.map(({ amount }) => amount))),
      times: numberText(payments.length),
    }),
    ...sidesView(sides, screen),
    choices: sides.map((side) => ({
      id: side.id,
      label:
        sides.length === 2
          ? t('syncBills.useFromPhone', { phone: side.phone })
          : t('syncQuestions.useFrom', { value: side.value, phone: side.phone }),
      answer: {
        kind: 'payments',
        billId,
        key,
        keptRecordIds: side.isCounted ? counted.map(({ recordId }) => recordId) : [side.recordId],
        seen,
      },
    })),
  };
}

function skippedPage(
  entry: BillQuestionData,
  question: Extract<BillQuestion, { kind: 'paid_skipped' | 'confirmed_skipped' }>,
  data: Questions,
  today: LocalDate,
  screen: Screen,
): AnswerView<BillAnswer> {
  const isBill = question.kind === 'paid_skipped';
  const look = lookOf(entry, data);
  const { key } = question;
  const records = isBill
    ? question.payments
    : [
        {
          recordId: question.recordId,
          amount: question.amount,
          isCounted: true,
          ...entry.record!,
        },
      ];
  const recorded: Side[] = records.map((record) => {
    const value = formatMoney(record.amount);
    return {
      id: record.recordId,
      phoneName: record.phoneName,
      isThisPhone: record.isThisPhone,
      caption: entry.name,
      value,
      blockValue: t(isBill ? 'syncBills.paidAmount' : 'syncBills.recordedAmount', { value }),
      time: record.time,
      isInUse: record.isCounted,
      look,
    };
  });
  const skipped: Side = {
    id: 'skip',
    ...entry.skip!,
    caption: entry.name,
    value: t('syncBills.skipped'),
    isInUse: false,
    look: skipLook,
  };
  const values = { name: entry.name, date: dayText(question.date, today) };
  const answer = (isYes: boolean): BillAnswer =>
    question.kind === 'paid_skipped'
      ? {
          kind: 'paid_skipped',
          billId: question.billId,
          key,
          isPaid: isYes,
          seen: question.payments.map(({ recordId }) => recordId),
        }
      : { kind: 'confirmed_skipped', routineId: question.routineId, key, isRecorded: isYes };
  const isTransfer = question.kind === 'confirmed_skipped' && question.type === 'transfer';
  return {
    header: t('syncQuestions.header'),
    title: t(
      isBill
        ? 'syncBills.paidQuestion'
        : isTransfer
          ? 'syncBills.movedQuestion'
          : 'syncBills.receivedQuestion',
      values,
    ),
    text: isBill
      ? t('syncBills.paidSkippedText')
      : t('syncBills.confirmedSkippedText', { name: entry.name }),
    info: t('syncBills.keepInfo', {
      value: formatMoney(sumMoney(records.map(({ amount }) => amount))),
    }),
    ...sidesView(labelled([...recorded, skipped]), screen),
    choices: [
      {
        id: 'yes',
        label: t(isBill ? 'syncBills.takePayment' : 'syncBills.takeRecord'),
        answer: answer(true),
      },
      { id: 'no', label: t('syncBills.takeNo'), variant: 'second', answer: answer(false) },
    ],
  };
}
