import { load } from './product.mjs';

const { resolveVersions } = await load('domain/sync/versions');
const { comparisonKey } = await load('domain/sync/values');

const notCompared = ['made_in', 'created_at'];
const keyOfValues = (type, values) =>
  comparisonKey(
    type,
    Object.fromEntries(Object.entries(values).filter(([name]) => !notCompared.includes(name))),
  );

let lastId = 0;
export const newId = (word) => `${word}-${(lastId += 1)}`;

export class Server {
  log = [];
}

export class Phone {
  known = new Map();
  local = new Map();
  queue = [];
  sent = 0;
  read = 0;
  madeAlone = 0;

  constructor(name, server, order) {
    this.name = name;
    this.server = server;
    this.order = order;
  }

  versionsOf(item) {
    return [...this.known.values()].filter((it) => it.item === item);
  }

  resolve(item) {
    return resolveVersions(this.versionsOf(item), new Set());
  }

  shown(item) {
    const own = this.local.get(item);
    if (own) return { values: own.values, place: null, first: this.firstPlace(item) };
    const { shown } = this.resolve(item);
    if (!shown) return null;
    return { values: shown.values, place: shown.place, first: this.firstPlace(item) };
  }

  firstPlace(item) {
    const places = this.versionsOf(item).map(({ place }) => place ?? Infinity);
    return places.length > 0 ? Math.min(...places) : Infinity;
  }

  items(type) {
    const names = [...this.known.values()].filter((it) => it.type === type).map((it) => it.item);
    const own = [...this.local.entries()].filter(([, it]) => it.type === type).map(([item]) => item);
    return [...new Set([...names, ...own])];
  }

  write(type, item, values) {
    this.local.set(item, { type, values });
    if (!this.queue.some((it) => it.item === item)) this.queue.push({ type, item });
  }

  send(count = Infinity) {
    this.receive();
    const sorted = [...this.queue].sort(
      (first, second) => this.order.indexOf(first.type) - this.order.indexOf(second.type),
    );
    for (const { type, item } of sorted.slice(0, count)) {
      const { values } = this.local.get(item);
      const { open, shown } = this.resolve(item);
      const key = keyOfValues(type, values);
      this.queue = this.queue.filter((it) => it.item !== item);
      this.local.delete(item);
      if (shown?.key === key) continue;
      const isQuestion = this.resolve(item).isQuestion && !values.selected;
      const parents = (isQuestion ? open.filter((it) => it.key === shown.key) : open).map(({ id }) => id);
      this.server.log.push({
        id: newId('change'),
        type,
        item,
        phone: this.name,
        number: (this.sent += 1),
        parents,
        kind: typeof values.deleted_at === 'number' ? 'deleted' : 'kept',
        isOnlyUse: false,
        key,
        values,
      });
    }
    this.receive();
  }

  receive(count = Infinity) {
    const page = this.server.log.slice(this.read, this.read + count);
    page.forEach((change, i) => this.known.set(change.id, { ...change, place: this.read + i + 1 }));
    this.read += page.length;
  }

  questions(type) {
    return this.items(type).filter((item) => this.resolve(item).isQuestion);
  }
}
