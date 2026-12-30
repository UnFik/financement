# Tasks

## Order

1. **Gate 1 (complete on 29 December 2026):** the Tech Lead Manager reviewed this change.
2. **Gate 2 (complete on 29 December 2026):** `design.md` answers D-1 to D-9, and the Tech Lead Manager reviewed it. The owner answered Q-1, Q-2, Q-3 and Q-5, and the Tech Lead Manager decided Q-4.
3. Sections 1 and 2 are complete. Tasks 3.1 to 3.8 are complete. Tasks 3.9 and 3.10 come next, then section 4. Section 5 can start now, and 5.6 starts after 3.10. Section 6 starts after section 5.
4. Section 7 starts after 4.6. Sections 9 and 10 come last.

The changes `add-money-records` and `add-account-and-sync` go into the archive before this change, because the deltas of `app-navigation` and `home` need their base specs.

## Folders

| Owner | Folders |
|---|---|
| Mobile Developer | `mobile/src/data/migrations`, `mobile/src/data/budgets`, `mobile/src/data/records`, `mobile/src/data/settings`, `mobile/src/data/sync`, `mobile/src/data/crypto`, `mobile/src/domain`, `mobile/src/data/database`, `docs/architecture.md` |
| Mobile Developer 2 | `mobile/src/features` |
| Backend Developer | `server` |
| UI/UX Designer 2 | the screens and texts, outside this repository. `LAYAR-TAHAP-3.md` connects each scenario with its screen |
| Tech Lead Manager | each `_layout.tsx`, `mobile/src/i18n/id/index.ts`, `mobile/src/test` |
| Quality Assurance | the reports of the phone tests |

`mobile/src/data/budgets` and `mobile/src/features/budgets` are new folders. Each feature has its own text file in `mobile/src/i18n/id`. A change outside your folders needs a message to the owner of the folder.

## Marks

- **phone test**: the task needs a phone or the emulator. The text tells which one.

Use sample data only. The amounts of a scenario go into the test without a change.

## 1. Screens in work (UI/UX Designer 2)

- [x] 1.1 Draw "Catat pengembalian dana", the row and the detail of a refund, the selection of a part, and the messages for a wrong amount or date. Test: each scenario of the spec `refunds` with "(text in work)" or "in work" has a screen and a text (ANG-8)
- [x] 1.2 Draw the moment of a warning in the app for one and for two categories, and its way to the category. Test: the text does not say that a notification was sent, and it does not stop the next record (ANG-2, ANG-3, ANG-4)
- [x] 1.3 Draw the pages for two versions of a limit, a move and a start day, and for refunds that are too much. Test: each scenario of the spec `budget-sync` with "(text in work)" has a text, and no text calls a limit a "catatan" (SINK-5)
- [x] 1.4 Draw "Anggaran" and Beranda without bills, an archived category with a limit, a use below Rp 0, and an excess that no category can cover. Test: the totals are Rp 6.500.000, 85% and Rp 992.000, and no bill is visible (UMUM-3)
- [x] 1.5 Write the text of the consent and the title of the page "Awal bulan". Test: the consent names limits, the start day and refunds (PRIV-7)
- [x] 1.6 Draw "Hapus batas" in "Ubah batas" and its confirmation. Test: the text tells that the records stay, and each scenario of "A user can delete a limit" has a screen (ANG-12)

## 2. Calculation without storage (Mobile Developer 2)

- [x] 2.1 Extend `domain/period.ts` with a history of start days, the transition period and the preview. Test: each scenario of the first five requirements of `budget-period`, with the sums Rp 731.000 and Rp 181.000 for all days (R-2.1, R-2.2, R-2.3, TGL-5)
- [x] 2.2 Calculate use, amount left, excess, percentage and totals from integers. Test: each scenario with an amount in "A limit shows the used part and the amount that is left", "A percentage is only for display" and "The summary shows all limits of the period" (ANG-1, ANG-4, UANG-5, UANG-7)
- [x] 2.3 Calculate the result of a move, the list of sources and the first selection. Test: each scenario of `budget-moves` with the amounts of the three sources, exactly sufficient, and a limit of Rp 0 (ANG-10)
- [x] 2.4 Decide which warning comes. Test: each scenario of the first four requirements of `budget-warnings`, and a control that uses the rounded percentage fails (ANG-2, ANG-3, ANG-11)
- [x] 2.5 Check the amount, date and part of a refund. Test: Rp 200.000 is accepted and Rp 200.001 is refused, and each scenario of "The refunds are not more than the expense" and "The user selects the category of a refund for a split expense" (ANG-8, R-4.1)

## 3. Storage on the phone (Mobile Developer)

- [x] 3.1 Add the new migration for limits, moves, start days, warnings and refunds. Do not change migrations 001 to 005. Test: each scenario of `local-data-safety`, from an installed `v0.1.0` and from the last database of stage 2, with a stop at each step (CAT-9)
- [x] 3.2 Save, change, copy and delete a limit with its history in one transaction. Test: each scenario of `budgets` for add, change, copy, delete, a past period and two fast taps, and a failed write leaves no part (ANG-1, ANG-7, ANG-9, ANG-12)
- [x] 3.3 Save a move in one transaction. Test: a failure of the second limit changes nothing, the copy has the limits from before the move, and each scenario of "A limit from before a move stays known" (ANG-10)
- [x] 3.4 Save the start day and connect the limits to the periods. Test: each scenario of "The limits stay for the current period after a new start day" (R-2.2, R-2.3, Q-2)
- [x] 3.5 Read the budgets of a period with splits, fees, transfers, adjustments, the trash and archived categories. Test: each scenario of `budgets` for these records, and the sum of the rows of a category is its used amount (ANG-5, ANG-6, R-4.1, CAT-7)
- [x] 3.6 Save, change, delete and restore a refund, and change the balance and the totals. Test: each scenario of `refunds` with its balances, and the refund goes to the trash and back with its expense (ANG-8, CAT-6, Q-3, Q-4)
- [x] 3.7 Store the given and suppressed warnings. Test: a warning does not come again after the app closes and opens (ANG-2, ANG-11)
- [x] 3.8 Change `docs/architecture.md` for the new folders, tables and periods. Test: the document agrees with `design.md`
- [x] 3.9 Make the reads of `present_records` use an index again. The view does not permit the partial indexes of migration 001, so the balance of each wallet reads all records. Change migration 006, because no user has it. Test: with 5,000 records and 10 wallets, the query plan of the balances, the totals and the list of a month has no full scan of `records`, the time of the wallet list is not more than 1.5 times the time at commit `65dfeb9`, and all balance tests pass (PRD 4.4)
- [x] 3.10 Give the new warnings of a write to its caller, for the message on the page. Test: a save returns the category and the threshold of each new warning one time, a suppressed warning is not in the result, and the result is empty when nothing is new (ANG-2, ANG-3)

## 4. Sync of the budgets (Mobile Developer)

- [x] 4.1 Add the format of the design for the new data, with fixed examples. Do not change format 1. Test: all examples of `examples/format-1.json` give the same bytes, and the new examples give the same result in the app and in Go (SINK-14, D-1, D-2)
- [x] 4.2 Put each write of section 3 in the queue in the same transaction. Test: a failed write leaves no row, a repeated send makes one item, and an update without a limit puts nothing in the queue (SINK-1, SINK-4)
- [x] 4.3 Add the two versions of a limit and of a move. Test: each scenario of "The app keeps the two versions of a limit" and "A move is complete or does not occur on each phone", with random orders on three phones, a repair and a restore of the server, and the same total limit (SINK-5, ANG-9, ANG-10)
- [x] 4.4 Add the two versions of the start day. Test: each scenario of "All phones use the same start day", and each day is in one period before and after the selection (R-2.3, SINK-5)
- [x] 4.5 Add refunds and warnings from another phone. Test: each scenario of "No refund is lost when two phones are offline" and "A warning is not repeated on the other phone", with the same balances on the two phones, also when only the place of a refund changes after a restore (SINK-5, SINK-6, ANG-2, ANG-8)
- [x] 4.6 Join two sets with budgets. Test: each scenario of "A join keeps the budgets of the two sides", and nothing is sent or deleted before the selection (SINK-7)
- [x] 4.7 Check an app of stage 2 against the new data. Test: each scenario of "An app without budgets stops the sync safely", with the code of the last commit before task 4.1 as the old app. Write its full commit number in the test and the real server (SINK-8, CAT-9)

## 5. Budget screens (Mobile Developer 2)

- [x] 5.1 Add "Anggaran" with the summary, the cards, the arrows and the empty page, in place of the simple page. Test: the scenarios of `budgets` for these pages, no bill is visible, and each scenario of "The entrances of later stages open one simple page" (ANG-1, ANG-4, UMUM-3, UMUM-7)
- [x] 5.2 Add "Tambah batas", "Ubah batas" and "Salin dari bulan lalu". Test: the messages for an empty field, a category that already has a limit, "Batal" and two fast taps (ANG-1, ANG-7, ANG-9)
- [x] 5.3 Add "Hapus batas" with its confirmation. Test: each scenario of "A user can delete a limit" (ANG-12)
- [x] 5.4 Add the page of a category. Test: each scenario of "The page of a category shows the records that use its budget" (ANG-1, R-4.1)
- [x] 5.5 Add the panel "Pindah batas" and the note. Test: each scenario of `budget-moves` with a page, and the panel shows the same amounts as the result (ANG-10)
- [x] 5.6 Show a warning after a save and after a sync. Test: one warning for each threshold, two categories in one split expense, and no question about a permission (ANG-2, ANG-3, ANG-11)
- [x] 5.7 Add the pages of the thresholds, with their reasons. Test: "Terlewati transaksi yang sama" and "Batasnya dipindah" with "Tidak ditampilkan", and "Menunggu" (ANG-3, ANG-11)
- [ ] 5.8 Check the pages with 200% text, in light and in dark, and with the names for the screen reader. Test: each scenario of "The budget pages obey the rules for access" (AKSES-1, AKSES-3, AKSES-4)

## 6. Changes of other screens (Mobile Developer 2)

- [x] 6.1 Add "Perlu ditindak" to Beranda. Test: each scenario of ""Perlu ditindak" shows the budgets that need attention" and of "Beranda does not show the parts of later stages" (UMUM-1, UMUM-3)
- [x] 6.2 Add the page "Awal bulan" with the preview, and the true state in "Pengaturan". Test: each scenario of "The app shows the transition period before the save" and ""Pengaturan" shows no false state" (R-2.3, TGL-5, UMUM-3)
- [x] 6.3 Use the period on Beranda, in the filter of "Transaksi" and on the page of a wallet, in place of the fixed day 1. Test: each scenario of "All pages use the same month" and "Beranda shows the balance and the totals of the month", and a search finds no fixed start day (UMUM-1, TGL-5, Q-1)
- [x] 6.4 Add the refund to "Detail transaksi", "Transaksi" and the trash. Test: each scenario of `refunds` with a page, and a transfer, a fee, an income and an adjustment have no entrance (ANG-8, CAT-6)
- [x] 6.5 Show the dates of the period on Beranda when the start day is not 1, or in a transition period. Test: the scenarios "Beranda shows the dates of the period" and "Start day 1" (UMUM-1, TGL-5, decision 155)

## 7. Sync screens (Mobile Developer 2)

- [x] 7.1 Add the decision for a limit, a move, a start day and refunds. Test: each scenario of `budget-sync` with a mark, with two and three versions, and the number on "Sinkronisasi" (SINK-5, SINK-6)
- [x] 7.2 Change the text of the consent. Test: each scenario of "The consent includes the budgets" (PRIV-7)

## 8. Server (Backend Developer)

- [x] 8.1 Accept and check the new format, if the design changes it. Test: the examples of 4.1 in Go, a change of format 1 still works, and an unknown format is refused as before (SINK-4)
- [x] 8.2 Search the open database and the log for budget data after a full sync. Test: the scenario "Search the server" (SINK-14, PRIV-1)
- [x] 8.3 Run the backup and the restore with budget data. Test: after a restore, the two phones have the same limits, moves, marks, start day and refunds, as in the scenario "The server is restored" (SINK-21)

## 9. Checks of all parts together (Tech Lead Manager)

- [ ] 9.1 Run the full story with two phones and the real server: a new start day, a copy, a move, a refund, two warnings, two offline changes and a join. Test: each amount of the PRD examples for ANG-1, ANG-10, ANG-11, R-2.1 and R-4.1
- [ ] 9.2 Run all scenarios of `sync` and `sync-conflicts` of stage 2 again with budget data. Test: no scenario of stage 2 fails (SINK-1 to SINK-8, SINK-14)
- [ ] 9.3 Compare each ANG and R code of the proposal with its tests. Test: each scenario has a test with the same amounts
- [ ] 9.4 Read all commits for secrets and personal data before the push. Test: no finding is open

## 10. Phone tests (Quality Assurance, sample data only)

- [x] 10.1 phone test (emulator): update an installed `v0.1.0` and an installed app of stage 2 with unsent changes, and compare records, balances and history (CAT-9)
- [x] 10.2 phone test (emulator): add, change, copy and move limits in airplane mode, and stop the app during a save (ANG-1, ANG-7, ANG-9, ANG-10, SINK-1)
- [x] 10.3 phone test (emulator): change the start day, and change the date of the emulator to 24 and 25 December, 28 February and 31 March (R-2.1, R-2.2, R-2.3)
- [x] 10.4 phone test (emulator): reach 80% and 100% with one and with several records, and check that no notification and no permission question comes (ANG-2, ANG-3, ANG-11)
- [x] 10.5 phone test (emulator): record, change, delete and restore a refund, and compare the wallet, Beranda and the budget (ANG-8)
- [x] 10.6 phone test (two emulators or two apps): run the scenarios of `budget-sync` for a limit, a move and a start day (SINK-5)
- [x] 10.7 phone test (emulator): use each new screen with 200% text, in light and in dark (AKSES-2, AKSES-3)
- [ ] 10.8 phone test (real phone): TalkBack on "Anggaran", the move and "Awal bulan" (AKSES-4)

## 11. Corrections after the phone test

`tahap-2-3/uji-emulator/HASIL.md` in the product folder has the steps and the pictures of QA-22 to QA-27.

- [x] 11.1 Accept a move from a category that already had a move, and show only states that a phone made (QA-25, Mobile Developer). Test: the two scenarios "The source already had a move", with each selection, and the random test of three phones contains this case (ANG-10, SINK-5)
- [x] 11.2 Count the phones and not the versions, and show the state in use as an option (QA-22, Mobile Developer). Test: "One phone makes two of the moves", with each selection (ANG-10, SINK-5)
- [ ] 11.3 Show the periods of a start day from the state before the change (QA-23, Mobile Developer). Test: "The change is after the new day" and "Two different days" (R-2.3)
- [ ] 11.4 Do not divide the word "Pengembalian" in the title with 200% text (QA-27, Mobile Developer 2). Test: the word stays complete at 360 dp (AKSES-3)
- [ ] 11.5 phone test (emulator): examine 11.1 to 11.4 on a new build (Quality Assurance)
