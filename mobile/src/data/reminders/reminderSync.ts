import { sha256 } from '@noble/hashes/sha2.js';
import { listBills } from '@/data/bills/bills';
import { todayOf, type DataContext } from '@/data/context';
import { toHex, toUtf8 } from '@/data/crypto/bytes';
import { reminderPlan, type ReminderMoment } from '@/domain/reminders/reminderPlan';
import { isAvailable, plannedIds, setPlan, type ReminderTexts } from './nativeModule';
import { areBillRemindersOn } from './reminderSettings';

const REMINDER_HOUR = 9;

let last: Promise<void> = Promise.resolve();

function momentOf(context: DataContext): ReminderMoment {
  const hour = new Intl.DateTimeFormat('en-GB', {
    timeZone: context.timeZone(),
    numberingSystem: 'latn',
    hourCycle: 'h23',
    hour: '2-digit',
  }).format(context.now());
  return { today: todayOf(context), isAfterNine: Number(hour) >= REMINDER_HOUR };
}

async function send(context: DataContext, texts: ReminderTexts): Promise<void> {
  const bills = (await areBillRemindersOn(context)) ? (await listBills(context)).bills : [];
  const plan = reminderPlan({
    bills,
    now: momentOf(context),
    planned: new Set(await plannedIds()),
    toId: (text) => toHex(sha256(toUtf8(text))),
  });
  await setPlan(plan, texts);
}

export function sendReminderPlan(context: DataContext, texts: ReminderTexts): Promise<void> {
  if (!isAvailable) return Promise.resolve();
  const next = last.then(() => send(context, texts));
  last = next.catch(() => undefined);
  return next;
}
