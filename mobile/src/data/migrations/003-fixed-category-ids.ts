const fixedIds = [
  ['5c65a6bf-8240-5934-879c-7ddb7f102258', 'expense', 'food'],
  ['20f42631-218e-5360-8cbf-a15ba5b28da9', 'expense', 'shopping'],
  ['c6fe92c8-1f05-5bb0-837c-3cf0a6eb099a', 'expense', 'transport'],
  ['f9396c57-eb17-5a51-a0b3-0743fd7d9137', 'expense', 'entertainment'],
  ['b3f5ec3b-3294-5401-8cec-367e7b4355ee', 'expense', 'house'],
  ['30f847e9-1039-579d-8273-6a032df5d603', 'expense', 'health'],
  ['ad53c20d-7daf-5841-9f67-7a56328ed791', 'expense', 'education'],
  ['1a2fed0e-d445-53ca-b70c-7a259309e6b9', 'expense', 'fee'],
  ['5d2357f0-fbab-5933-b555-59e2a1b0ac84', 'expense', 'other'],
  ['cb214a64-12aa-5310-be23-b1b6c88f47d3', 'income', 'salary'],
  ['39223ac5-4210-5737-a610-3bb98d6be6c8', 'income', 'bonus'],
  ['409b668b-3ed9-5d17-974a-84a265c05353', 'income', 'gift'],
  ['3dde7bd6-39c9-5912-9aed-bbdccc9c69b1', 'income', 'other'],
] as const;

const fixedValues = fixedIds
  .map(([id, type, key]) => `('${id}', '${type}', '${key}')`)
  .join(',\n  ');

const newIdOf = (column: string) =>
  `(SELECT new_id FROM new_category_ids WHERE old_id = ${column})`;

const replaceId = (table: string, column: string) => `
UPDATE ${table} SET ${column} = ${newIdOf(column)}
WHERE ${column} IN (SELECT old_id FROM new_category_ids);`;

const replaceInHistory = fixedIds
  .map(([id]) => {
    const oldId = `(SELECT old_id FROM new_category_ids WHERE new_id = '${id}')`;
    return `
UPDATE change_log SET
  value_before = replace(value_before, ${oldId}, '${id}'),
  value_after = replace(value_after, ${oldId}, '${id}')
WHERE EXISTS (SELECT 1 FROM new_category_ids WHERE new_id = '${id}');`;
  })
  .join('');

const randomUuid = `lower(
  hex(randomblob(4)) || '-' || hex(randomblob(2)) ||
  '-4' || substr(hex(randomblob(2)), 2) ||
  '-' || substr('89ab', 1 + (random() & 3), 1) || substr(hex(randomblob(2)), 2) ||
  '-' || hex(randomblob(6))
)`;

export const fixedCategoryIds = `
CREATE TEMP TABLE new_category_ids (
  old_id TEXT PRIMARY KEY NOT NULL,
  new_id TEXT NOT NULL UNIQUE
) STRICT;

WITH fixed (id, type, built_in_key) AS (VALUES
  ${fixedValues}
)
INSERT INTO new_category_ids (old_id, new_id)
SELECT categories.id, fixed.id FROM categories
JOIN fixed ON fixed.type = categories.type AND fixed.built_in_key = categories.built_in_key
WHERE categories.id <> fixed.id;
${replaceId('records', 'category_id')}
${replaceId('record_parts', 'category_id')}
${replaceId('change_log', 'entity_id')}
${replaceInHistory}
${replaceId('categories', 'id')}

DROP TABLE new_category_ids;

ALTER TABLE change_log ADD COLUMN entry_id TEXT;
UPDATE change_log SET entry_id = ${randomUuid};
CREATE UNIQUE INDEX change_log_by_entry ON change_log (entry_id);
`;
