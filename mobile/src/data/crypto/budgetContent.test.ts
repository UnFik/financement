import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hasFields } from './budgetContent';
import type { Content } from './content';

type Examples = {
  changes: Record<string, { content: string }>;
  sends: Record<string, { changes: string[] }>;
};

const path = '../../../../openspec/changes/add-budgets/examples/format-2.json';
const { changes, sends } = JSON.parse(readFileSync(join(__dirname, path), 'utf8')) as Examples;
const contents = sends
  .all!.changes.map((name) => JSON.parse(changes[name]!.content) as Content)
  .filter(({ type }) => type !== 'record');

describe('the values of format 2', () => {
  it.each(contents)('D-1: accepts the values of the fixed example of a $type', (content) => {
    expect(hasFields(content)).toBe(true);
  });

  it.each(contents)('D-1: refuses a $type with a wrong or missing field', (content) => {
    const values = content.values as Record<string, unknown>;
    const [name] = Object.keys(values);
    const { [name!]: removed, ...missing } = values;

    expect(hasFields({ ...content, values: missing })).toBe(false);
    expect(hasFields({ ...content, values: { ...values, other: 1 } })).toBe(false);
    expect(hasFields({ ...content, values: { ...values, [name!]: {} } })).toBe(false);
  });

  it.each(contents)('D-1: permits a removal only for a refund, not for a $type', (content) => {
    expect(hasFields({ ...content, values: null })).toBe(content.type === 'refund');
  });
});
