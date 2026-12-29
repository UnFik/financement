import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { formatCases, type FormatExamples } from './formatCases';

jest.mock('expo-crypto', () => jest.requireActual('./webCrypto'));

const folder = join(__dirname, '../../../../openspec/changes/add-account-and-sync/examples');
const examples = JSON.parse(readFileSync(join(folder, 'format-1.json'), 'utf8')) as FormatExamples;
const newerFormats: Record<string, string[]> = { 'format-2': ['header_bad'] };
const cases = formatCases({
  ...examples,
  receive: examples.receive.map((it) => ({ ...it, expect: newerFormats[it.name] ?? it.expect })),
});

describe('the examples of format 1', () => {
  it('has a test for each example', () => {
    const count = (group: string) => cases.filter((it) => it.group === group).length;
    expect(count('list refused')).toBe(examples.list_refuse.length);
    expect(count('receive')).toBe(examples.receive.length);
    expect(count('change')).toBe(Object.keys(examples.changes).length);
    expect(cases).toHaveLength(new Set(cases.map(({ group, name }) => `${group} ${name}`)).size);
  });

  it.each(cases.map((it) => [`${it.group}: ${it.name}`, it] as const))(
    'SINK-14, AMAN-9: %s',
    (_, { run }) => run(),
  );
});
