# Architecture of the app

This document gives the rules that each developer must obey in `mobile`. The specs in `openspec` give the behaviour. This document gives the structure.

## Folders and layers

All source code of the app is in `mobile/src`. The one exception is the local module in `mobile/modules/reminders`.

| Folder | Contents | Can import from |
|---|---|---|
| `app` | The routes of Expo Router. A route file imports one screen and shows it. It has no logic | `features`, `components`, `hooks`, `theme`, `i18n` |
| `features/<name>` | The screens, the parts and the hooks of one feature | `components`, `hooks`, `data`, `domain`, `theme`, `i18n` |
| `components` | The shared parts of the user interface, made from the design system | `hooks`, `domain`, `theme`, `i18n` |
| `hooks` | The shared hooks. This is the only folder that can use `useEffect` | `data`, `domain`, `theme`, `i18n` |
| `data` | The database, the migrations and the repositories. This is the only folder with SQL | `domain` |
| `data/server` | The requests to the sync server and their answers | `domain` |
| `data/crypto` | The lock of the data, the key boxes and the phone list | `domain` |
| `data/sync` | The tables of the sync, the send queue and the write of received changes | `domain` |
| `data/budgets` | The repositories for limits, moves, the start day and warnings, and the read of one period | `domain` |
| `data/records` | The records and the refunds, with their lists and totals | `domain` |
| `data/bills` | The bills, their due dates and payments, the counted payments and the automatic archive | `domain` |
| `data/routines` | The schedules of regular records, their skips and confirmations | `domain` |
| `domain` | Pure TypeScript: money, dates, periods, balances and checks. No React and no database | nothing |
| `domain/sync` | The versions, the open questions, the size levels and the recovery code. No database and no React | nothing |
| `domain/budgets` | The use of a limit, moves, warnings, the limits of a period and the plan of the start day | nothing |
| `domain/refunds` | The rules of a refund and which refunds count | nothing |
| `domain/bills` | The dates, amounts and counted payments of bills, the part of the bills in a limit and the periods of a schedule | nothing |
| `domain/reminders` | The plan of the reminders | nothing |
| `i18n` | The screen texts and the translate function | nothing |
| `theme` | The design tokens and the text styles | nothing |
| `test` | Tools for tests only | all folders |

- A feature does not import from a different feature. If two features need the same part, move the part to `components`, `hooks` or `domain`.
- ESLint checks these rules. Do not disable a rule to make a check pass.

## State

- Screens read data with TanStack Query. The query function calls a repository.
- After each write, the app marks all queries as old. SQLite is on the phone, so a new read is fast. This rule prevents an old balance on a screen (CAT-5).
- A form keeps its state in `useReducer` or `useState`. A change of the record type keeps the amount, the name and the date (CAT-12).
- Do not use `useEffect` in a component. Calculate a value during the render, or do the work in the event handler.

## Money

- An amount is a safe integer in the smallest unit of the currency, together with a currency code (UANG-1, UANG-2). IDR has 2 decimals (UANG-3), thus Rp 25.500 is `2550000`.
- Do not use a number with a decimal point for money. Do not use `parseFloat` for money.
- The largest amount that a user can enter is Rp 999.999.999.999.
- Round only at the end of a calculation, away from zero at the middle (UANG-5). The functions in `domain/money` do this.
- `formatMoney` in `domain/money` is the only function that makes money text. It shows `Rp 25.500`, with a no-break space, as in the design. It shows sen only when there are sen (UANG-4).

## Dates

- A record has a local date (`YYYY-MM-DD`), an IANA time zone and the UTC time of its creation. Use the local date for days, months and lists (TGL-1).
- Do not make a `Date` object from a local date to calculate days. Use the functions in `domain/localDate`.
- "Month" means a period with a start day. The user can change the start day (TGL-5). The start day is 1 until then.
- The table `start_day` keeps the history of the start day, not only the present value. A change does not move the past periods. Use `periodAt`, `periodBefore` and `periodAfter` in `domain/period` with this history. Do not calculate a period from the calendar month.

## Budgets

- A limit is one row for a category in a period. The user can change only the present period and the next one. A limit does not move in the table when the start day changes. `domain/budgets/periodLimits` calculates its period. When a new start day splits one period into two, the second one shows the typed limits of the first one until the user changes one.
- A move is its own row in `limit_moves`. The app calculates the limit after the moves when it reads (`domain/budgets/moveState`).
- The ids of a limit, a move, a warning and the start day are calculated from their contents (`data/budgets/ids.ts`), so two phones make the same item.
- The used amount of a category is the sum of its expenses in the period, less the counted refunds with a date in the period. A payment of a bill uses the period of its due date, and all other records use their own date. Only IDR counts. It is not a column.
- A limit has a part of the user and a part of the bills. The rows of `limits` and `limit_moves` have only the part of the user. The part of the bills is calculated for each read (`domain/bills/billLimits`). A limit without a part of the user has no typed value (`rule.typed` is `null`).
- A move can use only a category with a part of the user. It cannot give the money of the unpaid bills.
- A category whose limit and use come only from bills gives a warning only when the use is higher than the limit. "Perlu ditindak" uses the same rule.
- A write of a record or of a limit stores its warnings in the same transaction (`withBudgetWarnings`). Each threshold of a limit has one row at most. A warning has no history.

## Bills and regular records

- A due date is not a row. The app calculates all due dates from the terms of the bill. The name of a due date is its key, a year and a month, and not its date.
- The tables are `bills`, `bill_dues`, `bill_payments`, `routines` and `routine_periods`. `bill_dues` has only the changes and the skips of one due date. `routine_periods` has only the skips. The terms are one JSON text in the row of the bill or the schedule.
- A payment is a link between a due date and an ordinary record. One transaction writes the two. "Paid" is not a column. It comes from the records.
- A bill or a schedule is not deleted. A stop sets `stopped_from` or `stopped_on`, and `listBills` and `listRoutines` also give the stopped ones.
- `settleBills` calculates the columns `is_counted` and `due_date` of the payments. Each write of a bill, a due date, a payment or a record of a payment must call it, and the sync calls it after each group.
- `settleArchives` calculates the column `categories.auto_archived`. It runs after each write of a record, a wallet or a bill, after each sync and on a new day. For the user, a category is archived when `archived_at` or `auto_archived` is set (`isArchivedRow`). Do not test only `archived_at`.
- A period of a schedule that waits is not stored. The record of a confirmation has an id that is calculated from the schedule and the key, so two phones make one record.
- The changes of bills and schedules have rows in `change_log`. The sync sends them in format 3, and `data/sync/applyItem.ts` writes the bills before the records that need them. A payment waits in the inbox until its bill and its record are there.
- `listBillQuestions` gives the questions of the bills and regular records: two versions, two payments of one due date, a payment with a skip, and a confirmation with a skip. Only the versions have an item. The app calculates the others from the data.
- The reminders use the local module `mobile/modules/reminders` (Android). `domain/reminders` calculates the full plan for it. `data/reminders` sends the plan at the start, when the app comes to the front, after each write and after each sync. The plan has ids and days only, with no name and no amount. On a different system the module is not available.

## Database

- The app has one connection to one SQLite file. `data/database` opens it and runs the migrations. `PRAGMA user_version` has the number of the last migration.
- A migration that is in a tag does not change again. Add a new migration.
- A migration runs with the foreign keys off, because SQLite deletes the rows of the parts and the fees when a migration makes the table of the records again. `runMigrations` does this and checks all references before the end of the transaction.
- A repository is a set of functions. Each function gets the `DataContext`: the database, the clock, the id maker and the time zone. Tests give their own values.
- Each write runs in one transaction, together with its row in `change_log`. The row has the time, the value before and the value after (PRD 4.4). Each row has an `entry_id` that is different on all phones.
- The rows of `change_log` are not the send queue, because they have no state of a send and the app removes them after 30 days. The queue is the table `sync_outbox`, with one row for each item that waits. `saveHistory` adds this row in the same transaction. `removeExpiredRecords` does not use `saveHistory`, thus it adds its row itself.
- A change from the server does not go through `saveHistory`, thus it does not go back into the queue. The app writes each received page in one transaction and then marks all queries as old.
- Use the id for the order of rows with equal dates. Do not use `rowid`, because it is different on each phone.
- Ids are UUIDs. A built-in category has the same id on each phone, so that the sync of stage 2 does not make it two times. The form makes the id of a new record when it opens. A second save with the same id does not make a second record (CAT-8).
- The balance is not a column. The app calculates it: the opening balance plus all records and counted refunds that are not deleted (PRD 4.4).
- Do not read the table `records` for a sum or a list. Each sum reads the view `present_records`. The list and the detail of "Transaksi", the page of a wallet, the page of a category and the number of records before a join read the view `listed_records`. `listed_records` has the records that are not deleted, and the deleted ones that still have a kept refund. `present_records` also removes a payment that does not count, and the fee of its transfer. Only the trash and the refunds read deleted rows. A migration that builds `records` again must delete the two views first and make them again.
- The tables of the budgets are `limits`, `limit_moves`, `start_day` and `budget_warnings`. The table of the refunds is `refunds`. Its column `is_counted` comes from `recountRefunds`: each change of a refund, of its expense or of the order of the server must call it.
- Delete sets `deleted_at`. The app removes the row and its history permanently 30 days later (CAT-6). An expense with a kept refund stays.
- A repository throws a `DomainError` with a code. The screen changes the code into text. An error contains no amounts and no names (PRIV-1).

## Sync

- `syncNow` in `data/sync` does one complete sync. Only one sync, or one change of the phone list, runs at a time for a database (`turns.ts`). A second call joins the sync that runs.
- `startSyncSchedule` starts the sync at the correct times: at the start, in the front, 2 s after a write, when the internet comes back and each 60 s. It gets the state of the phone from `phoneSignals`. The hook that starts it calls `noteWrite` after each write and marks all queries as old in `onSynced`.
- `getSyncStatus` gives the state for the screens. "No internet" comes only from `expo-network`. A server that does not answer is a different trouble.
- `data/sync` throws a `SyncError` with a code and never with data. The screen changes the code into text.
- The names that a screen shows are in the column `shown_name`. Each write calculates them again in its transaction. The column is local and is not sent.
- The tests of the sync are in `data/sync` and use the tools in `test/sync`: the real Go server on 127.0.0.1 with a temporary folder, and two or three databases. Use a changed answer only for an error that the server cannot make.

## Encryption

- The production app uses SQLCipher (AMAN-1). The key is a random value in `expo-secure-store`.
- Expo Go and the web test tool have no SQLCipher and give no error. For this reason the app reads `PRAGMA cipher_version` before it sets the key.
- A production build without SQLCipher does not open the database and shows an error.
- A development build without SQLCipher opens the database and shows a notice that only sample data is permitted.

## Screen texts

- All texts are in `src/i18n/id`, with one file for each feature. Each developer changes only the file of their own feature.
- Use `t('feature.key')`. TypeScript rejects a key that is not there.
- Do not make a sentence from parts, because a different language can have a different order. Use one text with variables.

## User interface

- Take each colour, size and text style from `theme`. Do not write a colour or a font size in a feature.
- A touch target is 48 or more in height and width.
- Each button has a role and a name for the screen reader. An amount has a sign or a word. Colour alone gives no information (AKSES-1, AKSES-5).
- Do not give a fixed height to a box that contains text. The text must stay complete at 200% (AKSES-3).
- Use `FlatList` or `SectionList` for a list of records.
- For a text that changes on the page, use `useAnnouncement` in `hooks`. Android reads a live region and iPhone does not, thus the hook makes an announcement on iPhone only.
- A panel with `Modal` uses `usePanelTurn` in `hooks`. On iPhone a new panel cannot open while the panel before it closes, thus the new panel waits for `onDismiss`, or for one second when the event does not come. In Jest, `src/test/modal.ts` sends this event.
- `app/_layout.tsx` selects the first page. The routes in `app/(main)` open only when the introduction is complete, and the routes in `app/onboarding` open only before that. Do not go from one group to the other in a screen: write the data, and the layout changes the page. The name `(main)` is not in the address.
- Open a page with `router.navigate`, not with `router.push`. Then two fast taps open the page one time (UMUM-7). The lint rejects `router.push`.
- Each layout has the error page for its routes. Do not show the text of an error.
- The React Compiler is on. Do not add `useMemo`, `useCallback` or `memo`, unless a measurement shows that they are necessary.

## Tests

| Part | Method |
|---|---|
| `domain` | Unit tests with the examples of the PRD |
| `data` | Tests with a real SQLite database in memory. The SQL is the same as in the app |
| `features` | Render the screen with the database in memory, press the buttons and read the result |
| Phone | A person does the tasks with the mark "phone test". Report them as not tested until then |

- Put a test next to its file, with the name `<file>.test.ts` or `<file>.test.tsx`.
- Write the PRD code in the test name, for example `CAT-8: saves one record after two fast taps`.
- The web version is a test tool only. It lets the team look at a screen in a browser. The product has no web version.
