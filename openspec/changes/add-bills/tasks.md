# Tasks

## Order

1. **Gate 1 (complete on 30 December 2026):** the owner answered decisions 149 to 155, and `design.md` answers D-1 to D-19.
2. Sections 1 and 2 and task 5.1 can start immediately. They do not depend on each other.
3. Section 3 starts after section 2. It also needs the end of section 4 of `add-budgets`.
4. Section 4 starts after section 3. Section 6 starts after 3.6 and after the screens of 1.1 to 1.4.
5. Section 7 starts after section 6. Section 8 starts after 4.4 and 1.5.
6. Section 9 starts after 4.1. Sections 10 and 11 come last.

The changes `add-money-records`, `add-account-and-sync` and `add-budgets` go into the archive before this change.

## Folders

| Owner | Folders |
|---|---|
| Mobile Developer | `mobile/src/data`, `mobile/src/domain/sync`, `mobile/modules/reminders`, `docs/architecture.md` |
| Mobile Developer 2 | `mobile/src/features`, `mobile/src/domain/bills`, `mobile/src/domain/reminders` |
| Backend Developer | `server` |
| UI/UX Designer 2 | the screens and texts, outside this repository. `LAYAR-TAHAP-4.md` connects each scenario with its screen |
| Tech Lead Manager | each `_layout.tsx`, `mobile/app.json`, `mobile/src/i18n/id/index.ts`, `mobile/src/test` |
| Quality Assurance | the reports of the phone tests |

A change outside your folders needs a message to the owner of the folder.

## Marks

- **phone test**: the task needs a phone or the emulator. The text tells which one.

Use sample data only. The amounts of a scenario go into the test without a change.

## 1. Screens (UI/UX Designer 2)

- [x] 1.1 Draw the amount of a changing bill at the payment, a partial payment, the confirmation of "Batalkan tanda bayar", the selection of the card and the state without a card. Test: each scenario of `bill-payments` has a screen and a text (TAG-3, TAG-8, TAG-15, TAG-18)
- [x] 1.2 Draw the skip in the history, a due date without "Lewati periode ini", the state "Tagihan dihentikan" and the first date after a change. Test: each scenario of `bills` has a text (TAG-4, TAG-6, TAG-16)
- [x] 1.3 Draw the regular records: the category, the two wallets, the waiting periods, a different amount, the skip, the stop and an archived wallet. Test: each scenario of `recurring-records` has a screen (R-1, R-1.1, R-1.2)
- [x] 1.4 Draw the limit from bills on "Anggaran" and on the page of a category, "Masih ditagih", and a category with only bills over its limit. Test: the page offers "Tambah batas" and no move (TAG-11, TAG-12, ANG-10)
- [x] 1.5 Draw the questions for two versions of a bill and of a schedule, for a payment and a skip, and for two payments, and the text of the consent. Test: each scenario of `bill-sync` with a question has a text (SINK-5, SINK-6, PRIV-7)
- [x] 1.6 Draw "Notifikasi" with the permission given, refused and turned off, and with the switch off. Test: no text promises an exact time (TAG-9, TAG-17, UMUM-3)
- [x] 1.7 Draw the entrance and the result of a skip that the user takes back, for a bill in its history and for a period of a regular record. Test: each scenario of "A user can take a skip back" and "A user can take the skip of a period back" has a screen and a text (TAG-4, R-1, decision 157)
- [x] 1.8 Draw the group "Dihentikan" on "Tagihan" and on "Transaksi rutin", also with 200% text. Test: each scenario of "A stopped bill stays on the page" and "A stopped schedule stays on the page" has a screen (TAG-16, R-1)
- [ ] 1.9 Draw the group "Selesai" on "Tagihan", the page of a finished one-time bill, and the panel with only "Ini dan seterusnya", also with 200% text. Test: each scenario of "A finished bill stays on the page" has a screen (TAG-4, TAG-7)

## 2. Calculation without storage (Mobile Developer 2)

- [x] 2.1 Calculate the date from a term and a key for the three schedules, with own changes and a changed first month. Test: each scenario of `bill-schedule` for days 29 to 31 and 29 February, "A different day", and a control that uses the date as the name fails (TAG-1, TAG-19, TGL-2, TGL-6, D-7)
- [x] 2.2 Calculate the list of due dates with payments, skips, a stop and a number of payments. Test: each scenario of "The next date comes after a payment or a skip", "A user can take a skip back", "A user can stop a bill" and `installments`, and one year without the app loses no date (TAG-4, TAG-7, TAG-16)
- [x] 2.3 Calculate the amount, the estimate, "paid" and "left", and the terms after each scope of a change. Test: each scenario of "The amount is fixed or changes" and "A change of a repeated bill asks for its scope", and a paid later due date keeps its date and amount (TAG-6, TAG-8, TAG-18)
- [x] 2.4 Decide which payments count. Test: "The same bill", "Two parts that fit", a smaller bill after two parts, and a control without rule 3 or without rule 4 fails (D-10)
- [x] 2.5 Add the part of the bills to the limits, the sources of a move, the totals and the warnings of stage 3. Test: each scenario of `bill-budgets` with an amount, of the changed `budgets` and `budget-warnings`, and "From day 1 to day 25" (TAG-11, TAG-12, ANG-10, L-18)
- [x] 2.6 Calculate the waiting periods of a regular record. Test: "Two periods", "Day 31", "A higher salary" and "The salary came late" (R-1.2, D-12)
- [x] 2.7 Calculate the plan of the reminders for 400 days, with opaque ids. Test: each scenario of the first two requirements of `bill-reminders`, the plan has no name and no amount, and a paid, skipped, changed or stopped due date is not in it (TAG-5, TAG-9, TAG-21, D-5, D-6)

## 3. Storage on the phone (Mobile Developer)

- [x] 3.1 Add migration 007. Do not change migrations 001 to 006. Test: each scenario of `local-data-safety`, from `v0.1.0`, from the last database of stage 2 and of stage 3, with a stop at each step, and unsent changes and the history keep their numbers (CAT-9, D-16)
- [x] 3.2 Add the views `present_records` and `listed_records`, and give each reader the correct one. Test: a payment that does not count is visible in the list and in no sum, and with 5,000 records the reads of task 3.9 of stage 3 still use an index (D-10)
- [x] 3.3 Save, change, skip, take a skip back and stop a bill with its history, and make its category, in one transaction. Test: each scenario of `bills` with a save, two fast taps, and a failed write leaves no part (TAG-4, TAG-6, TAG-10, TAG-14, TAG-16)
- [x] 3.4 Save a payment with its record in one transaction, take it back, restore it and remove it after 30 days. Test: each scenario of `bill-payments`, and a stop after each write leaves all or nothing (TAG-2, TAG-3, TAG-8, TAG-15, D-9)
- [x] 3.5 Keep a record in "Transaksi" and its bill equal, and add `settleBills`. Test: each scenario of "A payment in "Transaksi" and the bill stay equal", a refund of a payment, and a calculation of all rows gives the stored values (TAG-3, D-17)
- [x] 3.6 Read the budgets with bills and the period of the due date. Test: each scenario of `bill-budgets`, and the sum of the rows of a category is its used amount (TAG-11, TAG-12, TAG-13)
- [x] 3.7 Archive the budget of a one-time bill, and refuse the archive of a category in use. Test: each scenario of "The budget of a one-time bill archives itself" and "Archive a category in use", with a fixed clock (TAG-20, L-14, D-14)
- [x] 3.8 Save, change, confirm, skip, take a skip back and stop a regular record. Test: each scenario of `recurring-records`, two fast taps, and a confirmation after the record was removed (R-1, R-1.1, R-1.2, D-12)
- [x] 3.9 Change `docs/architecture.md`. Test: the document agrees with `design.md`
- [x] 3.10 Let the user archive the category of a finished bill. Test: "Archive the category of a finished bill", the same for a skipped one-time bill and for the last payment of an installment, and a control: 11 of 12 payments keep the refusal (L-14)
- [x] 3.11 Save `adds_to_limit` as `true` when the app does not ask. Test: each scenario of "An amount that the user adds goes on top of the bills", and "Tetap" keeps `false` (TAG-11, ANG-9)
- [x] 3.12 Take the skip away when the user restores the record of a regular period. Test: "Restore the record of a skipped period", and a failed write leaves no part (R-1.2)

## 4. Sync of the bills (Mobile Developer)

- [x] 4.1 Add format 3 with fixed examples in `examples/format-3.json`. Do not change formats 1 and 2. Test: the examples of formats 1 and 2 give the same bytes, and a type in the wrong format gives `content_bad` (SINK-14, D-15)
- [x] 4.2 Put each write of section 3 in the queue in the same transaction, in the send order of decision 5. Test: a failed write leaves no row, a repeated send makes one item, and an update without a bill sends nothing (SINK-1, SINK-4)
- [x] 4.3 Apply bills, due dates and payments from another phone. Test: a stop after each change never shows a payment without its record, and the random test of three phones with its controls gives equal phones (D-9, D-10)
- [x] 4.4 Add the two versions of a bill and the calculated questions. Test: each scenario of "Different changes of one bill ask the user" and "Two offline payments of one due date do not count two times", with one answer that ends the question on the two phones (SINK-5, SINK-6, D-11)
- [x] 4.5 Add regular records from another phone. Test: each scenario of "One period of a regular record is recorded once on two phones", in two time zones (R-1.1, D-12)
- [x] 4.6 Join two sets with bills. Test: each scenario of "A join makes no bill double or lost", and nothing is sent before the selection (SINK-7)
- [x] 4.7 Check an app of stage 3 against the new data. Test: each scenario of "An app without bills stops the sync safely", with the code of the last commit before task 4.1 as the old app. Write its full commit number in the test (SINK-8, D-15)

## 5. Reminders on Android (Mobile Developer)

- [ ] 5.1 Make the module `mobile/modules/reminders` with one receiver. Test: the manifest of the built app has the receiver and the two permissions, has no permission for exact alarms or vibration, and the size and the start of the app are measured before and after
- [x] 5.2 Add the plan, the single alarm and the five reasons to run. Test: JUnit with a fixed clock for "After a restart", "A different time zone", "The phone was off", three bills on one day, a day after the due date, and no reminder two times (TAG-9, D-1 to D-4)
- [x] 5.3 Send the plan at the start, after each write and after each sync. Test: each scenario of "A closed due date gives no reminder" and "Each phone gives its own reminders", and a new bill with a passed time gives nothing (D-6, L-12)
- [x] 5.4 Add the state of the permission, the request, the channel and the tap. Test: a refusal changes no bill, and the notification has only the two texts of the spec (TAG-9, PRIV-1)

## 6. Screens of bills (Mobile Developer 2)

- [x] 6.1 Add "Tagihan" with its groups, the empty page and the page of a bill. Test: each scenario of ""Tagihan" shows late bills first and then the next ones" "The history shows the payments of a bill" and, after 1.8, "A stopped bill stays on the page" (TAG-4, UMUM-3)
- [x] 6.2 Add "Tambah tagihan" with its panels, and the question about the limit. Test: each scenario of "A user can add a bill", "The amount is fixed or changes" and "The app asks when the budget already has a limit" (TAG-10, TAG-11, TAG-18, TAG-19, TAG-21)
- [x] 6.3 Add "Ubah tagihan" with the scope, "Lewati periode ini", the skip that is taken back (after 1.7) and "Hentikan tagihan". Test: each scenario of these requirements (TAG-4, TAG-6, TAG-16)
- [x] 6.4 Add the payment with its amount, a part, the card and "Batalkan tanda bayar". Test: each scenario of `bill-payments` with a page, and two fast taps make one record (TAG-2, TAG-3, TAG-8, TAG-15)
- [x] 6.5 Add the page of an installment. Test: each scenario of `installments` (TAG-7, TAG-13)
- [x] 6.6 Add "Transaksi rutin" with its waiting and its skipped periods (after 1.7) and its stopped schedules (after 1.8). Test: each scenario of `recurring-records` with a page (R-1)
- [x] 6.7 Add "Notifikasi" and the first question about the permission. Test: each scenario of the last two requirements of `bill-reminders` (TAG-9, TAG-17)
- [x] 6.8 Check the pages with 200% text, in light and in dark, and with the names for the screen reader. Test: each scenario of "A state of a bill is readable without colour" (AKSES-1 to AKSES-4)
- [x] 6.9 Add the group "Selesai", the date that goes back to its normal day, and the menu in two rows with large text. Test: each scenario of "A finished bill stays on the page", "Move the date back", "A change that cannot be for one period" and "The menu with the largest text" (TAG-4, TAG-6, AKSES-3)
- [x] 6.10 Show the moved date in "Ubah tagihan", and give the two payment buttons their full names. Test: "Open the change of a moved date", "The buttons of a payment with a screen reader" and "Open an installment after its last payment" (TAG-6, TAG-7, AKSES-4)

## 7. Changes of other screens (Mobile Developer 2)

- [x] 7.1 Add "Akan datang" and the late bills to Beranda, and the number to the menu. Test: each scenario of `home`, "Beranda shows the nearest due dates" and "The menu shows the number of late bills" (UMUM-1, UMUM-3)
- [x] 7.2 Add the bills to "Anggaran", the page of a category, the move, the copy and "Perlu ditindak". Test: each scenario of the changed `budgets` and `budget-warnings` with a page (TAG-11, TAG-12, ANG-10)
- [x] 7.3 Add the marks and the automatic archive to "Kategori". Test: each scenario of ""Kategori" shows which categories come from a bill" and "Activate it again" (TAG-10, TAG-20)
- [x] 7.4 Show in "Transaksi" and its detail that a record pays a bill, and that a payment does not count. Test: the refused restore tells its reason (TAG-3, D-10)
- [x] 7.5 Change the entrances and "Pengaturan". Test: each scenario of `app-navigation` (UMUM-3)
- [x] 7.6 Add the page "Batas tambahan" of frame 55A. Test: each scenario of "An amount that the user adds goes on top of the bills" with a page, also with 200% text (TAG-11, ANG-9)

## 8. Sync screens (Mobile Developer 2)

- [x] 8.1 Add the questions for a bill, a schedule, a payment with a skip and two payments. Test: each scenario of `bill-sync` with a question, and the number on "Sinkronisasi" (SINK-5, SINK-6)
- [x] 8.2 Change the text of the consent. Test: each scenario of `sync-consent` (PRIV-7)

## 9. Server (Backend Developer)

- [x] 9.1 Add the examples of format 3 to the tests in Go. Test: formats 1 and 2 still work, and the code of the server does not change (SINK-4)
- [x] 9.2 Search the open database and the log for data of bills after a full sync. Test: the scenario "Look at the server" (SINK-14, PRIV-1)
- [x] 9.3 Run the backup and the restore with bills. Test: after it, the two phones have the same bills, payments, limits and balances (SINK-21)

## 10. Checks of all parts together (Tech Lead Manager)

- [ ] 10.1 Run the full story with two phones and the real server: a bill, a part, an offline second payment, a skip, a change with each scope, a stop, a salary and a join. Test: each amount of the PRD examples for the TAG and R-1 codes
- [ ] 10.2 Run all scenarios of stages 2 and 3 again with bills in the data. Test: no scenario fails
- [ ] 10.3 Compare each code of the proposal with its tests. Test: each scenario has a test with the same amounts
- [ ] 10.4 Read all commits for secrets and personal data before the push. Test: no finding is open

## 11. Phone tests (Quality Assurance, sample data only)

- [x] 11.1 phone test (emulator): update an installed app of stages 1, 2 and 3 with unsent changes, and compare records, balances, limits and history (CAT-9)
- [x] 11.2 phone test (emulator): add, change, pay, take back, skip, take a skip back and stop bills in airplane mode, and stop the app during a payment (TAG-1 to TAG-8, SINK-1)
- [x] 11.3 phone test (emulator with Android 8 and emulator with API 33 or higher): get a reminder with the app closed, after a restart, after a new time zone, with the phone off at 09.00, and after a payment. Test: one reminder or none, and no amount on the locked screen (TAG-9)
- [x] 11.4 phone test (emulator with API 33 or higher): refuse and give the permission, and turn it off in Android (TAG-9, TAG-17)
- [x] 11.5 phone test (emulator): move the date over 24 and 25 December, 28 February and 31 March, and compare the late bills, the limits and the archived budget (TAG-1, TAG-11, TAG-20)
- [ ] 11.6 phone test (two emulators or two apps): run the scenarios of `bill-sync` (SINK-5)
- [ ] 11.7 phone test (emulator): use each new screen with 200% text, in light and in dark, and measure "Tagihan" and "Anggaran" with 50 bills and three years of history (AKSES-2, AKSES-3)
- [ ] 11.8 phone test (real phone): one reminder on a phone of a manufacturer that saves battery, and TalkBack on "Tagihan" and the payment (F-11, AKSES-4)

## 12. Corrections after the review of sections 5 to 8

- [ ] 12.1 Show "Hapus tambahan" and its texts for an addition (Mobile Developer 2). Test: "Remove the addition" with the page, the question and the result, also with 200% text (TAG-11, ANG-12)
- [ ] 12.2 Divide "not asked" from "refused" on "Pengaturan", "Tagihan" and "Notifikasi" (Mobile Developer 2). Test: the three scenarios of "A phone that did not ask can ask from "Notifikasi"" (TAG-5, TAG-9)

## 13. Corrections after the first phone test

- [ ] 13.1 Open "Tagihan" from a reminder after Android stopped the app in the background (QA-29, Mobile Developer). Test: "Android stopped the app in the background" and "The app is open on a different page", on an emulator with the test build and `am kill` (TAG-9)
- [ ] 13.2 Do not divide a word in the row "Pengingat" with 200% text (QA-30, Mobile Developer 2). Test: each text of the row stays complete at 360 dp, also in the other rows of the bill forms (AKSES-3)
- [ ] 13.3 Keep all number keys above the buttons of Android in each amount panel (QA-31, Mobile Developer 2). Test: at 360 x 640 with three buttons, each panel shows the keys and its button without a scroll (AKSES-3)
- [ ] 13.4 Make a tool outside the product that fills a test phone with 50 bills and three years of records (Mobile Developer). Test: the data passes the same checks as data from the app, and the release build does not contain the tool (AKSES-2)
- [ ] 13.5 phone test (emulator): examine 12.1, 12.2 and 13.1 to 13.3 on a new build, and finish 11.6 and 11.7 (Quality Assurance)
