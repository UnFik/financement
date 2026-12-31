# Proposal

## Why

After stage 4, a user knows the balances, the budgets and the bills, but not the total: what the user owns minus what the user owes. An installment also counts in full as an expense, although a part of it pays a debt. Stage 5 of the PRD ("Kekayaan") adds savings targets, debts, receivables and investments that the user records, and one total that the user can check down to its records.

## What Changes

- "Kekayaan pribadi": wallets plus receivables plus investments minus debts. A credit card is a debt, one time.
- Savings targets: the user marks a part of the money in a wallet. The money does not move.
- Debts and receivables with a remainder, payments and returns.
- An installment can have a debt. Each payment then has a principal, which decreases the debt, and an interest, which is the only expense.
- Investments with a value and a date from the user, a mark for an old value, and a purchase from a wallet.
- Sync of all these parts, the trash for 30 days, and an update that keeps the data of stages 1 to 4.
- **Changes of the behaviour of stages 1 to 4:** "Keluar" and the total of a day count only the interest of a payment with a debt. The budget still uses the full amount. The row "Kekayaan pribadi" on "Dompet" opens the real page. A wallet with money for a target cannot go to the archive.
- **An app of stage 2, 3 or 4 stops its sync** when another phone sends the first item of this stage. It asks for an update and keeps all its data.

The name of the change is `add-net-worth` and not `add-debts`. The PRD calls the stage "Kekayaan", and three of its eight codes are about targets and investments (KAY-3, KAY-6, KAY-7).

## Capabilities

### New Capabilities

- `net-worth`: the total, its parts, the bar, the way to each source, the entrance and the rules for access.
- `savings-targets`: targets, money that is set aside, the free money of a wallet and the warnings.
- `debts`: debts and receivables, the lists, a return and a correction.
- `debt-payments`: the connection of an installment, the principal and the interest, and a payment above the remainder.
- `investments`: values with a date, the old value, a new value and a purchase.
- `net-worth-sync`: equal data on all phones, versions, old apps, the server and the join.

### Modified Capabilities

- `installments`: the full amount in "Keluar" is only for an installment without a debt (base text in `add-bills`).
- `home`: "Keluar" counts only the interest of a debt payment (base text in `add-budgets`).
- `record-history`: the total of a day has the same rule (base text in `add-money-records`).
- `app-navigation`: "Kekayaan pribadi" is a real page (base text in `add-bills`).
- `trash`: two new requirements. Items of this stage go to the trash.
- `sync-consent`: one new requirement. The consent names these parts.
- `local-data-safety`: one new requirement. The update keeps the data of stages 1 to 4.

The archive order is `add-money-records`, `add-account-and-sync`, `add-budgets`, `add-bills`, `add-net-worth`. All old scenario titles stay, because OpenSpec does not archive a change that removes a scenario title. Thus "\"Keluar\" in stage 4" keeps its old title and is now about an installment without a debt.

## PRD stage and codes

This change is the row "5. Kekayaan" of the table in PRD section 3 (line 461), with section 2.4 (lines 206 to 232). The MVP is Android only (PRD 3.1).

| Result in stage 5 | Codes |
|---|---|
| Complete | KAY-1 to KAY-8 |
| Complete with this change | TAG-13: "Keluar" counts only the interest of an installment with a debt. The page "Laporan" itself is stage 6 |
| Tested again for the new data | SINK-1, SINK-2, SINK-4 to SINK-7, SINK-14, AMAN-2, CAT-5, CAT-6, CAT-9, CAT-10 |
| Obeyed, not complete here | UMUM-3, UMUM-5, UMUM-7, TGL-1, PRIV-1, PRIV-7, AKSES-1, AKSES-3, AKSES-5 to AKSES-7 |
| A different stage | KEL-14: stage 9, because there is no shared wallet now. The formula already excludes it. LAP-2: stage 6, the report shows the principal in its own row |

### Where each code has its scenarios

The number counts the scenarios of the requirements in the row. One scenario can be in more than one row.

| Code | Spec | Requirement | Scenarios |
|---|---|---|---|
| KAY-1 | `net-worth`, `debts` | The net worth is one total; Each number opens its source; A user can record a debt or a receivable | 9: All parts; Only wallets; More debts than assets; A deleted record and its restore; … |
| KAY-2 | `net-worth`, `savings-targets` | Money for a target counts one time; Money that is set aside stays in the wallet | 3: The example of the PRD; Set money aside; Select the wallet |
| KAY-3 | `savings-targets`, `net-worth-sync` | The app refuses more than the free money of the wallet; A balance below the money that is set aside gives a warning; Two offline entries for targets both stay | 6: More than the balance; Two targets in one wallet; All the free money; Spend the money of a target; … |
| KAY-4 | `debt-payments`, `home`, `record-history` | Only the interest is an expense; The user can change the parts of one payment; Beranda shows the balance and the totals of the month; The total of a day counts its expenses | 16: The example of the PRD; The budget and "Keluar"; The payment is in a different period; The official bill has other parts; … |
| KAY-5 | `debt-payments`, `net-worth`, `debts` | An installment with a debt is one debt; A credit card is a debt one time; The list shows debts and receivables apart | 5: Nine open installments; Pay the card; Pay too much; Two debts and two receivables; … |
| KAY-6 | `investments` | Each value has its date, and an old value has a mark | 2: One old value; Day 30 and day 31 |
| KAY-7 | `investments` | Buying an investment moves assets; A new value is not income | 6: Buy a new investment; Buy more; Delete the purchase; A higher value; … |
| KAY-8 | `debt-payments`, `net-worth-sync` | More than the remainder needs a confirmation; Two offline payments do not make a debt negative | 6: The question; Confirm the excess; Change the amount; Two payments to one debt; … |
| PRD 2.4, main flow | `savings-targets`, `debts`, `debt-payments`, `investments` | A user can make a target; The target shows its history; The page of a debt shows its progress and its history; A returned receivable is not income; A user can connect an installment to a debt; A user can pay a debt without an installment; A user can record an investment | 16: Make "Laptop"; No amount or no name; Two entries; A wrong entry; … |
| PRD 2.4, line 232; TAG-13 | `installments`, `debt-payments` | An installment uses its budget with the full amount; Payments from before the connection do not change | 4: The full amount in the budget; "Keluar" in stage 4; "Keluar" with a debt; Three old payments |
| UMUM-3, UMUM-7 | `net-worth`, `app-navigation` | "Dompet" opens the net worth; The entrances of later stages open one simple page | 11: Open the page; Four empty lists; Open a part from the menu; Open a part from "Pengaturan"; … |
| CAT-5, PRD 4.4 | `debts`, `debt-payments` | A user can correct a debt or a receivable; A payment and its debt stay equal | 3: The official letter has a different amount; Delete and restore; The app stops during the payment |
| CAT-6 | `trash` | Items of the net worth go to the trash; A restore of an item gives the same net worth | 6: Delete a debt; Delete a debt with an installment; Delete a target; Restore "Budi"; … |
| CAT-9 | `local-data-safety`, `net-worth-sync` | The update to the net worth keeps the data of stages 1 to 4; An app without the net worth stops the sync safely | 6: Update from stage 4; Update with unsent changes; Update from stage 1; The change of the storage stops; … |
| SINK-1, SINK-2, SINK-4 | `net-worth-sync` | The net worth is equal on all phones | 3: All parts; A repeated send; Works without internet |
| SINK-5, SINK-6 | `net-worth-sync` | Different changes of one item ask the user | 5: Two remainders; Two debts for one bill; A deletion and a payment; Two values on different dates; … |
| SINK-7 | `net-worth-sync` | A join keeps the net worth of the two sides | 1: Two debts with one name |
| SINK-14, AMAN-2 | `net-worth-sync` | The server cannot read or give away the net worth | 2: Look at the server; A different account |
| PRIV-7 | `sync-consent` | The consent includes the net worth | 2: Read the consent; Refuse the consent |
| AKSES-1, AKSES-3, AKSES-5, AKSES-7 | `net-worth` | The pages of the net worth obey the rules for access; The bar shows what the user owns | 4: The largest text; A screen reader; Three parts; A wallet total below zero |
| Decision 58 | `savings-targets` | A wallet with money for a target cannot go to the archive | 1: Archive "Tunai" |

## Out of scope

| Part | Reason |
|---|---|
| The money of a new debt or receivable goes into or out of a wallet | Not in the PRD. Question T-3. A yes adds one requirement to `debts` |
| The sale of an investment | KAY-7 names only the purchase. Question T-8. A yes adds one requirement to `investments` |
| The report and "Pokok utang" in its own row (LAP-2) | Stage 6 |
| Shared wallets next to the net worth (KEL-14), and shared debts, targets or investments | Stage 9, and not in the PRD |
| A calculation of an interest from a rate, a payment plan, or a comparison of loans | Not in the PRD. The user types the amounts of the official bill |
| Prices from the internet, and advice about investments | Not in the PRD (KAY-6) |
| A target date, a history chart, and an automatic amount for a target | The design forbids the first two (`design.md` lines 373 and 374). The PRD has none of them |
| A reminder for a debt without an installment, or for a receivable | Not in the PRD. Only a bill has a reminder |
| A house, a car or another asset without a market | The formula of KAY-1 has no such part |

## Questions for the owner

The questions are in Indonesian because they are for the owner. The Tech Lead Manager asks them. The specs use the recommendation of T-1, T-2 and T-4 to T-7. For T-3 and T-8 the specs have nothing, because a yes is an addition to the PRD.

| No. | Pertanyaan | Saran | Pilihan lain | Spec |
|---|---|---|---|---|
| T-1 | Dari mana aplikasi tahu pokok dan bunga cicilan Rp620.000? | Diisi sekali saat dihubungkan (pokok Rp500.000, bunga Rp120.000), bisa diubah di tiap pembayaran | Diisi ulang di tiap pembayaran | `debt-payments` |
| T-2 | Tiga cicilan lama sudah tercatat penuh Rp620.000. Setelah dihubungkan dengan utang, apakah ikut dipisah? | Tidak. Hanya pembayaran berikutnya | Ikut dipisah; aplikasi bertanya | `debt-payments` |
| T-3 | Meminjamkan Rp5.000.000 ke Dina: apakah saldo dompet ikut berkurang saat dicatat? | Bisa pilih dompet, atau "tanpa dompet" untuk utang lama | Tidak pernah | belum ada |
| T-4 | Saldo Tunai Rp1.450.000, mau menyisihkan Rp1.500.000. Ditolak atau boleh? | Ditolak, dengan penjelasan | Boleh setelah peringatan | `savings-targets` |
| T-5 | Sisa utang Rp450.000, pokok yang dibayar Rp500.000. Kelebihan Rp50.000 dihitung apa? | Pengeluaran | Piutang; tidak boleh disimpan | `debt-payments` |
| T-6 | Setelah berapa lama nilai investasi ditandai "Nilai lama"? | Lebih dari 30 hari | 7 hari; 90 hari | `investments` |
| T-7 | Utang, target atau investasi yang salah dibuat boleh dihapus? | Boleh, masuk Tempat sampah 30 hari. Pembayaran lama tetap | Hanya diselesaikan | `trash` |
| T-8 | Emas dijual Rp41.000.000. Perlu tombol jual? | Ya, uang masuk dompet dan bukan pemasukan | Tidak di MVP | belum ada |

## Decisions for the Tech Lead Manager

The sources have no complete answer, but the owner does not need to decide. The Tech Lead Manager accepted each recommendation on 31 December 2026. The specs use them.

| No. | Question | Recommendation | Spec |
|---|---|---|---|
| L-1 | Does "Keluar" on Beranda count only the interest, or only the report? | "Keluar" too. KAY-4 says that only the interest is an expense, and decision 149 divides the two from stage 5 | `home`, `record-history` |
| L-2 | What does the page of a wallet show as "Keluar"? | The full amount, because the page explains the balance. The spec `wallets` does not change | none |
| L-3 | An overpaid card has money of the user. Where is it in the total? | In the receivables. If not, a payment of Rp 550.000 for Rp 500.000 makes the net worth Rp 50.000 lower | `net-worth` |
| L-4 | Which bills can have a debt? | Only a bill with "Jumlah pembayaran". One bill and one debt | `debt-payments` |
| L-5 | How is a partial payment divided? | First the open interest, then the principal. There is no rounding, and the user can change it | `debt-payments` |
| L-6 | Can the user remove a connection? | Yes, as a correction. Old payments stay | `debt-payments` |
| L-7 | Is the limit for KAY-3 the balance, or the balance minus the other targets? | Minus the other targets. If not, two targets can use the same money | `savings-targets` |
| L-8 | How does the user take money back from a target? | Change or delete the entry. No new action | `savings-targets` |
| L-9 | A wallet with money for a target goes to the archive | The app refuses it | `savings-targets` |
| L-10 | Can a return be more than the receivable? | No. An addition from the borrower is an ordinary income | `debts` |
| L-11 | The due date of a receivable is only in the design | Keep it as an optional date without a reminder | `debts` |
| L-12 | Does a purchase make an old value new? | No. The user did not check the value of the older part | `investments` |
| L-13 | The interest of a debt without an installment has no budget | The user selects a category when the interest is above Rp 0 | `debt-payments` |
| L-14 | Are the shares whole numbers? | Yes, as on "Dompet" | `net-worth` |
| L-15 | Two values for one investment from two phones | The later date counts. Only the same date gives a question | `net-worth-sync` |

## Questions for the design step

`design.md` answers these questions later. This change does not change formats 1, 2 and 3.

| No. | Question | What the specs need |
|---|---|---|
| D-1 | A new format number (4) for the new types, or a different solution? | An old app stops after the first new item, and not before |
| D-2 | Which types are there, and what is the id of each? `design.md` of `add-bills` (decision 13) plans an item with the id of the bill and the id of the debt | One connection for one bill when two phones connect offline. `bill` gets no new field |
| D-3 | Where are the principal, the interest and the confirmed excess? A new field in `record` or `payment` is lost when an old app sends the item again | The parts and the record arrive together, and their sum is the amount |
| D-4 | Which type of record is a payment without an installment, a purchase or a return? The list of types of stage 1 has none | No effect on "Masuk", "Keluar" or a budget, except the interest and the excess |
| D-5 | How do the sums of stages 1 to 4 get the amount that is an expense? The budget uses the full amount | Each reader of "Keluar" gives the same number, and the speed with 5,000 records stays |
| D-6 | How is the remainder calculated from the start amount, the corrections and the payments, in each order of arrival? | The remainder is not sent and is equal on all phones |
| D-7 | A payment has a date before the date of the remainder, or before the last correction. Does it count? | No payment counts two times, and the page explains the number |
| D-8 | How do the rules for payments of `bill-sync` and of the debt work together? | One payment counts for the bill and for the debt, or for none. One question |
| D-9 | A confirmed excess on one phone and a second payment on the other phone | The remainder is Rp 0, and no money is lost silently |
| D-10 | The user changes the amount of a payment in "Transaksi". Which part changes? | The user sees the two parts before the save |
| D-11 | A refund of a payment with a debt (stage 3) | "Keluar" does not go down by more than the part that was an expense |
| D-12 | How is the value calculated from the last value and the purchases after it, also with old dates? | A purchase counts one time, before and after a new value |
| D-13 | How do items that are not records go to the trash and out of it after 30 days, on two phones? | The scenarios of `trash`, and no return of a removed item |
| D-14 | What stays with a payment when its debt is removed after 30 days? | The interest and the principal stay, and "Keluar" does not change |
| D-15 | Which migration comes after the last one of stage 4? | No change of a migration that a version already has. All data stays |
| D-16 | A wallet, a debt or a bill has a different id after a join. Which connections must follow? | No connection to a missing item |
| D-17 | Which day decides the 30 days of an old value? | The local day of the phone. No change is sent for it |

## Differences between the documents

The last column tells what the specs use until the Tech Lead Manager or the owner decides.

| No. | Difference | Where | Used in the specs |
|---|---|---|---|
| 1 | The assignment calls stage 5 "Utang". The PRD calls it "Kekayaan" and adds targets and investments | `PRD.md` line 461 | The PRD |
| 2 | TAG-13 says that the report counts only the interest. An installment without its debt counts in full. Stage 4 counts each installment in full | `PRD.md` lines 196, 226 and 232; decision 149; `installments` in `add-bills` | With a debt only the interest, without a debt the full amount |
| 3 | Beranda shows "Keluar" Rp 6.128.000, "Laporan" shows Rp 5.628.000 | `design.md` line 294; `figcraft/tahap-4/LAYAR-TAHAP-4.md` line 364 | With a debt from before the payment, the two are Rp 5.628.000. Beranda needs a new picture |
| 4 | The page "Utang motor" shows the principal of three old installments. Decision 13 of `add-bills` keeps old payments in full until an answer | `screens.csv`, row 4.03, frame 07; `design.md` of `add-bills`, decision 13 | Old payments do not change (T-2). The picture is correct only when the connection came first |
| 5 | KAY-3 permits more than the balance with a clear warning. The screen has only "Ubah jumlah" | `PRD.md` line 225; `screens.csv`, row 4.02, frame 05 | The app refuses it (T-4) |
| 6 | KAY-8 permits more than the remainder after a confirmation. A payment of a bill cannot be more than its open amount | `PRD.md` line 230; L-3 and `bill-payments` in `add-bills` | The two: the payment is at most the open amount of the bill, and only its principal can be more than the debt |
| 7 | KAY-4 has Rp 450.000 and Rp 50.000. The screens have Rp 500.000 and Rp 120.000, and frame 10 has an interest of Rp 50.000 for the same motor | `PRD.md` lines 196 and 226; `screens.csv`, row 4.04, frames 09 and 10 | The amounts of each source in their own scenario |
| 8 | A bill cannot be deleted. CAT-6 names only "transaksi" for the trash, and no document names debts, targets or investments | Decision 154; `PRD.md` line 128 | They go to the trash (T-7) |
| 9 | The net worth shows 18,5% and 3,5%. "Dompet" shows whole numbers | `redesign-kekayaan.png`, frame 01; `wallets` in `add-money-records` | Whole numbers: 18%, 4% and 78% (L-14) |
| 10 | A receivable has a due date only in the design | `screens.csv`, row 4.03, frames 06 and 08; `PRD.md` line 215 | An optional date, no reminder (L-11) |
| 11 | KAY-6 asks for a mark for an old value but gives no number of days | `PRD.md` line 228; `design.md` line 375 | 30 days (T-6) |
| 12 | KAY-1 has no place for an overpaid card | `PRD.md` lines 223 and 227; decision 99 | A receivable (L-3) |
| 13 | A text of the design says "Laporan hanya menghitung bunga", but "Laporan" is stage 6 | `prototype-html/forms.html` line 37; `PRD.md` line 327 | The page names "Keluar". The text is in work |
| 14 | The PRD says "Total kekayaan". The design says "Kekayaan bersih" for the amount and "Kekayaan pribadi" for the page | `PRD.md` line 223; `redesign-kekayaan.png`, frame 01 | The texts of the design |

### Screens and texts that are missing

- The forms to add and change a debt, a receivable and an investment, and to change a target.
- The connection of an installment with its principal and its interest, the text about old payments, and the removal of the connection.
- The payment of a debt without an installment, the return of a receivable, and the result after a confirmed excess.
- The purchase of an investment, and its row in "Transaksi".
- A balance below the money that is set aside, a reached target, a changed entry, and a refused archive of a wallet.
- A net worth below zero, a page without a bar, an overpaid card in "Piutang", and a finished debt.
- The deletion, the row in "Tempat sampah" and the restore for each item.
- The questions for two versions, two payments, and a deletion against a change; the text of the consent.
- Beranda with "Keluar" Rp 5.628.000, and all new pages with 200% text and in dark.

## Impact

- Code: new parts for targets, debts, connections and investments in the phone app. "Dompet", "Transaksi", Beranda, the payment and the page of an installment, the trash, the consent and the pages for two versions change.
- Records of stage 1: a payment with a debt is an expense only in part. Each sum of expenses must use the same rule.
- Bills of stage 4: the bill, its schedule, its budget and its reminder do not change. A deleted, restored or changed payment also changes the debt.
- Sync: new types after format 3 (D-1). All phones of an account need the new app before they have the same data again.
- Server: it does not need the content. Its tests need the new format, a search for readable data, and requests of a different account.
- Data: at least one new migration after the last one of stage 4. An update from stages 1 to 4 must keep all data and the queue (CAT-9).
- Dependencies: no new package is necessary for these specs.
- Tests: sample data only, with a controlled clock.
