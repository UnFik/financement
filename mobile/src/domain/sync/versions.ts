export interface Version {
  readonly id: string;
  readonly phone: string;
  readonly place: number | null;
  readonly number: number;
  readonly parents: readonly string[];
  readonly kind: 'kept' | 'deleted' | 'removed';
  readonly isOnlyUse: boolean;
  readonly key: string;
}

export interface Resolution {
  readonly state: 'kept' | 'deleted' | 'gone';
  readonly shown: Version | null;
  readonly open: readonly Version[];
  readonly isQuestion: boolean;
}

function inServerOrder(first: Version, second: Version) {
  if (first.place !== null && second.place !== null) return first.place - second.place;
  if (first.place === null && second.place === null) return first.number - second.number;
  return first.place === null ? 1 : -1;
}

class Family {
  readonly ordered: readonly Version[];
  private readonly byId: ReadonlyMap<string, Version>;
  private readonly replaced: ReadonlySet<string>;

  constructor(versions: readonly Version[]) {
    this.ordered = [...versions].sort(inServerOrder);
    this.byId = new Map(versions.map((version) => [version.id, version]));
    this.replaced = new Set(versions.flatMap(({ parents }) => parents));
  }

  isReplaced(id: string) {
    return this.replaced.has(id);
  }

  ancestorsOf(version: Version): ReadonlySet<string> {
    const found = new Set<string>();
    const waiting = [...version.parents];
    for (let id = waiting.pop(); id !== undefined; id = waiting.pop()) {
      if (found.has(id)) continue;
      found.add(id);
      waiting.push(...(this.byId.get(id)?.parents ?? []));
    }
    return found;
  }

  follow(): Version | undefined {
    let current = this.ordered[0];
    const seen = new Set<string>();
    while (current && !seen.has(current.id)) {
      const { id } = current;
      seen.add(id);
      const next = this.ordered.find(({ parents }) => parents.includes(id));
      if (!next) return current;
      current = next;
    }
    return current;
  }
}

function knowsRemoval(family: Family, version: Version, removal: Version) {
  const ancestors = family.ancestorsOf(version);
  return ancestors.has(removal.id) || removal.parents.some((id) => ancestors.has(id));
}

function findOpen(family: Family, removed: ReadonlySet<string>): Version[] {
  const all = family.ordered.filter(({ id }) => !family.isReplaced(id) && !removed.has(id));
  const others = all.filter(({ kind }) => kind !== 'removed');
  const removals = all.filter(
    (it) => it.kind === 'removed' && !others.some((other) => knowsRemoval(family, other, it)),
  );
  if (removals.length === 0) return others;
  const isOnlyUsed = (version: Version) => {
    const ancestors = family.ancestorsOf(version);
    return (
      version.isOnlyUse &&
      family.ordered.every(
        ({ id, isOnlyUse }) => isOnlyUse || removed.has(id) || !ancestors.has(id),
      )
    );
  };
  return [...others.filter((version) => !isOnlyUsed(version)), ...removals];
}

export function resolveVersions(
  versions: readonly Version[],
  removed: ReadonlySet<string>,
): Resolution {
  const family = new Family(versions);
  const open = findOpen(family, removed);
  const kept = open.filter(({ kind }) => kind === 'kept');
  const isQuestion = kept.length > 0 && new Set(open.map(({ key }) => key)).size > 1;
  if (kept.length === 0) {
    const isGone = open.length === 0 || open.some(({ kind }) => kind === 'removed');
    return {
      state: isGone ? 'gone' : 'deleted',
      shown: isGone ? null : (open[0] ?? null),
      open,
      isQuestion,
    };
  }
  const hasRemoval = removed.size > 0 || versions.some(({ kind }) => kind === 'removed');
  const last = hasRemoval ? undefined : family.follow();
  const shown = last && kept.includes(last) ? last : (kept[0] ?? null);
  return { state: 'kept', shown, open, isQuestion };
}

export function parentsOfEdit({ shown, open }: Resolution): string[] {
  return open
    .filter((version) => version === shown || version.key === shown?.key)
    .map(({ id }) => id);
}

export function mustSendComplete(
  versions: readonly Version[],
  removed: ReadonlySet<string>,
  phone: string,
): boolean {
  const { state, isQuestion } = resolveVersions(versions, removed);
  if (state !== 'kept' || isQuestion) return false;
  const family = new Family(versions);
  const own = versions.filter((version) => version.phone === phone && version.kind !== 'removed');
  return versions
    .filter(({ kind }) => kind === 'removed')
    .some(
      (removal) =>
        own.some(({ id, kind }) => kind === 'kept' && !removed.has(id)) &&
        !own.some((version) => family.ancestorsOf(version).has(removal.id)),
    );
}
