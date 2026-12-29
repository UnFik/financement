import { createRandom, createReport, load } from './product.mjs';
import { Phone, Server } from './phones.mjs';

const { refundLeft } = await load('domain/refunds/refundRules');
const { money } = await load('domain/money');
const report = createReport('refunds');
let clock = 0;
const idr = (amount) => money(amount, 'IDR');
const isDeleted = ({ deleted_at: at }) => typeof at === 'number';

class RefundPhone extends Phone {
  constructor(name, server) {
    super(name, server, ['record', 'refund']);
  }

  sortQueue() {
    const goesDown = ({ type, item }) => {
      if (type !== 'refund') return 1;
      const sent = this.resolve(item).shown?.values;
      const { values } = this.local.get(item);
      return isDeleted(values) || (sent && !isDeleted(sent) && values.amount < sent.amount) ? 0 : 2;
    };
    this.queue.sort((first, second) => goesDown(first) - goesDown(second));
  }

  send(count) {
    this.order = ['record', 'refund'];
    const { order } = this;
    this.sortQueue();
    this.order = { indexOf: () => 0 };
    super.send(count);
    this.order = order;
  }

  view(isServerOrder = true) {
    const expenses = {};
    for (const id of this.items('record')) {
      const expense = this.shown(id).values;
      const known = this.items('refund').map((item) => ({ item, ...this.shown(item) }));
      const refunds = known.filter(({ values }) => values.expense === id && !isDeleted(values));
      const placed = (it) => (Number.isFinite(it.first) ? it.first : 1e9 + it.values.created_at);
      refunds.sort((a, b) => (isServerOrder ? placed(a) - placed(b) : a.values.created_at - b.values.created_at));
      if (isDeleted(expense) && refunds.length === 0) continue;
      const counted = [];
      const marked = [];
      const parts = expense.parts.map(([categoryId, amount]) => ({ categoryId, amount: idr(amount) }));
      const only = parts.length === 1 ? parts[0].categoryId : null;
      const used = [];
      for (const { item, values } of refunds) {
        const isPart = (values.category === null) === (parts.length === 1);
        const categoryId = isPart ? (values.category ?? only) : undefined;
        const left = refundLeft({ date: '2026-12-01', parts }, used).find((it) => it.categoryId === categoryId);
        if (left && values.amount <= left.amount.amount) {
          used.push({ categoryId, amount: idr(values.amount), date: '2026-12-02' });
          counted.push(item);
        } else marked.push(item);
      }
      const cameBack = used.reduce((sum, { amount }) => sum + amount.amount, 0);
      const spent = parts.reduce((sum, { amount }) => sum + amount.amount, 0);
      expenses[id] = { net: spent - cameBack, counted, marked, isAsked: isDeleted(expense) };
    }
    return expenses;
  }

  expense(id, parts) {
    this.write('record', id, { parts, updated_at: (clock += 1) });
  }

  refund(id, expense, amount, category = null) {
    const created = this.items('refund').includes(id) ? this.shown(id).values.created_at : (clock += 1);
    this.write('refund', id, { expense, amount, category, created_at: created });
  }

  remove(type, id, at = (clock += 1)) {
    if (type === 'record') {
      for (const item of this.items('refund')) {
        const { values } = this.shown(item);
        if (values.expense === id && !isDeleted(values)) this.remove('refund', item, at);
      }
    }
    this.write(type, id, { ...this.shown(id).values, deleted_at: at });
  }

  restore(id) {
    const { deleted_at: at, ...values } = this.shown(id).values;
    this.write('record', id, values);
    for (const item of this.items('refund')) {
      const { deleted_at: time, ...refund } = this.shown(item).values;
      if (refund.expense === id && time === at) this.write('refund', item, refund);
    }
  }
}

const start = (parts = [['fun', 100]]) => {
  const server = new Server();
  const phones = ['A', 'B', 'C'].map((name) => new RefundPhone(name, server));
  phones[0].expense('e', parts);
  phones[0].send();
  phones.forEach((phone) => phone.receive());
  return phones;
};
const settle = (phones) => {
  phones.forEach((phone) => phone.send());
  phones.forEach((phone) => phone.receive());
  for (const phone of phones) {
    report.same('all phones are equal', phone.view(), phones[0].view());
    report.same('no new change', phone.queue.length, 0);
  }
};
const pair = (first, second, isSecondFirst = true) => {
  const phones = start();
  phones[0].refund('a', 'e', first);
  phones[1].refund('b', 'e', second);
  if (isSecondFirst) phones[1].send();
  settle(phones);
  return phones;
};

{
  const phones = pair(60, 70);
  const { e } = phones[0].view();
  report.same('too much', e, { net: 30, counted: ['b'], marked: ['a'], isAsked: false });
  report.same('wallet', 400 + 100 - e.net, 470);
  phones[2].refund('a', 'e', 30);
  settle(phones);
  report.same('changed', phones[1].view().e, { net: 0, counted: ['b', 'a'], marked: [], isAsked: false });
  report.same('they fit', pair(40, 60)[1].view().e, { net: 0, counted: ['b', 'a'], marked: [], isAsked: false });
}
{
  const phones = pair(60, 70);
  phones[1].remove('refund', 'b');
  settle(phones);
  report.same('one is deleted', phones[0].view().e, { net: 40, counted: ['a'], marked: [], isAsked: false });
}
for (const isDeletionFirst of [true, false]) {
  const phones = start();
  phones[0].refund('a', 'e', 40);
  phones[1].remove('record', 'e');
  phones[isDeletionFirst ? 1 : 0].send();
  settle(phones);
  report.same('refund against a deletion', phones[2].view().e, { net: 60, counted: ['a'], marked: [], isAsked: true });
  phones[2].restore('e');
  settle(phones);
  report.same('keep the two', phones[0].view().e, { net: 60, counted: ['a'], marked: [], isAsked: false });
  phones[0].remove('record', 'e');
  settle(phones);
  report.same('delete the two', phones[1].view(), {});
  phones[1].restore('e');
  settle(phones);
  report.same('restore the two', phones[2].view().e.counted, ['a']);
}
{
  const phones = start();
  phones[0].refund('a', 'e', 80);
  phones[1].expense('e', [['fun', 50]]);
  settle(phones);
  report.same('smaller expense', phones[0].view().e, { net: 50, counted: [], marked: ['a'], isAsked: false });
}
{
  const phones = start([['fun', 60], ['food', 40]]);
  phones[0].refund('a', 'e', 40, 'food');
  phones[1].refund('b', 'e', 50, 'fun');
  settle(phones);
  report.same('parts', phones[1].view().e.net, 10);
  phones[0].expense('e', [['fun', 100]]);
  settle(phones);
  report.same('the part is gone', phones[1].view().e, { net: 100, counted: [], marked: ['a', 'b'], isAsked: false });
}
{
  const phones = start();
  phones[0].refund('a', 'e', 80);
  settle(phones);
  phones[0].refund('a', 'e', 40);
  phones[0].expense('e', [['fun', 50]]);
  phones[0].send(1);
  phones[1].receive();
  report.same('stop between two changes of one phone', phones[1].view().e, { net: 60, counted: ['a'], marked: [], isAsked: false });
  settle(phones);
  report.same('after the stop', phones[1].view().e.net, 10);
  phones[0].remove('record', 'e');
  phones[0].send(1);
  phones[1].receive();
  report.same('stop in a deletion', phones[1].view().e, { net: 50, counted: [], marked: [], isAsked: false });
}

function randomRuns(count, isServerOrder, isCounted) {
  let bad = 0;
  let marks = 0;
  let asked = 0;
  const check = (name, isGood) => {
    if (!isGood) bad += 1;
    if (isCounted) report.same(name, isGood, true);
  };
  for (let seed = 1; seed <= count; seed += 1) {
    const random = createRandom(seed);
    const phones = start();
    let made = 0;
    for (let step = 0; step < 24; step += 1) {
      const phone = random.pick(phones);
      const kind = random.below(9);
      const present = phone.view(isServerOrder).e;
      if (kind < 3 && present) {
        const amount = 10 * (1 + random.below(8));
        if (present.net >= amount) phone.refund(`r${(made += 1)}`, 'e', amount);
      } else if (kind === 3 && present) phone.expense('e', [['fun', 10 * (3 + random.below(12))]]);
      else if (kind === 4 && present) phone.remove('record', 'e');
      else if (kind === 5 && !present) phone.restore('e');
      else if (kind === 6) phone.send(1 + random.below(2));
      else phone.receive(1 + random.below(2));
      const view = phone.view(isServerOrder).e;
      check('never less than zero', !view || view.net >= 0);
    }
    phones.forEach((phone) => phone.send());
    phones.forEach((phone) => phone.receive());
    const wanted = JSON.stringify(phones[0].view(isServerOrder));
    for (const phone of phones) {
      check('equal on all phones', JSON.stringify(phone.view(isServerOrder)) === wanted);
      check('nothing to send', phone.queue.length === 0);
    }
    marks += phones[0].view(isServerOrder).e?.marked.length ?? 0;
    asked += Number(phones[0].view(isServerOrder).e?.isAsked ?? false);
  }
  return { bad, marks, asked };
}
const good = randomRuns(3000, true, true);
console.log(`random: 3000 runs, ${good.marks} marked refunds and ${good.asked} deletion questions at the end`);
const late = pair(60, 70);
report.end({
  'the order of the clock of the phone': JSON.stringify(late[0].view(false).e.counted) === '["b"]' ? 0 : 1,
});
