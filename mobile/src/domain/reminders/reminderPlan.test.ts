import { createHash } from 'node:crypto';

import type { BillData, BillPayment } from '@/domain/bills/billDues';
import type { BillTerm, BillValues, DueValues, MonthKey } from '@/domain/bills/billValues';
import { rupiah } from '@/domain/money';
import type { LocalDate } from '@/domain/localDate';
import {
  DEFAULT_REMINDER,
  defaultOnceReminder,
  reminderChoices,
  reminderPlan,
  type ReminderMoment,
} from './reminderPlan';

const toId = (text: string) => createHash('sha256').update(text).digest('hex');
const morning = (today: LocalDate): ReminderMoment => ({ today, isAfterNine: false });
const late = (today: LocalDate): ReminderMoment => ({ today, isAfterNine: true });

const term = (day: number, rest: Partial<BillTerm> = {}): BillTerm => ({
  from: '2026-12',
  first: '2026-12',
  day,
  kind: 'monthly',
  name: 'Internet',
  is_changing: false,
  amount: rupiah(350_000).amount,
  category_id: 'internet',
  adds_to_limit: true,
  reminder: 3,
  ...rest,
});

const billOf = (
  id: string,
  day: number,
  values: Partial<BillValues> = {},
  rest: Partial<BillData> = {},
): BillData => ({
  id,
  values: {
    terms: [term(day)],
    payments: null,
    made_category: true,
    stopped_from: null,
    created_at: 0,
    updated_at: 0,
    ...values,
  },
  changes: [],
  payments: [],
  ...rest,
});

const internet = billOf('internet', 25);

const change = (fields: Partial<DueValues>): DueValues => ({
  bill_id: 'internet',
  due_key: '2026-12',
  is_skipped: false,
  created_at: 0,
  updated_at: 0,
  ...fields,
});

const payment = (amount: number, isInTrash = false): BillPayment => ({
  id: 'payment',
  values: {
    bill_id: 'internet',
    due_key: '2026-12',
    record_id: 'record',
    total: null,
    known: [],
    created_at: 1,
  },
  amount: rupiah(amount).amount,
  paidOn: '2026-12-21',
  isInTrash,
  firstPlace: null,
});

const plan = (bills: BillData[], now: ReminderMoment, planned: readonly string[] = []) =>
  reminderPlan({ bills, now, planned: new Set(planned), toId });
const days = (bill: BillData, now = morning('2026-12-21'), planned: readonly string[] = []) =>
  plan([bill], now, planned)
    .slice(0, 2)
    .map(({ remindOn }) => remindOn);
const idOf = (bill: string, key: MonthKey, remindOn: LocalDate) =>
  toId(JSON.stringify([bill, key, remindOn]));

describe('choices of the reminder', () => {
  it('TAG-21: the default is 3 days', () => {
    expect(DEFAULT_REMINDER).toBe(3);
  });

  it('TAG-21: gives the example days of the panel', () => {
    const choices = reminderChoices('2026-12-31', morning('2026-12-01'));

    expect(choices.map(({ days: before, remindOn }) => [before, remindOn])).toEqual([
      [0, '2026-12-31'],
      [1, '2026-12-30'],
      [3, '2026-12-28'],
      [7, '2026-12-24'],
    ]);
  });

  it('TAG-21: two bills have their own choice', () => {
    const listrik = billOf('listrik', 19, { terms: [term(19, { reminder: null })] });

    expect(plan([internet, listrik], morning('2026-12-01'))[0]).toEqual({
      id: idOf('internet', '2026-12', '2026-12-22'),
      remindOn: '2026-12-22',
      dueOn: '2026-12-25',
    });
    expect(plan([listrik], morning('2026-12-01'))).toEqual([]);
  });

  it('TAG-21: a one-time bill in two days starts with 1 day', () => {
    const now = morning('2026-12-21');

    expect(defaultOnceReminder('2026-12-23', now)).toBe(1);
    expect(
      reminderChoices('2026-12-23', now).map(({ isPast, remindOn }) => [remindOn, isPast]),
    ).toEqual([
      ['2026-12-23', false],
      ['2026-12-22', false],
      ['2026-12-20', true],
      ['2026-12-16', true],
    ]);
  });

  it('TAG-21: a one-time bill of today after 09.00 has no reminder', () => {
    expect(defaultOnceReminder('2026-12-21', late('2026-12-21'))).toBeNull();
    expect(reminderChoices('2026-12-21', late('2026-12-21')).every(({ isPast }) => isPast)).toBe(
      true,
    );
    expect(defaultOnceReminder('2026-12-21', morning('2026-12-21'))).toBe(0);
    expect(defaultOnceReminder('2026-12-31', morning('2026-12-21'))).toBe(3);
  });

  it('TAG-21: a monthly bill with a passed reminder starts with the next date', () => {
    expect(days(billOf('internet', 23))[0]).toBe('2027-01-20');
  });
});

describe('plan of the reminders', () => {
  it('D-5: has the reminders of 400 days', () => {
    const all = plan([internet], morning('2026-12-21'));

    expect(all).toHaveLength(14);
    expect(all.at(-1)).toMatchObject({ remindOn: '2028-01-22', dueOn: '2028-01-25' });
  });

  it('D-5: has the next date of a yearly bill', () => {
    const yearly = billOf('pajak', 15, {
      terms: [term(15, { kind: 'yearly', from: '2027-03', first: '2027-03', reminder: 7 })],
    });

    expect(days(yearly)).toEqual(['2027-03-08']);
    expect(days(yearly, morning('2027-03-09'))).toEqual(['2028-03-08']);
  });

  it('TAG-9: has an opaque id and two dates, without a name or an amount', () => {
    const [first] = plan([internet], morning('2026-12-21'));

    expect(Object.keys(first!).sort()).toEqual(['dueOn', 'id', 'remindOn']);
    expect(first!.id).toMatch(/^[0-9a-f]{64}$/);
  });

  it('D-6: keeps a passed reminder only when it was in the plan', () => {
    const now = late('2026-12-22');
    const id = idOf('internet', '2026-12', '2026-12-22');

    expect(days(internet, now)[0]).toBe('2027-01-22');
    expect(days(internet, now, [id])[0]).toBe('2026-12-22');
    expect(days(internet, morning('2026-12-22'))[0]).toBe('2026-12-22');
    expect(days(internet, morning('2026-12-26'), [id])[0]).toBe('2027-01-22');
  });

  it('D-6: keeps a planned reminder through its due date and not after it', () => {
    const id = idOf('internet', '2026-12', '2026-12-22');
    const first = (today: LocalDate) => plan([internet], late(today), [id])[0]!.id;

    expect(
      ['2026-12-22', '2026-12-23', '2026-12-25'].map((day) => first(day as LocalDate)),
    ).toEqual([id, id, id]);
    expect(first('2026-12-26')).not.toBe(id);
  });

  it.each([
    ['paid', { payments: [payment(350_000)] }],
    ['skipped', { changes: [change({ is_skipped: true })] }],
    ['moved', { changes: [change({ date: '2026-12-28' })] }],
  ])('D-6: removes a planned reminder when its date is %s', (_, rest) => {
    const id = idOf('internet', '2026-12', '2026-12-22');
    const ids = plan([{ ...internet, ...rest }], late('2026-12-23'), [id]).map((item) => item.id);

    expect(ids).not.toContain(id);
  });

  it('TAG-9: a paid date has no reminder, and a part keeps it', () => {
    const paid = { ...internet, payments: [payment(350_000)] };
    const partly = { ...internet, payments: [payment(100_000)] };
    const back = { ...internet, payments: [payment(350_000, true)] };

    expect(days(paid)[0]).toBe('2027-01-22');
    expect(days(partly)[0]).toBe('2026-12-22');
    expect(days(back)[0]).toBe('2026-12-22');
  });

  it('TAG-4: a skipped date has no reminder until the skip is taken back in time', () => {
    const skipped = { ...internet, changes: [change({ is_skipped: true })] };
    const back = { ...internet, changes: [change({ is_skipped: false })] };

    expect(days(skipped)[0]).toBe('2027-01-22');
    expect(days(back, morning('2026-12-20'))[0]).toBe('2026-12-22');
    expect(days(back, morning('2026-12-23'))[0]).toBe('2027-01-22');
  });

  it('TAG-9: a changed date has its new reminder only', () => {
    const moved = { ...internet, changes: [change({ date: '2026-12-28' })] };

    expect(days(moved)).toEqual(['2026-12-25', '2027-01-22']);
  });

  it('TAG-16: a stopped bill has no reminder from the stop', () => {
    const stopped = billOf('internet', 25, { stopped_from: '2027-01-01' });

    expect(plan([stopped], morning('2026-12-21')).map(({ dueOn }) => dueOn)).toEqual([
      '2026-12-25',
    ]);
  });

  it('has the reminders of all bills in the order of the day', () => {
    const listrik = billOf('listrik', 19);

    expect(days(internet)[0]).toBe('2026-12-22');
    expect(
      plan([internet, listrik], morning('2026-12-01'))
        .slice(0, 3)
        .map(({ remindOn }) => remindOn),
    ).toEqual(['2026-12-16', '2026-12-22', '2027-01-16']);
  });
});
