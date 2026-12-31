# Design

## Context

Stage 4 adds bills, their payments, reminders and regular records to an app that already has records, budgets and an encrypted sync. The specs of this change tell what the user sees. This document tells how the data is stored, counted and sent.

These facts limit the choices. They come from the code of commit `48e70a6` and from the pages in "Sources". **Measured** means that a program proved it. **Read** means that only the code or the page was read. **Phone test** means that a phone or the emulator must prove it.

- The database is encrypted. Only the open app can read it. A receiver of Android that starts without the app has no key. **Read**
- `present_records` is the view that each sum uses. Ten files read it. **Read**
- `sync_outbox.type` and `change_log.entity` have a closed list in a `CHECK`. No other table of the sync has one. **Read**
- An app of stage 3 stops with `format_new` when it reads format 3, and it loses nothing. The examples of stage 3 have this case (`limit-in-format-3`). **Measured** in stage 3
- The server reads only the header. It refuses only format 0. **Measured** in stage 3
- An equal content on two phones gives no question, also when the two changes do not know each other. **Read** in `resolveVersions`
- The comparison of two records includes `created_at`. The comparison of two limits, moves and refunds does not. **Read** in `comparisonKey`
- `expo-notifications` 58.1.12 removes a reminder when its time passed while the phone was off. After a restart, `DateTrigger.nextTriggerDate()` gives no date, and the package deletes the request. It also has no receiver for a new time zone. **Read** in the source of the package
- The app has no folder `mobile/modules`. The lowest Android version is 7.0 (API 24). **Read**

**State on 30 December 2026:** the owner answered decisions 149 to 155. The Tech Lead Manager decided D-1 to D-19 here. No code of stage 4 exists.

### Words in this document

| Word | Meaning |
|---|---|
| bill | The plan: what repeats, when and how much |
| due date | One date of a bill that the user pays or skips |
| key | The name of a due date: a year and a month, `2026-12`. It is not the date |
| term | The rules of a bill from one key: kind, date, amount, category, reminder |
| own change | A change of one due date only, from "Periode ini saja" |
| payment | The link between one due date and one record |
| routine | The schedule of a regular income or transfer |
| part of the user | The limit that the user typed in stage 3, with its moves |
| part of the bills | The amount that bills add to a limit |

## Goals / Non-Goals

**Goals:**

- All phones show the same bills, limits and balances from the same changes, in each order of arrival.
- A payment and its record are saved together or not at all, and no payment goes away without a question.
- A reminder comes with a closed app, after a restart and in a new time zone, and shows no amount.
- No calculated number is sent, so that two phones cannot disagree about it.
- Formats 1 and 2, the server and migrations 001 to 006 do not change.

**Non-Goals:**

- An exact reminder at 09.00.
- A payment from the app to a bank.
- A debt, an interest or a principal. These are stage 5.
- A reminder for a regular record. The specs have none.
- iPhone. The app hides the reminders there.

## Decisions

### 1. Format 3 has only the five new types (D-15)

Format 3 has the same envelope as formats 1 and 2: header, hash, chain, box and signature. The two bytes `format` are 3. The prefixes stay `financement/v1/…`.

| Type | Number | Item |
|---|---|---|
| `bill` | 12 | One bill with its terms |
| `due` | 13 | The own change or the skip of one due date |
| `payment` | 14 | One link between a due date and a record |
| `routine` | 15 | The schedule of a regular record |
| `routine_period` | 16 | The skip of one period |

Types 1 to 6 stay in format 1 and types 7 to 11 in format 2. A type in the wrong format gives `content_bad`, as in stage 3. The app sends nothing in format 3 before the user makes the first bill or routine. Thus an old app continues until then.

The server sees the number 3. It thus knows that an account uses bills or routines, but not which of the five. The consent must not say more than that.

New calculated ids use the function of `data/budgets/ids.ts` with the names `financement/v3/<name>`.

Not used:

- A new field in `record`, `category` or `limit`. An old app removes a field that it does not know when it sends the item again.
- Two formats, one for bills and one for routines. The old app stops at the first of them, so there is no gain.

### 2. A due date is calculated and has a stable name (D-7, D-8)

The app stores a bill as a list of terms. It calculates all due dates from it. Nothing makes a due date in advance, so no date is lost after a long time without the app, and two phones have equal lists.

A `bill` has these values:

| Value | Meaning |
|---|---|
| `terms` | A list in the order of `from`. The first one starts the bill |
| `payments` | The number of payments, or `null`. Only for a monthly bill |
| `made_category` | The bill made its category, and the user did not activate it again |
| `stopped_from` | The first day without new due dates, or `null` |
| `created_at`, `updated_at` | Times |

Each term is complete. It has no reference to the term before:

| Value | Meaning |
|---|---|
| `from` | The key of the first due date of this term |
| `kind` | `once`, `monthly` or `yearly` |
| `first`, `day` | The month of the date of `from`, and the selected day from 1 to 31 |
| `name` | The name of the bill |
| `is_changing`, `amount` | "Tetap" or "Berubah", and the amount, the estimate or `null` |
| `category_id` | The category. `null` is "Kartu kredit, tanpa pos" |
| `adds_to_limit` | "Tambah batas" (`true`) or "Tetap" (`false`) |
| `reminder` | `null`, 0, 1, 3 or 7 days before |

The calculation of a date from a key:

- `once`: only the key `from` exists. The date is `day` in `first`.
- `monthly`: a key for each month from `from`. The month of the date is `first` plus the number of months after `from`.
- `yearly`: the key of the same month in each year from `from`. The year of the date is the year of `first` plus the number of years after `from`.
- A day that the month does not have becomes the last day of the month. The next month uses the selected day again (TAG-1). 29 February becomes 28 February in the same way (TAG-19).

`first` is almost always equal to `from`. It is different when the user moves a one-time bill to another month, or changes its kind. The key then stays, and only the date changes. This is why the key is not the date: a payment on HP A and a new date on HP B belong to the same due date.

The first date of a new monthly or yearly bill is the first one on or after today. A one-time bill has the date that the user typed.

A due date exists when one of these is true:

1. A term gives it, its date is before `stopped_from`, and its number is not above `payments`.
2. It has a payment that is not in the trash, or a skip.

Rule 2 keeps the history when a term or a stop removes the date.

**Example.** "Internet", day 25, from `2026-11`. The user changes 25 December to day 28 with "Periode ini saja". The key stays `2026-12`, its date is 28 December, and `2027-01` stays 25 January.

**The list.** "Akan jatuh tempo" has two kinds of dates that are not late: each open date whose budget period started, and the first open date of the bill (L-5). Thus 19 January is not in the list on 24 December while 19 December is open, and it is in the list after the payment or the skip of 19 December. A first open date far in the future is also in the list. The search for it has no last day, because the terms give the next key directly. The app calculates the period with the start days of stage 3. All other dates are calculated only up to the end of the current period, and for the reminders up to 400 days.

Not used:

- A row for each due date, made in advance. Two phones make different numbers of rows, and a change of the bill must change many items.
- The date as the name. A changed day then makes a second due date, and the bill is paid two times.
- An `rrule` text. It has many rules that the app does not need, and no rule for the last day of a short month that agrees with TAG-1.

### 3. A change of a bill: one due date, or this one and later (D-7)

**"Periode ini saja"** writes one `due` item. Its id is calculated from the bill and the key, so two phones make the same item. It has only the changed fields: `name`, `date`, `amount`, `category_id`, `adds_to_limit`, `reminder`, and also `is_skipped`. The page permits only a day of the same month for a monthly bill, and a date of the same year for a yearly bill. The item cannot hold the kind of the amount, the kind of the schedule or the number of payments, because these describe all later due dates. After a change of one of them, the panel offers only "Ini dan seterusnya". A date that is equal to the date of the term is not a moved date.

**"Ini dan seterusnya"** changes the bill in one transaction:

1. It adds a term from the key of the opened due date. It removes the terms from the same key or later.
2. It clears the own change of this key. Own changes of later keys stay.
3. When a later due date is already paid, it writes the old date and amount as its own change. The history thus does not change (TAG-6).

**A one-time bill** changes its term without a question. The page of the scope shows the new first date, because a day in the past makes the bill late at once.

A new kind is a new term with its own `first`. The change from "Sekali" to "Bulanan" keeps the name and the amount, as in the design. `payments` becomes `null` when the kind is not monthly. `payments` cannot be smaller than the number of due dates that are paid or partly paid.

**Stop** sets `stopped_from` to the first day of the next budget period. Dates before it stay until the user pays or skips them (TAG-16). A bill is not deleted (decision 154).

**A skip** sets `is_skipped` in the `due` item. The page does not offer it for an installment, and not for a due date with a payment.

**A skip that is taken back** (decision 157) sets `is_skipped` to `false` in the same item. The other own changes stay. The due date, its limit and its reminder come from the calculation, so no other write is necessary. The page does not offer it for a date that `stopped_from` removes.

### 4. The amount of a due date

| No. | The due date has | Amount |
|---|---|---|
| 1 | An own amount | This amount |
| 2 | "Tetap" | The amount of its term |
| 3 | "Berubah" and a partial payment first | `total` of this payment: the full amount that the user typed |
| 4 | "Berubah" and a full payment | The amount of the record of this payment. A changed record thus changes the due date |
| 5 | "Berubah" and no payment | The estimate |

The estimate comes from the first of these that exists:

1. The amount of the newest due date with a payment that is before this one and not before the start of its term.
2. The typed estimate of its term.
3. The amount of the newest due date with a payment before the start of its term.

A payment of a later due date never changes the estimate of an earlier one. If there is none, the amount is not known, and the limit gets nothing.

For row 1 with "Berubah", a later payment replaces the own amount, because the typed amount is the real one (TAG-18).

"Paid" means: the sum of the payments that count is equal to the amount or higher. "Left" is never below Rp 0. A lower amount after a payment does not change the payment.

### 5. A payment is a link, and the record is an ordinary record (D-9)

| Value of `payment` | Meaning |
|---|---|
| `bill_id`, `due_key` | The due date |
| `record_id` | The expense, or the transfer for a credit card bill |
| `total` | The full amount for a partial payment of a changing bill, or `null` |
| `known` | The payments of this due date that counted on this phone at that moment |
| `created_at` | A time |

The id comes from the id of the record. The item never changes. `known` is for decision 6.

The record has format 1 and all rules of stages 1 to 3: balance, history, trash and questions. "Paid" is not stored. It comes from the records. Thus "Batalkan tanda bayar" and a deletion in "Transaksi" are the same action, and the bill and the record cannot disagree.

- One transaction writes the record, the link and, if necessary, the own amount. A closed app leaves all or nothing.
- The send order is `bill`, `due`, `payment` and then `record`. A payment waits in the inbox until its bill and its record are there. A record without its link is thus not possible after a complete send. If the record comes first from a repair, it is an ordinary expense until the link comes.
- After 30 days in the trash, the app removes the link and then the record in one transaction.
- A changed record cannot be higher than the amount that is left plus its own old amount, for "Tetap". The page tells the reason, as for L-3. For "Berubah" with a full payment, the amount of the due date follows.
- A restore is refused when the due date is already paid in full by a different record (L-4). A restore for a skipped due date also takes the skip away.

Not used: a column `bill_id` in `records`. It is a new field in an old type, and an old app removes it.

### 6. Which payments count when two phones pay offline (D-10)

`is_counted` is a calculated column of the payments on each phone. It is not sent. The order is the one of the refunds of stage 3: the first place on the server, then `created_at`, then the id.

1. Take the payments of a due date whose records are not in the trash, in this order.
2. The first one counts.
3. A later one counts when `known` has each payment that counted before it. Its user saw them, and the page already checked the amount.
4. If not, it counts only when the sum is not more than the amount of the due date.

Rule 3 keeps an old partial payment when the user later makes the bill smaller. Rule 4 stops the second full payment from HP B.

A payment that does not count changes no balance, no total and no budget. It stays visible in "Transaksi" and in the history of the bill with a mark. The app asks which payments to keep. The others go to the trash. This question is calculated, as for the refunds, so an answer on one phone also ends it on the other phone.

The views in the database:

| View | Content | Who reads it |
|---|---|---|
| `present_records` | As in migration 006, but without a payment that does not count, and without the fee of its transfer | Each sum, the balances, the budgets, the default wallets |
| `listed_records` | The old text of `present_records` | The list and the detail of "Transaksi", the page of a wallet, the page of a category, and the number of records in the question before a join |

One function, `settleBills`, calculates `is_counted` and `due_date`. It runs after each write of a bill, a due date, a payment or a record of a payment, and one time after each group from the sync. It runs before `recountRefunds`. A refund of a payment that does not count does not count.

### 7. Different changes on two phones (D-11)

| HP A | HP B | Result | Question |
|---|---|---|---|
| Changes the bill | Changes the bill | The first version on the server, with a mark | Two versions of the bill |
| "Periode ini saja" | "Ini dan seterusnya" | The two apply. The own change wins for its due date | No |
| Pays | Pays | Decision 6 | Calculated, if the sum does not fit |
| Pays | Skips | The payment wins until the answer | Calculated |
| Pays | Stops | Paid, and the bill is stopped | No |
| Pays | Changes the amount | The payment stays. The new amount decides if something is left | No |
| Deletes the record | Changes or restores it | As in stage 2 for a record | Two versions of the record |
| Pays another due date | Pays | The two count | No |

A calculated question has no item of its own. It exists when the data has this state. The answer "paid" sets `is_skipped` to `false`. The answer "skipped" moves the records to the trash.

`comparisonKey` ignores `created_at` for the five new types, and `updated_at` for all types.

### 8. Regular records (D-12)

A `routine` has `type` (income or transfer; it does not change), `terms` with `from`, `first`, `day`, `name`, `amount`, `category_id`, `wallet_id` and `to_wallet_id`, and also `time_zone`, `stopped_on` and the times. A schedule is always monthly and uses the calculation of decision 2.

A period waits when its date is today or before, it is not after `stopped_on`, it has no record and no skip. Nothing is stored for a waiting period, so two phones show it one time.

**The confirmation** makes an ordinary record with a calculated id from the routine and the key. For equal content on two phones, `local_date` is the date of the schedule, the zone is `time_zone` of the routine, and `created_at` is 00.00 UTC of the date of the schedule.

| Two phones | Result |
|---|---|
| Confirm with the same amount | One record, no question |
| Confirm with two amounts | One record with two versions, as in stage 2 |
| Confirm and skip | The record stays until the answer. A calculated question, as in decision 7 |
| Confirm and stop | The record stays, and the schedule is stopped |

- A skip is a `routine_period` item with a calculated id. To take it back sets the skip to `false` in the same item (decision 157), and the period waits again.
- A restore of the record of a skipped period also takes the skip away, in the same transaction. There is no question on one phone.
- After a deletion of the record, the period waits again. A new confirmation brings back the same id. After the 30 days of the trash, the app sends the record as complete, as `prepareValues` already does for a removed item.
- A change of the schedule adds a term from the first key whose old date did not come yet. Waiting periods and confirmed records do not change.
- An archived wallet at the confirmation: the app refuses, and the text tells the user to activate the wallet: "Dompet ini diarsipkan. Aktifkan lagi dulu." A change of the schedule does not help, because a waiting period keeps its wallet. "Lewati periode ini" stays possible.
- The question of stage 1 for a date before the first balance of a wallet stays the same.

### 9. A limit has a part of the user and a part of the bills (D-13)

The items `limit` and `move` of stage 3 have only the part of the user. The part of the bills is calculated for each read and is never sent.

- The bills of a category in a period are the due dates whose date is in the period and that are not skipped. A paid one stays in the sum.
- With a limit of the user: limit = part of the user + the bills with `adds_to_limit`.
- Without one: limit = the sum of all its bills. With no bill, the category has no limit.
- "Terpakai" has only records. A payment uses the period of its due date, and all other records use their own date (TAG-12).
- "Masih ditagih" is the unpaid amount of the bills. It is not used money.

| Example | Part of the user | Bills | Limit |
|---|---|---|---|
| "Listrik", only its bill | none | 485.000 | 485.000 |
| "Rumah" with "Tambah batas" | 1.000.000 | 485.000 | 1.485.000 |
| "Rumah" with "Tetap" | 1.000.000 | 485.000 | 1.000.000 |
| "Rumah" in the next period, no limit typed | none | 485.000 | 485.000 |

When the app does not ask, `adds_to_limit` is `true`. An amount that the user types later is then an addition to the bills: 485.000 from "Listrik" and an addition of 40.000 make a limit of 525.000. The page thus shows "Batas tambahan", "Dari tagihan", "Tambahanmu" and "Batas jadi" (frame 55A). Only the answer "Tetap" gives `false`. When all bills of the category have `false`, the usual amount panel types the full limit.

**Moves.** A category can give the amount that is left minus its unpaid bills. A category without a limit of the user is not a source and not a target, because a move changes only the part of the user (L-18). Its page offers "Tambah batas" when it is over the limit.

**Copy and delete.** "Salin dari bulan lalu" copies the part of the user (L-8). "Hapus batas" removes it, and the limit is the sum of the bills again.

**Warnings.** The id of a warning uses the calculated `limitId`, so it needs no row in `limits`. A category gives no warning while its limit and its use come only from bills and the use is not higher than the limit (decision 152). One expense that pays no bill, or a limit of the user, gives the usual warnings at 80% and 100% again. "Perlu ditindak" uses the same rule.

**A new start day.** The bills are calculated again for the new periods. Each date is in one period. The start days of stage 3 never change a past period, so a past sum stays.

### 10. The budget of a one-time bill archives itself (D-14)

`auto_archived` is a calculated column of the categories on each phone. It is not sent. A category is archived for the user when `archived_at` or `auto_archived` is set.

The app sets it when all of these are true:

1. A one-time bill has this category and `made_category`.
2. The budget period of its due date ended, on the local date of the phone.
3. The due date is paid in full.
4. No other record that is not in the trash has this category.
5. No other bill that can still have a due date has this category.

It calculates this at the start of the app, on a new day, after each write and after each sync. Two phones get the same result without a change, so there is no question.

"Aktifkan … lagi" sets `made_category` to `false` in the bill. This is a normal change that goes to the other phones, and the category is an ordinary one from then on (TAG-20). If the user archived the category too, the same action clears `archived_at`.

The rule of stage 2 that one category of each type stays active must also look at `auto_archived`: the app does not set it for the last active category.

"Arsipkan" is refused while an active bill uses the category (L-14). A bill is not active when the user stopped it, or when each due date is paid or skipped and no new one can come: a one-time bill, or an installment after its last payment. The page then does not tell the user to stop a bill that is already finished. When the user takes the payment or the skip back, the bill continues and its category stays archived. If two phones make this state offline, the bill continues and its category stays archived. The budget page still shows it, as stage 3 does for an archived category with a limit.

Not used: a change of `archived_at` by the app. Two phones then send two changes with different times, and one of them can come after the user activated the category again.

### 11. A changed record or a refund of a payment (D-17)

- The category for the budget is the one of the record, also when it is not the one of the bill. The period is the one of the due date. The used amount and the page of the category use the same two values.
- A new category or wallet in the record does not change the bill.
- A record of a payment that becomes a split expense counts each part in its category, in the period of the due date.
- The type of the record of a payment cannot change. The user takes the payment back first.
- A refund has its own date, as in stage 3. It does not make the bill unpaid, because the bill was paid.

`due_date` is a calculated column of the payments. The sums join it: the date for the budget is `due_date` if the record has a payment, and `local_date` if not. "Transaksi", the balances and "Keluar" on Beranda always use `local_date`.

### 12. A credit card bill (D-19)

A bill without a category can be saved without a credit card wallet. Its payment asks for the card. One active card is already selected. Without a card, the page explains it and has the way to add a wallet. It makes no record.

The payment is one transfer. The amount of the transfer counts for the bill, and a fee does not. `category_id` is `null`, so the bill has no part in a limit.

### 13. Stage 5 connects a debt without a change of the bill (D-18)

Stage 5 can add its own item with the id of the bill and the id of the debt. `bill` gets no new field. Payments before this link stay counted with the full amount, until the user answers a question of stage 5. Stage 4 stores nothing for it.

### 14. Migration 007 (D-16)

`007-bills.ts` does not change migrations 001 to 006.

1. New tables: `bills`, `bill_dues`, `bill_payments`, `routines`, `routine_periods`. The terms are one JSON text in the row of the bill or routine, because the app always reads and compares them together.
2. A new column `categories.auto_archived`, with no date.
3. `present_records` is made again, and `listed_records` is new (decision 6).
4. `sync_outbox` and `change_log` are made again without the closed list of types. TypeScript has the list, and later stages then need no copy of these two tables. The step keeps the rows, `sqlite_sequence` and the three indexes of `change_log`.
5. Indexes: payments by bill and key, by `record_id` (one row for each record) and by `due_date`.

`records` is not made again, so its data and its indexes do not move. The migration runs in one transaction. A stop at each step gives the old database.

The reads must keep the speed of task 3.9 of stage 3. The new part of the view reads the payments that do not count one time, with the partial index `bill_payments_not_counted`, and compares each record with this short list. A lookup for each record is approximately two times slower with 5,000 records. `transfer_id` can be `NULL`, and the view keeps these rows.

### 15. The reminders have their own small module (D-1, D-2, D-3)

The app gets a local Expo module, `mobile/modules/reminders`, in Kotlin for Android. On another system, the TypeScript side says "not available".

| Choice | A reminder that passed with the phone off | A new time zone | Result |
|---|---|---|---|
| `expo-notifications` | Lost. The package removes it after the restart | No receiver | Not used. It also adds Firebase, which the app does not need |
| Own module with one alarm | The receiver shows it after the start, if it still has a use | The receiver sets the alarm again | Used |
| WorkManager | Shown later | Not at 09.00 of the new zone | Not used |
| Exact alarm | As the own module | As the own module | Not used. It needs a special permission (F-2), and "sekitar pukul 09.00" does not need it |

**The plan.** The app gives the module a plan: for each reminder an opaque id, the day of the reminder and the due date. The module keeps it in the private storage of the app, outside the encrypted database. It has no name, no amount and no category. The id is calculated from the bill, the key and the day of the reminder. Nobody can read a name from it.

**The alarm.** There is only one alarm at a time: `setAndAllowWhileIdle` for 09.00 local time of the next day that has a reminder. This alarm can come later (F-3, F-4), but not before. One alarm also avoids the limit of nine minutes (F-6).

**The receiver.** It runs for the alarm and for four messages of Android: start of the phone, update of the app, new time zone and new time. It does the same each time:

1. Find each reminder whose day is today or before, with a time of 09.00 that passed, whose due date is today or later, and that was not shown.
2. Show one notification for all of them, and remember their ids.
3. Remove the ones after their due date.
4. Set the next alarm.

Thus a new time zone cannot give the same reminder again. A phone that was off shows the reminder after the start, but not after the due date.

The page of Android about these messages permits them for an app that uses alarms, and says that an app should not register them without a need. The need here is a correct reminder (D-3, D-4).

### 16. The plan is always the newest state (D-4, D-5, D-6)

- The app calculates the plan again and sends it as a whole: at the start, when it comes to the front, after each write that can change a bill, and after each sync. A paid, skipped, changed or stopped due date is then not in the plan. If its notification is visible, the module removes it.
- The plan has the reminders of the next 400 days. A monthly bill thus continues for more than one year without the app. A yearly bill has at least its next date.
- A reminder whose time already passed enters the plan only if it was in the plan before with the same id. It stays there until its due date passes or the due date is closed, so its visible notification stays while the bill is open. The module remembers which reminders it showed and shows none two times. A new bill, a payment that the user took back and a new installation thus give no late reminder (L-12).
- A payment on HP A removes the reminder on HP B only after HP B has a sync. If HP B is offline, it shows the reminder. The spec permits this.
- After some months without use, Android can take the permission back and stop the app (F-9). After a forced stop, no reminder comes until the user opens the app (F-10). The app cannot change this. "Notifikasi" shows the true state when it opens.

### 17. The notification and its permission (D-1)

- The title is "Pengingat tagihan" and the text is "Ada tagihan yang akan jatuh tempo.", on the locked screen and also when the phone is open. The module does not know an amount or a name, so it cannot show one.
- A tap opens "Tagihan" with the link `financement://bills`. If the app has a lock later, it comes first.
- One channel, "Tagihan", with the default importance. The vibration follows the channel, and the app adds no permission for it.
- New permissions: `POST_NOTIFICATIONS` and `RECEIVE_BOOT_COMPLETED`. The app asks for the first one after the save of the first bill with a reminder (L-11). A refusal changes nothing else.
- The state on the page comes from Android (`areNotificationsEnabled` and the channel), not from an own memory.
- The switch "Tagihan" is a setting of this phone. It is not sent, because each phone gives its own reminders. When it is off, the plan is empty.

### 18. Join, consent and history

- A join adds the bills and routines of the two sides. Two bills with the same name are two bills, because the ids are different. The app does not join categories with equal names now, so no id inside a term changes. If a later change joins categories or wallets, it must also change the ids in `terms`, in `due` and in `routine`.
- The number of records in the question before a join uses `listed_records`.
- The consent names bills and regular records. It says that the server cannot read them. It does not say that the server cannot know that bills are in use (decision 1).
- `change_log` has a row for each change of a bill, a due date and a routine, in the same transaction, as for a limit.

## How the difficult scenarios work

| Scenario | Decision | Proof |
|---|---|---|
| The app stops during the payment | 5 | Task 3.4 |
| The same bill (two phones pay) | 6 | Tasks 2.4, 4.3 |
| Two parts that fit | 6 | Tasks 2.4, 4.3 |
| Pay and skip; Pay and stop | 7 | Task 4.4 |
| A different day | 2, 3 | Task 2.1 |
| Day 31; 29 February | 2 | Task 2.1 |
| The app was closed | 2 | Tasks 2.2, 9.1 |
| Stop "Listrik" | 3 | Tasks 2.2, 3.3 |
| Pay before the period starts; Pay late | 9, 11 | Task 3.6 |
| A budget with money for other things | 9 | Task 2.5 |
| From day 1 to day 25 | 9 | Task 2.5 |
| "Servis motor" is paid in time; Activate it again | 10 | Tasks 3.7, 4.4 |
| The same salary; Two different amounts | 8 | Task 4.5 |
| The phone was off; A different time zone | 15 | Tasks 5.2, 11.3 |
| Paid before the reminder | 16 | Tasks 5.3, 11.3 |
| Only one phone has the new app | 1 | Task 4.7 |

## Tests

- The calculation of dates, amounts, payments and limits is pure TypeScript. It gets the amounts of the scenarios.
- One random test uses three phones with payments, partial payments, skips, changes, stops and deletions. All phones must be equal in each order. Controls remove one rule at a time (for example rule 3 or 4 of decision 6), and the test must then fail.
- After each random step, the test calculates `is_counted`, `due_date` and `auto_archived` again and compares them with the stored ones.
- `examples/format-1.json` and `examples/format-2.json` must give the same bytes as before. A new `examples/format-3.json` runs in the app and in Go.
- The plan of the reminders is a class without Android. JUnit tests it with a fixed clock and zone.
- An emulator with API 33 or higher is necessary for the permission. The emulator with Android 8 stays for the old behaviour.

## Risks / Trade-offs

- [An own Android module is code that the project must keep] → It has one alarm, one receiver and one plan. The rules are in a class with tests.
- [Expo can fail to join the manifest of a local module into the app] → Task 5.1 proves it first, before the other tasks of the module.
- [Some manufacturers stop alarms (F-11)] → "Notifikasi" does not promise an exact time. "Tagihan" and Beranda show a late bill also without a reminder.
- [A sum reads `listed_records` by mistake] → A payment that does not count is in the test of each sum. A search finds each reader of the two views.
- [A calculated column is wrong after a write that forgets it] → `settleBills` is called in one place for the user and one for the sync, and the random test compares.
- [Two app versions with different rules calculate different amounts] → A later change of decisions 2, 4, 6 or 9 needs a new format number, although the bytes stay the same.
- [The plan is outside the encrypted database] → It has days and opaque ids only. A person with full access to the phone can see how many reminders exist and on which days.
- [A page calculates bills for each read] → Some tens of bills with some tens of keys. Phone test: the time of "Anggaran" and "Tagihan" with 50 bills and three years of history.
- [Two terms from two phones at the same time] → The whole bill has two versions, and the user selects one. The other change is lost after the answer, as for each item in stage 2.

## Permissions that this design needs

| File | Reason |
|---|---|
| `mobile/modules/reminders` | New folder for the module |
| `mobile/app.json` | The two permissions. Only the Tech Lead Manager changes this file |
| `mobile/src/data/migrations` | Migration 007 |
| `mobile/src/data/bills`, `mobile/src/data/routines`, `mobile/src/domain/bills`, `mobile/src/domain/reminders` | New folders |
| `docs/architecture.md` | New folders, tables, views and the module |
| `server/internal/lockedtest`, `server/internal/contenttest` | The new examples. The code of the server does not change |

No new package is necessary.

## Points for the specs

The Tech Lead Manager put points 1 to 5 into the specs on 30 December 2026.

1. "Periode ini saja" on one phone and "Ini dan seterusnya" on another phone had no scenario. The two apply (`bill-sync`).
2. The sum of a past period also changes when the user changes its own due date (`bill-budgets`).
3. A category without a limit of the user is not a source and not a target of a move (`bill-budgets`, L-18).
4. "Lewati periode ini" is not there for a due date with a payment (`bills`).
5. The user can take a skip back from the history (`bills`, `recurring-records`, decision 157).

After the review of tasks 3.6 to 3.9 and 6.1 to 6.4, the Tech Lead Manager added points 6 to 9.

6. A change of the kind or of the number of payments cannot be for one period (`bills`).
7. A moved date can go back to its normal day (`bills`).
8. A finished bill had no entrance, thus the user could not take its skip or its last payment back. The group "Selesai" uses the row of "Dihentikan" (`bills`).
9. A finished bill does not keep its category in use (`bill-budgets`).

After the review of sections 4 to 7, the Tech Lead Manager added points 10 to 14.

10. The design (frame 55A) adds an amount to the bills, but decision 9 replaced the limit. The design is correct, because the page offers "Tambah batas" when only bills are over the limit (`bill-budgets`).
11. A finished installment has no "Ubah tagihan". The user takes its last payment back first (`bills`).
12. The schedule in "Ubah tagihan" shows the date that waits, also when the user moved it (`bills`).
13. A restore of a regular record takes the skip of its period away, as for a payment (`recurring-records`).
14. The names of "Sudah dibayar" and "Batalkan tanda bayar" for a screen reader contain the bill and its date (`bills`, AKSES-4).

After the review of sections 5 to 8, the Tech Lead Manager added points 15 to 17.

15. "Hapus batas" on an addition said that the limit was gone, but the part of the bills stays. The page now says "Hapus tambahan" (`bill-budgets`).
16. A phone that did not ask for the permission is different from a phone where the user refused. The app remembers only that it asked. The state itself still comes from Android (`bill-reminders`).
17. The rows of "Tagihan" are the same with and without the permission (`bill-reminders`).

The phone test and the server tests of 31 December 2026 added these points:

18. After a restore of the server, the version in use can change. It depends on the phone that connects first. In the test of 9.3, "Internet" is Rp 375.000 when HP A connects first and Rp 400.000 when HP B connects first. The payment that counts can also be a different one. This is the same rule as in `add-budgets` (part "After a repair or a restore of the server"). The two phones stay equal, each question stays open, and no data is lost.
19. A tap on a reminder opened Beranda when Android had stopped the app in the background (QA-29). Android then makes the activity again with its old intent and gives the link to `onNewIntent`. React Native 0.88.2 ignores the link at this time, because its context is not ready (`ReactHostImpl.onNewIntent`), and the first link comes from the old intent. The app must keep the new intent as the intent of the activity. It must use one link one time only.

## Open Questions

There is no open question that stops the work.

## Answers to the questions of the proposal

| No. | Answer | Decision |
|---|---|---|
| D-1 | An own small Android module with one alarm and a plan | 15, 16, 17 |
| D-2 | No permission for exact alarms | 15 |
| D-3 | The receiver of the module, after a start or an update. After a new installation, the app sends the plan | 15, 16 |
| D-4 | A receiver for the new time zone. An id is shown one time | 15 |
| D-5 | 400 days in the plan, one alarm at a time | 16 |
| D-6 | The app sends the full plan after each change. Nothing comes after the due date | 15, 16 |
| D-7 | By the bill and a key of year and month | 2, 3 |
| D-8 | Calculated | 2 |
| D-9 | A link item and an ordinary record in one transaction | 5 |
| D-10 | A fixed order, and what the phone knew | 6 |
| D-11 | The question of stage 2 for the record, and calculated questions for the rest | 7 |
| D-12 | Calculated periods, and a calculated id for the record | 8 |
| D-13 | Only the part of the user is an item. The part of the bills is calculated | 9 |
| D-14 | Each phone calculates it. "Activated again" is in the bill | 10 |
| D-15 | Format 3 with five types | 1 |
| D-16 | Migration 007. `records` is not made again | 14 |
| D-17 | The category of the record and the period of the due date | 11 |
| D-18 | A separate item in stage 5 | 13 |
| D-19 | The bill is saved, and the payment asks for a card | 12 |

## Sources

- The table "Facts about Android" in `proposal.md` (F-1 to F-11)
- [Exceptions for broadcasts](https://developer.android.com/develop/background-work/background-tasks/broadcasts/broadcast-exceptions): "Clock apps might need to receive these broadcasts to update alarms when the time, timezone, or alarms change."
- [AlarmManager](https://developer.android.com/reference/android/app/AlarmManager)
- [Intent](https://developer.android.com/reference/android/content/Intent): "A new version of your application has been installed over an existing one."
- [Expo Modules](https://docs.expo.dev/modules/get-started/)
- The source of `expo-notifications` 58.1.12, read on 30 December 2026: `ExpoSchedulingDelegate`, `DateTrigger`
