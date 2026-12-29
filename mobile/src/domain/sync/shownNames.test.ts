import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isSameName, longestName } from '@/domain/records/names';
import { randomFrom } from './testRandom';
import { shownNamesOf, type NamedItem } from './shownNames';

interface Example {
  readonly name: string;
  readonly items: readonly { id: string; name: string; created_at: number; built_in: boolean }[];
  readonly shown: Readonly<Record<string, string>>;
}

const file = join(process.cwd(), '../openspec/changes/add-account-and-sync/examples/names.json');
const examples = JSON.parse(readFileSync(file, 'utf8')) as { cases: readonly Example[] };

const names = [
  'Tunai',
  'TUNAI ',
  'Tunai (2)',
  'Tunai (3)',
  'tunai (2)',
  '(2)',
  'x'.repeat(50),
  `${'x'.repeat(46)} (2)`,
  '👨‍👩‍👧'.repeat(10),
  `${'a '.repeat(24)}a`,
];

describe('the shown names', () => {
  it.each(examples.cases.map((example) => [example.name, example] as const))(
    'SINK-7: %s',
    (_, { items, shown }) => {
      const result = shownNamesOf(
        items.map(({ id, name, created_at, built_in }) => ({
          id,
          name,
          createdAt: created_at,
          isBuiltIn: built_in,
        })),
      );
      expect(Object.fromEntries(result)).toEqual(shown);
    },
  );

  it('SINK-7: 5,000 random sets have different names, the same in each order', () => {
    const random = randomFrom(7);
    for (let count = 0; count < 5_000; count += 1) {
      const items: NamedItem[] = Array.from({ length: 1 + random(9) }, (_, index) => ({
        id: `item-${index}`,
        name: names[random(names.length)] ?? '',
        createdAt: random(4),
        isBuiltIn: random(5) === 0,
      }));
      const shown = shownNamesOf(items);
      const other = [...items].sort(() => random(3) - 1);
      expect(shownNamesOf(other)).toEqual(shown);
      const values = [...shown.values()];
      values.forEach((name, index) => {
        expect(Array.from(name).length).toBeLessThanOrEqual(longestName);
        expect(values.slice(index + 1).some((next) => isSameName(name, next))).toBe(false);
      });
    }
  });
});
