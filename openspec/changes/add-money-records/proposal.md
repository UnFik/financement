# Proposal

## Why

Stage 1 of the PRD ("Catat uang") gives a user a correct balance and a complete list of records on one phone, without an account and without internet. All later stages use these records. For this reason, the rules for balances, transfers, corrections and deletions must be correct first.

## What Changes

- Wallets: make, change, archive and activate a wallet, see a calculated balance and "Saldo pribadi", and correct a balance with a visible adjustment.
- A record from before the opening balance: select a different date, or move the opening balance without a change of the current balance.
- Records: enter an expense or an income with an amount, a free name, a category, a wallet and a date. The app refuses incomplete input and keeps the other fields.
- Transfers: one event with two wallets and an optional fee. The payment of a credit card is also a transfer.
- Categories: 13 built-in categories, the category panel, add, change of a name and an icon, archive and activation.
- Split of one expense into two or more categories.
- Favorites that fill only the name, with one list for each record type.
- The record list with search and filters, the detail, the change page, and a stored history of each change.
- The trash, with a restore for 30 days.
- Beranda of stage 1, the introduction at the first start, the bottom menu, "Pengaturan", and one simple page for the entrances of later stages.
- Measurable rules for amounts, dates, local data and accessibility.

The change `add-app-foundation` comes first. This change uses its parts and does not make them again.

## Capabilities

### New Capabilities

- `wallets`: wallets, opening balances, calculated balances, shares, balance adjustments, archive and activation.
- `record-entry`: the form for an expense and an income, its checks, and one record for each save.
- `transfers`: money between two wallets, the fee, and the payment of a credit card.
- `categories`: the built-in categories, the category panel, add, change of a name and an icon, archive and activation.
- `split-records`: one expense in two or more categories.
- `favorites`: saved names for the entry form, with one list for each record type.
- `record-history`: the list, the search, the filters, the detail, the change of a record and its stored history.
- `trash`: delete, restore and permanent removal.
- `home`: Beranda with the balance, the month totals and the records of today.
- `onboarding`: the introduction at the first start and the first wallet.
- `app-navigation`: the bottom menu, the visible entrances and the page for later stages.
- `amounts-and-dates`: exact amounts, the rupiah format, local dates and equal results on each phone.
- `local-data-safety`: use without internet, data that stays on the phone, encryption and private error reports.
- `accessibility`: signs, contrast, large text and the screen reader for all screens of stage 1.

### Modified Capabilities

None.

## PRD stage and codes

This change is row 1 of the table in PRD section 3, with sections 2.1, 2.5 and 4.2 to 4.4.

| Result in stage 1 | Codes |
|---|---|
| Complete | CAT-1 to CAT-4, CAT-6 to CAT-8, CAT-10 to CAT-13, R-3.1 to R-3.3, R-4.2, UMUM-2, UMUM-3, UMUM-4, UMUM-6, UANG-1 to UANG-5, TGL-1, PRIV-1, AKSES-1, AKSES-2, AKSES-3, AKSES-5, AKSES-6, AKSES-7 |
| One part only | CAT-5 and R-4.1: the budget comes in stage 3. CAT-9: the sync comes in stage 2. UMUM-1: budgets come in stage 3 and due dates in stage 4. UMUM-5: stage 1 stores a fixed id and the history of changes, and stage 2 compares two devices. UMUM-7: the entrances of stage 1 work, and the others open the page for later stages. UANG-7: the limits of 80% and 100% come in stage 3. AMAN-1: the encryption of data that the app sends comes in stage 2 |
| Not in this change | UANG-6: installments come in stage 4. The foundation tests the calculation. AKSES-4: this code is for the web page to delete an account, and the phone app does not have it |

## Out of scope

| Part | Stage |
|---|---|
| Account, sign-in, sync and backup | 2 |
| Budgets, refunds (ANG-8) and a start day of the month | 3 |
| Bills, bill categories, due dates, the week row of Beranda, recurring records | 4 |
| Net worth, savings goals, debts and investments | 5 |
| Reports | 6 |
| Import of a file | 7 |
| Receipt photos and AI | 8 |
| Shared wallets | 9 |
| App lock, export and deletion of all local data | The PRD gives no build stage. Stage 10 checks them |

## Owner decisions for this change

| Decision | Result in the specs | Spec | Question |
|---|---|---|---|
| 54 | "Lewati" makes the wallet "Tunai" with Rp 0. The user can enter the opening balance at any later time from "Dompet" | `onboarding`, `wallets` | Q-1 |
| 55 | Expenses, income and transfers have different lists of favorites | `favorites` | Q-2 |
| 56 | The app has 13 built-in categories. A user can add a category and change a name. The fee of a transfer has the category "Biaya admin" | `categories`, `transfers` | Q-3, Q-7 |
| 57 | A user cannot select a day after the current day. A plan for a later day comes with "Tagihan" in stage 4 | `amounts-and-dates`, `record-entry`, `wallets` | Q-4 |
| 58 | A user can archive a wallet only at Rp 0, and can activate it again. The records stay. For a different balance, the app gives a transfer or an adjustment | `wallets`, `record-entry` | Q-5 |
| 59 | A credit card is not in "Saldo pribadi". The app shows the owed amount as "Terutang" | `wallets`, `transfers`, `home` | Q-6 |
| 60 | For a record from before the balance date, the user selects a different date or moves the opening balance. The current balance stays the same | `record-entry`, `transfers`, `record-history`, `wallets` | Q-9 |
| 61 | The fee follows each change, deletion and restore of its transfer. A tap on the fee opens the transfer | `transfers`, `trash`, `record-history` | Q-8 |
| 62 | For data that the app cannot open, the user selects "Coba lagi" or "Mulai baru". `add-app-foundation` makes this part. This change only refers to it | `local-data-safety` | none |
| 63 | After a change of a category name, old records show the new name | `categories` | Q-19 |
| 64 | The total of a day counts only expenses. An income row has "+" | `record-history`, `home` | Q-11 |
| 65 | The same result page comes after an expense, an income and a transfer | `record-entry` | Q-13 |
| 66 | The form selects the last wallet of the record type. Without an earlier record, it selects the first wallet of the list | `record-entry` | Q-12 |
| 67 | The last used favorite comes first. The app refuses an equal name in the same list | `favorites` | Q-16 |
| 68 | The amount comes before a split. A split has two or more different categories and must be complete. The category filter counts only the part | `split-records` | Q-15 |
| 69 | The app refuses an equal wallet name. An ordinary wallet cannot become a credit card, and a credit card cannot become an ordinary wallet. "Ubah dompet" changes the balance date. A tap on the balance opens its calculation | `wallets` | Q-18 |
| 70 | The app refuses an equal category name in one list, also when that category is archived. The icon comes from a fixed set. The last active category of a list stays active. A user can rename or archive "Biaya admin", and the fee still uses it | `categories`, `transfers` | Q-17, Q-20, Q-21 |
| 71 | A name has 50 characters at most. The user enters whole rupiah. "Simpan" on "Bagi kategori" goes back to the form. A user cannot change the type of a saved record | `record-entry`, `wallets`, `categories`, `favorites`, `split-records`, `record-history` | Q-10, Q-14 |
| 72 | A change, a deletion or a restore can give an archived wallet a balance other than Rp 0. The app saves the change, activates the wallet again and tells the user | `wallets`, `record-history`, `trash` | Q-22 |
| 73 | On "Ubah dompet", the app refuses a balance date after the first record of the wallet. It shows the date of that record as the latest possible day | `wallets` | Q-23 |
| 74 | A user cannot change a saved adjustment. The user makes a new adjustment or deletes the old one | `record-history`, `wallets` | Q-24 |

The questions Q-1 to Q-24 are closed.

### Technical details of these decisions

- Equal names (67, 69, 70): the app removes the spaces at the edges and then compares without a difference between capital and small letters. "BCA" and " bca " are equal. A wallet or category in the archive also counts. The app does not compare a name with its own old name.
- Length of a name (71): the app counts the characters after it removes the spaces at the edges. It does not cut a long name. It shows a message.
- Order of favorites (67): the time of use changes when the user selects the name on the form or on the page "Favorit". A new favorite gets the time of its creation. A save of a record does not change it.
- Move of the opening balance (60): the app saves the record and the new opening balance in one write. For a transfer, it moves only the wallets with a later balance date.
- First record of a wallet (73): the app counts expenses, income, adjustments and the two sides of a transfer. It does not count a record in the trash.
- Restore of a record from before the balance date (73): a user can delete the first record, move the balance date and then restore the record. The restore moves the balance date back to the date of the record. The amount of the opening balance stays the same. The balance is thus the same as before the deletion (CAT-6).
- Activation by the app (72): the change of the record and the activation are one write. The wallet stays active until the user archives it again.

## Impact

- Code: `mobile/src/features`, `mobile/src/components`, `mobile/src/data`, `mobile/src/domain`, `mobile/src/hooks`, `mobile/src/i18n/id` and the route files in `mobile/src/app`. `tasks.md` gives the owner of each folder.
- Data: the tables of the first migration in `add-app-foundation`. The Tech Lead Manager compares them with these specs before the first tag.
- Dependencies: no new package, no service, no account and no purchase.
- Screens: the UI/UX Designer 2 made the screens of stage 1. A few texts and screens are not in the design. The specs give their behaviour with the mark "(screen in work)" or "(text in work)". `KRITERIA-TERIMA.md` in the product folder (`tahap-1`) has the list and the proposed texts.
- Tests: `KRITERIA-TERIMA.md` also has the steps, the example amounts and the phone tests for the Quality Assurance.
