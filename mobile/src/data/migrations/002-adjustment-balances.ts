const firstHistoryValue = (name: string) => `
  (SELECT json_extract(value_after, '$.${name}') FROM change_log
   WHERE entity = 'record' AND entity_id = records.id ORDER BY change_log.id LIMIT 1)`;

export const adjustmentBalances = `
ALTER TABLE records ADD COLUMN recorded_balance INTEGER;
ALTER TABLE records ADD COLUMN real_balance INTEGER;

UPDATE records SET
  recorded_balance = ${firstHistoryValue('recorded_balance')},
  real_balance = ${firstHistoryValue('real_balance')}
WHERE type = 'adjustment';
`;
