import type { Random } from './testRandom';
import {
  mustSendComplete,
  parentsOfEdit,
  resolveVersions,
  type Resolution,
  type Version,
} from './versions';

export type ResolveRule = typeof resolveVersions;

interface Change {
  readonly version: Version;
  readonly removes: readonly string[];
}

interface Phone {
  readonly id: string;
  readonly versions: Map<string, Version>;
  readonly removed: Set<string>;
  readonly sent: Change[];
  lastPlace: number;
  generation: number;
}

const newPhone = (id: string): Phone => ({
  id,
  versions: new Map(),
  removed: new Set(),
  sent: [],
  lastPlace: 0,
  generation: 0,
});

const versionsOf = (phone: Phone) => [...phone.versions.values()];

export class TestCopies {
  readonly phones = ['A', 'B', 'C'].map(newPhone);
  private readonly rule: ResolveRule;
  private readonly random: Random;
  private readonly isFavorite: boolean;
  private server: Change[] = [];
  private emptied = new Set<string>();
  private generation = 0;
  private count = 0;

  constructor(rule: ResolveRule, random: Random) {
    this.rule = rule;
    this.random = random;
    this.isFavorite = random(3) === 0;
  }

  resolve = (phone: Phone): Resolution => this.rule(versionsOf(phone), phone.removed);

  private add(phone: Phone, change: Pick<Version, 'kind' | 'key' | 'parents'>, isOnlyUse = false) {
    this.count += 1;
    const version: Version = {
      ...change,
      isOnlyUse,
      id: `v${this.count}`,
      phone: phone.id,
      place: null,
      number: phone.sent.length + 1,
    };
    const removes =
      version.kind === 'removed'
        ? [...new Set(versionsOf(phone).flatMap(({ id, parents }) => [id, ...parents]))]
        : [];
    phone.versions.set(version.id, version);
    removes.forEach((id) => phone.removed.add(id));
    phone.sent.push({ version, removes });
  }

  start() {
    const [first] = this.phones;
    if (!first) return;
    this.add(first, { kind: 'kept', key: 'start', parents: [] });
    this.synchronize();
  }

  step() {
    const phone = this.phones[this.random(3)];
    if (!phone) return;
    const resolution = this.resolve(phone);
    const { state, shown, isQuestion, open } = resolution;
    const action = this.random(10);
    if (action === 0) return this.receive(phone, 1 + this.random(3));
    if (action === 1) return this.receive(phone);
    if (action === 2) return this.send(phone, 1 + this.random(3));
    if (action === 3) return this.send(phone);
    if (action === 4 && this.random(4) === 0) return this.restoreServer();
    if (state === 'gone' || !shown) return;
    const parents = isQuestion ? open.map(({ id }) => id) : parentsOfEdit(resolution);
    const removalParents = open.filter(({ kind }) => kind === 'deleted').map(({ id }) => id);
    if (isQuestion && action > 6) return;
    if (state === 'deleted') {
      if (action > 6) this.add(phone, { kind: 'removed', key: 'removed', parents: removalParents });
      else this.add(phone, { kind: 'kept', key: `restored ${this.random(2)}`, parents });
      return;
    }
    if (action === 5 && this.isFavorite) {
      this.add(phone, { kind: 'removed', key: 'removed', parents: [] });
    } else if (action === 5) {
      this.add(phone, { kind: 'deleted', key: 'deleted', parents });
    } else if (action === 6 && this.isFavorite && !isQuestion) {
      this.add(phone, { kind: 'kept', key: shown.key, parents }, true);
    } else {
      this.add(phone, { kind: 'kept', key: `edit ${this.random(6)}`, parents });
    }
  }

  private restoreServer() {
    this.server = this.server.slice(0, Math.max(1, this.server.length - 1 - this.random(3)));
    this.emptied = new Set(this.server.flatMap(({ removes }) => removes));
    this.generation += 1;
  }

  private send(phone: Phone, limit = Infinity) {
    const known = new Set(this.server.map(({ version }) => version.id));
    const waiting = phone.sent.filter(({ version }) => !known.has(version.id));
    for (const change of waiting.slice(0, limit)) {
      this.server.push(change);
      change.removes.forEach((id) => this.emptied.add(id));
    }
  }

  private receive(phone: Phone, limit = Infinity) {
    if (phone.generation !== this.generation) {
      phone.generation = this.generation;
      phone.lastPlace = 0;
      for (const [id, version] of phone.versions) {
        phone.versions.set(id, { ...version, place: null });
      }
    }
    const page = this.server.slice(phone.lastPlace, phone.lastPlace + limit);
    for (const { version, removes } of page) {
      phone.lastPlace += 1;
      removes.forEach((id) => phone.removed.add(id));
      if (this.emptied.has(version.id) && !phone.versions.has(version.id)) continue;
      phone.versions.set(version.id, { ...version, place: phone.lastPlace });
    }
  }

  synchronize() {
    for (let round = 0; round < 4; round += 1) {
      for (const phone of this.phones) {
        this.send(phone);
        this.receive(phone);
        const versions = versionsOf(phone);
        if (!mustSendComplete(versions, phone.removed, phone.id)) continue;
        const { shown, open } = this.resolve(phone);
        const removals = versions.filter(({ kind }) => kind === 'removed');
        const parents = [...new Set([...open, ...removals].map(({ id }) => id))];
        this.add(phone, { kind: 'kept', key: shown?.key ?? '', parents });
      }
    }
  }

  views() {
    const fresh = newPhone('D');
    this.receive(fresh);
    return [...this.phones, fresh].map((phone) => {
      const { state, shown, open, isQuestion } = this.resolve(phone);
      const openIds = open.map(({ id }) => id).sort();
      return JSON.stringify({ state, shown: shown?.id, openIds, isQuestion });
    });
  }
}
