import type { PlacedLimit, PlacedMove } from './budgetValues';
import { findReplaced } from './moveState';

export interface TwinGroup {
  readonly categoryIds: readonly string[];
  readonly moveId: string;
  readonly sides: readonly (readonly string[])[];
}

type Side = ReadonlyMap<string, string>;

const sidesOf = ({ values }: PlacedMove) => [values.source_id, values.target_id];

function liveByCategory(own: readonly PlacedLimit[]) {
  const found = new Map<string, string[]>();
  for (const { id, values } of own) {
    if (values.deleted_at !== null) continue;
    found.set(values.category_id, [...(found.get(values.category_id) ?? []), id]);
  }
  return found;
}

function connected(links: readonly Side[]): Set<string>[] {
  let groups: Set<string>[] = [];
  for (const link of links) {
    const touched = groups.filter((group) => [...link.keys()].some((key) => group.has(key)));
    const joined = new Set([...touched.flatMap((group) => [...group]), ...link.keys()]);
    groups = [...groups.filter((group) => !touched.includes(group)), joined];
  }
  return groups;
}

function toSides(
  categoryIds: readonly string[],
  links: readonly Side[],
  live: ReadonlyMap<string, readonly string[]>,
): string[][] {
  const clusters: Map<string, string>[] = [];
  for (const link of links) {
    const found = clusters.find((cluster) =>
      [...link].every(([category, id]) => (cluster.get(category) ?? id) === id),
    );
    if (found) link.forEach((id, category) => found.set(category, id));
    else clusters.push(new Map(link));
  }
  const shown = categoryIds.map((category) => live.get(category)![0]!);
  const sides = [
    shown,
    ...clusters.map((cluster) =>
      categoryIds.map((category, index) => cluster.get(category) ?? shown[index]!),
    ),
  ];
  categoryIds.forEach((category, index) => {
    for (const id of live.get(category)!) {
      if (!sides.some((side) => side[index] === id)) sides.push(shown.with(index, id));
    }
  });
  return [...new Map(sides.map((side) => [side.join(), side])).values()];
}

export function twinGroups(own: readonly PlacedLimit[], moves: readonly PlacedMove[]): TwinGroup[] {
  const live = liveByCategory(own);
  const categoryOfLimit = new Map(
    [...live].flatMap(([category, ids]) => ids.map((id) => [id, category] as const)),
  );
  const isShown = (id: string) => live.get(categoryOfLimit.get(id)!)![0] === id;
  const replaced = findReplaced(moves);
  const linking = moves.filter(
    (move) =>
      move.values.deleted_at === null &&
      !replaced.has(move.id) &&
      sidesOf(move).every((id) => categoryOfLimit.has(id)) &&
      !sidesOf(move).every(isShown),
  );
  const linkOf = (move: PlacedMove): Side =>
    new Map(sidesOf(move).map((id) => [categoryOfLimit.get(id)!, id]));
  return connected(linking.map(linkOf)).map((group) => {
    const categoryIds = [...group].sort();
    const inside = linking.filter((move) => group.has(categoryOfLimit.get(move.values.source_id)!));
    return {
      categoryIds,
      moveId: inside[0]!.id,
      sides: toSides(categoryIds, inside.map(linkOf), live),
    };
  });
}
