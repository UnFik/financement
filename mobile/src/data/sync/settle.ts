import { settleArchives } from '@/data/bills/archive';
import { readCategoryRow, updateCategory } from '@/data/categories/categoryRows';
import { ZERO_HASH } from '@/data/crypto/bytes';
import { lastCheckpoint } from '@/data/crypto/checkpoints';
import type { Sql } from '@/data/database/types';
import type { Session } from '@/data/server/sendRequest';
import { readWallets, updateWallet } from '@/data/wallets/walletRows';
import { inApplyOrder } from './applyItem';
import { inGroups, queueItem, type ItemRef } from './outbox';
import { addNote, prepareItem, prepareItems } from './prepare';
import { numberProblem, saveProblem } from './problems';
import { askRepairs, isStillListed, takeKept } from './receivePages';
import { refreshShownNames } from './shownNames';
import { readAccess, requireState, type CopyAccess, type SyncContext } from './syncState';
import { applyReceived } from './syncWarnings';

const DAY = 86_400_000;
const DAYS_WITH_BOX = 35;

export async function settle(context: SyncContext, session: Session): Promise<void> {
  const missing = await takeKept(context, ['waiting', 'missing'], true);
  await context.database.write(async (sql) => {
    const access = await readAccess(sql);
    const { is_joined: isJoined } = await requireState(sql);
    if (isJoined) {
      await retryInbox(sql, context);
      await closeLostEnds(sql, context, access);
      await followStageOneRules(sql, context);
      await refreshShownNames(sql, context.builtInNames);
    }
    await reviewNotes(sql, context, access, isJoined === 1);
    await findGaps(sql, context, access);
    await findUnseen(sql, context, access);
    await sql.run(
      `UPDATE sync_sent SET box = '' WHERE state = 'confirmed' AND box <> '' AND confirmed_at <= ?`,
      [context.now() - DAYS_WITH_BOX * DAY],
    );
  });
  await askRepairs(session, missing);
}

export async function retryInbox(sql: Sql, context: SyncContext): Promise<void> {
  const items = await sql.all<ItemRef>('SELECT type, item_id AS id FROM sync_inbox');
  for (const group of inGroups(items.sort(inApplyOrder))) {
    await prepareItems(sql, context, group);
    await applyReceived(sql, context, group);
  }
}

export async function followStageOneRules(sql: Sql, context: SyncContext): Promise<void> {
  for (const { id, balance } of await readWallets(sql, 'archived_at IS NOT NULL')) {
    if (balance.amount === 0) continue;
    await updateWallet(sql, context, id, { archived_at: null });
    await sql.run(
      `INSERT OR IGNORE INTO sync_notices (id, kind, subject_id, made_at)
       VALUES (?, 'wallet_activated', ?, ?)`,
      [context.newId(), id, context.now()],
    );
  }
  const types = await sql.all<{ id: string }>(
    `SELECT (SELECT id FROM categories first WHERE first.type = c.type ORDER BY position, id LIMIT 1)
       AS id FROM categories c GROUP BY type HAVING count(*) = count(archived_at)`,
  );
  for (const { id } of types) {
    await updateCategory(sql, context, await readCategoryRow(sql, id), { archived_at: null });
  }
  await settleArchives(sql, context);
}

const otherPhones = async (sql: Sql, { list, phone }: CopyAccess) => {
  const rows = await sql.all<{ id: string }>('SELECT DISTINCT phone_id AS id FROM sync_chain');
  const ids = [...list.flatMap(({ phones }) => phones), ...rows].map(({ id }) => id);
  return [...new Set(ids)].filter((id) => id !== phone.id);
};

async function closeLostEnds(sql: Sql, context: SyncContext, access: CopyAccess) {
  for (const phone of await otherPhones(sql, access)) {
    if (isStillListed(access, phone)) continue;
    const lost = await sql.all<{ number: number; type: ItemRef['type'] | null; id: string | null }>(
      `SELECT c.number, v.type, v.item_id AS id FROM sync_chain c
       LEFT JOIN sync_versions v ON v.change_id = c.change_id
       WHERE c.phone_id = ? AND c.is_on_server = 0 AND c.number <= ? ORDER BY c.number`,
      [phone, lastCheckpoint(access.list, phone).number],
    );
    const [first] = lost;
    const end = await validEnd(sql, access, phone);
    if (!first || (end !== null && end < first.number)) continue;
    const items = new Map(
      lost.flatMap(({ type, id }) =>
        type && id && type !== 'phone' ? [[`${type}/${id}`, { type, id }] as const] : [],
      ),
    );
    for (const item of items.values()) {
      await queueItem(sql, context, item, true);
      await prepareItem(sql, context, item);
    }
    const before = await sql.first<{ hash: string }>(
      'SELECT hash FROM sync_chain WHERE phone_id = ? AND number = ?',
      [phone, first.number - 1],
    );
    const number = before ? first.number - 1 : 0;
    await addNote(sql, context, { ends: [{ phone, number, hash: before?.hash ?? ZERO_HASH }] });
  }
}

async function validEnd(sql: Sql, access: CopyAccess, phone: string): Promise<number | null> {
  const ends = await sql.all<{ number: number; source: string }>(
    `SELECT e.number, e.source_id AS source FROM sync_ends e
     LEFT JOIN sync_chain c ON c.phone_id = e.phone_id AND c.number = e.number
     WHERE e.phone_id = ? AND (c.hash IS NULL OR c.hash = e.hash) ORDER BY e.number`,
    [phone],
  );
  return ends.find(({ source }) => isStillListed(access, source))?.number ?? null;
}

async function reviewNotes(sql: Sql, context: SyncContext, access: CopyAccess, isJoined: boolean) {
  const phones = JSON.stringify((access.list.at(-1)?.phones ?? []).map(({ id }) => id));
  const closed = `SELECT change_id FROM sync_closed
    WHERE kind = 'removal' OR phone_id IN (SELECT value FROM json_each(?))`;
  await sql.run(
    `DELETE FROM sync_problems WHERE kind = 'missing' AND kept IS NULL AND id IN (
       SELECT 'change:' || phone_id || '/' || number FROM sync_chain WHERE change_id IN (${closed})
     )`,
    [phones],
  );
  const opened = await sql.all<{ change: string; type: ItemRef['type'] | null; id: string | null }>(
    `SELECT DISTINCT c.change_id AS "change", v.type, v.item_id AS id FROM sync_closed c
     LEFT JOIN sync_versions v ON v.change_id = c.change_id
     WHERE c.kind = 'note' AND c.change_id NOT IN (${closed})`,
    [phones],
  );
  const closes: string[] = [];
  for (const { change, type, id } of opened) {
    if (type && id && isJoined) {
      await queueItem(sql, context, { type, id }, true);
      await prepareItem(sql, context, { type, id });
      closes.push(change);
      continue;
    }
    const link = await sql.first<{ phone: string; number: number }>(
      'SELECT phone_id AS phone, number FROM sync_chain WHERE change_id = ?',
      [change],
    );
    if (!link) continue;
    const { phone, number } = link;
    const problem = { id: numberProblem(phone, number), kind: 'missing', phone, number } as const;
    await saveProblem(sql, context, problem);
  }
  if (closes.length > 0) await addNote(sql, context, { closes });
}

async function findGaps(sql: Sql, context: SyncContext, access: CopyAccess) {
  const found: string[] = [];
  for (const phone of await otherPhones(sql, access)) {
    const known = await sql.all<{ number: number }>(
      `SELECT number FROM sync_chain WHERE phone_id = ?
       UNION SELECT number FROM sync_problems
         WHERE phone_id = ? AND number IS NOT NULL AND id LIKE 'change:%' ORDER BY number`,
      [phone, phone],
    );
    const point = lastCheckpoint(access.list, phone).number;
    const end = await validEnd(sql, access, phone);
    let next = 1;
    for (const { number } of [...known, { number: point + 1 }]) {
      const isClosed = end !== null && next > end && number <= point + 1;
      if (number > next && !isClosed) {
        const id = `gap:${phone}/${next}`;
        found.push(id);
        await saveProblem(sql, context, { id, kind: 'missing', phone, number: next });
      }
      next = Math.max(next, number + 1);
    }
    if (!found.some((id) => id.startsWith(`gap:${phone}/`))) {
      await sql.run('DELETE FROM sync_problems WHERE phone_id = ? AND id LIKE ?', [
        phone,
        'place:%',
      ]);
    }
  }
  await sql.run(
    `DELETE FROM sync_problems WHERE id LIKE 'gap:%'
     AND id NOT IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(found)],
  );
}

async function findUnseen(sql: Sql, context: SyncContext, access: CopyAccess) {
  const late = await sql.all<{ phone: string; number: number }>(
    `SELECT p.phone_id AS phone, p.seen_number AS number FROM sync_phones p
     WHERE p.seen_since <= ? AND p.phone_id <> ? AND p.seen_number > COALESCE((
       SELECT max(number) FROM sync_chain c WHERE c.phone_id = p.phone_id
     ), 0)`,
    [context.now() - DAY, access.phone.id],
  );
  const listed: string[] = [];
  for (const { phone, number } of late) {
    const end = await validEnd(sql, access, phone);
    if (end !== null && !isStillListed(access, phone)) continue;
    listed.push(`seen:${phone}`);
    await saveProblem(sql, context, { id: `seen:${phone}`, kind: 'missing', phone, number });
  }
  await sql.run(
    `DELETE FROM sync_problems WHERE id LIKE 'seen:%'
     AND id NOT IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(listed)],
  );
}
