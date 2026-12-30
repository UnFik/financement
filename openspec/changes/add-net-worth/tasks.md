# Tasks

## Order

1. **Gate 1:** the owner answers T-1 to T-8, the Tech Lead Manager answers L-1 to L-15, and `design.md` answers D-1 to D-17. A different answer changes the specs first.
2. Section 1 can start after the answers. Section 2 starts after gate 1.
3. Section 3 starts after section 2. It also needs the end of section 4 of `add-bills`.
4. Section 4 starts after section 3. Section 5 starts after section 3 and after the screens of 1.1 to 1.4.
5. Section 6 starts after section 5. Section 7 starts after 4.4 and 1.5.
6. Section 8 starts after 4.1. Sections 9 and 10 come last.

The changes `add-money-records`, `add-account-and-sync`, `add-budgets` and `add-bills` go into the archive before this change.

## Folders

| Owner | Folders |
|---|---|
| Mobile Developer | `mobile/src/data`, `mobile/src/domain/sync`, `docs/architecture.md` |
| Mobile Developer 2 | `mobile/src/features`, `mobile/src/domain/net-worth` |
| Backend Developer | `server` |
| UI/UX Designer 2 | the screens and texts, outside this repository |
| Tech Lead Manager | each `_layout.tsx`, `mobile/app.json`, `mobile/src/i18n/id/index.ts`, `mobile/src/test` |
| Quality Assurance | the reports of the phone tests |

A change outside your folders needs a message to the owner of the folder.

## Marks

- **phone test**: the task needs a phone or the emulator. The text tells which one.

Use sample data only. The amounts of a scenario go into the test without a change.

## 1. Screens (UI/UX Designer 2)

- [ ] 1.1 Draw the forms, the connection, the two kinds of payment, the return, the excess and a finished debt. Test: each scenario of `debts` and `debt-payments` has a screen and a text (KAY-4, KAY-5, KAY-8)
- [ ] 1.2 Draw the change of a target, a changed entry, a missing amount, a reached target and the refused archive. Test: each scenario of `savings-targets` has a screen and a text (KAY-2, KAY-3)
- [ ] 1.3 Draw the form and the purchase of an investment, with its row in "Transaksi". Test: each scenario of `investments` has a screen, and no text has "harga terkini" (KAY-6, KAY-7)
- [ ] 1.4 Draw the net worth below zero, without a bar and with an overpaid card, the note on an installment, and Beranda with Rp 5.628.000. Test: each scenario of `net-worth`, `installments` and `home` has a screen (KAY-1, TAG-13)
- [ ] 1.5 Draw the deletion, the rows of the trash, the questions for two versions and two payments, and the consent. Test: each scenario of `trash`, `net-worth-sync` and `sync-consent` with a page has a text (CAT-6, SINK-5, SINK-6, PRIV-7)
- [ ] 1.6 Draw each new page in dark and with 200% text. Test: no amount and no button is cut (AKSES-3)

## 2. Calculation without storage (Mobile Developer 2)

- [ ] 2.1 Calculate the net worth, its parts and the shares. Test: each scenario of `net-worth` with an amount, and a control that counts a card or a target two times fails (KAY-1, KAY-2, KAY-5)
- [ ] 2.2 Calculate the free money of a wallet, the missing amount and the progress of a target. Test: each scenario of `savings-targets` with an amount (KAY-3)
- [ ] 2.3 Calculate the remainder of a debt and of a receivable from its start, corrections and payments. Test: each scenario of `debts`, in each order of the entries (KAY-8, D-6, D-7)
- [ ] 2.4 Divide a payment into principal, interest and excess. Test: each scenario of `debt-payments`, and the sum of the parts is the amount for each amount of a random test (KAY-4, KAY-8)
- [ ] 2.5 Calculate the value of an investment and the mark for an old value. Test: each scenario of `investments`, with a fixed clock (KAY-6, KAY-7, D-12, D-17)
- [ ] 2.6 Decide which offline payments count. Test: each scenario of "Two offline payments do not make a debt negative", and a control without the limit fails (KAY-8, D-8, D-9)

## 3. Storage on the phone (Mobile Developer)

- [ ] 3.1 Add the new migration. Do not change an older one. Test: each scenario of `local-data-safety`, from the last database of each of the stages 1 to 4, with a stop at each step (CAT-9, D-15)
- [ ] 3.2 Give each sum of expenses the same rule for a debt payment. Test: each scenario of `home` and `record-history`, the budget keeps the full amount, and with 5,000 records the reads still use an index (KAY-4, TAG-13, D-5)
- [ ] 3.3 Save, change and connect targets, debts, receivables and investments with their history. Test: two fast taps, and a failed write leaves no part (CAT-5)
- [ ] 3.4 Save a payment, a return and a purchase with their effects in one transaction. Test: "The app stops during the payment", and the same for a return and a purchase (KAY-4, KAY-7, D-3, D-4)
- [ ] 3.5 Keep a deleted, restored or changed record, its bill and its debt equal. Test: "Delete and restore", and a refund of a payment (CAT-5, CAT-6, D-10, D-11)
- [ ] 3.6 Move the items to the trash, restore them and remove them after 30 days. Test: each scenario of `trash`, with a fixed clock (CAT-6, D-13, D-14)
- [ ] 3.7 Refuse the archive of a wallet with money for a target. Test: "Archive "Tunai"" (L-9)
- [ ] 3.8 Change `docs/architecture.md`. Test: the document agrees with `design.md`

## 4. Sync (Mobile Developer)

- [ ] 4.1 Add the new format with fixed examples. Do not change formats 1 to 3. Test: the examples of formats 1 to 3 give the same bytes, and a type in the wrong format gives `content_bad` (SINK-14, D-1)
- [ ] 4.2 Put each write of section 3 in the queue in the same transaction. Test: a failed write leaves no row, a repeated send makes one item, and an update without a new item sends nothing (SINK-1, SINK-4)
- [ ] 4.3 Apply the items from another phone. Test: a stop after each change never shows a payment without its parts, and a random test of three phones gives equal phones (SINK-2, D-2, D-3)
- [ ] 4.4 Add the two versions and the calculated questions. Test: each scenario of "Different changes of one item ask the user", "Two offline payments do not make a debt negative" and "Two offline entries for targets both stay" (SINK-5, SINK-6, D-8)
- [ ] 4.5 Join two sets. Test: "Two debts with one name", and each connection still has its bill and its debt (SINK-7, D-16)
- [ ] 4.6 Check an app of stage 4 against the new data. Test: each scenario of "An app without the net worth stops the sync safely", with the code of the last commit before task 4.1 as the old app. Write its full commit number in the test (CAT-9, D-1)

## 5. Screens of the net worth (Mobile Developer 2)

- [ ] 5.1 Add "Kekayaan pribadi", "Saldo dompet" and the empty pages. Test: each scenario of `net-worth` with a page (KAY-1, UMUM-3)
- [ ] 5.2 Add the targets, "Sisihkan uang" and the warnings. Test: each scenario of `savings-targets` with a page (KAY-2, KAY-3)
- [ ] 5.3 Add "Utang dan piutang", the forms, the correction and the return. Test: each scenario of `debts` with a page (KAY-1, KAY-5)
- [ ] 5.4 Add the connection, the payments and the question about the excess. Test: each scenario of `debt-payments` with a page, and two fast taps make one record (KAY-4, KAY-8)
- [ ] 5.5 Add the investments, the new value and the purchase. Test: each scenario of `investments` with a page (KAY-6, KAY-7)
- [ ] 5.6 Check the pages with 200% text, in light and in dark, and with the names for the screen reader. Test: each scenario of "The pages of the net worth obey the rules for access" (AKSES-1, AKSES-3, AKSES-5)

## 6. Changes of other screens (Mobile Developer 2)

- [ ] 6.1 Change the page and the payment of an installment. Test: each scenario of `installments` (TAG-13)
- [ ] 6.2 Show a debt payment, a purchase and a return in "Transaksi" and its detail. Test: "A day with a debt payment and a purchase" (KAY-4, KAY-7)
- [ ] 6.3 Open the real page from "Dompet". Test: each scenario of `app-navigation` (UMUM-7)
- [ ] 6.4 Add the items to "Tempat sampah". Test: each scenario of `trash` with a page (CAT-6)

## 7. Sync screens (Mobile Developer 2)

- [ ] 7.1 Add the questions of `net-worth-sync` and their number on "Sinkronisasi". Test: each scenario with a question (SINK-5, SINK-6)
- [ ] 7.2 Change the text of the consent. Test: each scenario of `sync-consent` (PRIV-7)

## 8. Server (Backend Developer)

- [ ] 8.1 Add the examples of the new format to the tests in Go. Test: formats 1 to 3 still work (SINK-4)
- [ ] 8.2 Search the open database and the log for data of this stage after a full sync. Test: "Look at the server" (SINK-14, PRIV-1)
- [ ] 8.3 Send requests of a different account and without a session. Test: "A different account" (AMAN-2)
- [ ] 8.4 Run the backup and the restore with data of this stage. Test: after it, the two phones have the same "Kekayaan bersih" (SINK-21)

## 9. Checks of all parts together (Tech Lead Manager)

- [ ] 9.1 Run the full story with two phones and the real server: a target, a debt with an installment, a payment, an excess, a return, a purchase, a new value, a deletion and a join. Test: each amount of KAY-1 to KAY-8
- [ ] 9.2 Run all scenarios of stages 2 to 4 again with data of this stage. Test: no scenario fails
- [ ] 9.3 Compare each code of the proposal with its tests. Test: each scenario has a test with the same amounts
- [ ] 9.4 Read all commits for secrets and personal data before the push. Test: no finding is open

## 10. Phone tests (Quality Assurance, sample data only)

- [ ] 10.1 phone test (emulator): update an installed app of each of the stages 1 to 4 with unsent changes, and compare records, balances, limits, bills and "Keluar" (CAT-9)
- [ ] 10.2 phone test (emulator): use each part in airplane mode, and stop the app during a payment and a purchase (KAY-1 to KAY-8, SINK-1)
- [ ] 10.3 phone test (emulator): move the date over day 30 and day 31 of a value and of a deletion (KAY-6, CAT-6)
- [ ] 10.4 phone test (two emulators or two apps): run the scenarios of `net-worth-sync` (SINK-5, SINK-6)
- [ ] 10.5 phone test (emulator): use each new page with 200% text, in light and in dark (AKSES-1, AKSES-3)
- [ ] 10.6 phone test (real phone): TalkBack on "Kekayaan pribadi" and on the payment of an installment (AKSES-5)
