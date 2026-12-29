# Proposal

## Why

After stages 1 and 2, a user can record money and have the same records on two phones, but cannot see how much money is left for a category. Stage 3 of the PRD ("Anggaran") gives one limit for each category, the amount that is left, warnings in the app, and a month that starts on the payday. It uses the records that the user already has.

## What Changes

- One limit for an expense category in a period, with the used part, the amount that is left, and a clear sign for an excess.
- "Salin dari bulan lalu" for the limits of the period before.
- "Hapus batas" for the current and the next period, with a confirmation.
- A move of a part of a limit to a category that is over its limit, for one period only.
- One warning at 80% and one at 100%, in the app only, and "Perlu ditindak" on Beranda.
- A start day of the month from 1 to 31, with a transition period that the app shows before the save.
- "Catat pengembalian dana" on an expense: the money comes back, the budget goes down, and it is not income.
- Sync of limits, moves, the start day, refunds and given warnings, with a question when two phones made different changes.
- **Changes of the behaviour of stages 1 and 2:** "Anggaran" and "Awal bulan" open the real pages, Beranda has "Perlu ditindak", "Keluar" goes down by a refund, and the month of Beranda, "Transaksi" and a wallet follows the start day (owner decision 144).
- **An app of stage 2 stops its sync** when another phone sends the first budget data. It asks for an update and keeps all its data.

## Capabilities

### New Capabilities

- `budgets`: limits, use, amount left, excess, split expenses, transfers, changed records, copy, empty page and the page of a category.
- `budget-moves`: the move of a limit to cover an excess.
- `budget-warnings`: the warnings at 80% and 100%, and "Perlu ditindak".
- `budget-period`: the start day, short months, the transition period, and the same month on all pages.
- `refunds`: money that came back for an expense.
- `budget-sync`: the same budgets on all phones, offline changes, the join, and an app that is too old.

### Modified Capabilities

- `home`: the month of the totals, refunds in "Keluar", and "Perlu ditindak" (base text in `add-money-records`).
- `app-navigation`: "Anggaran" and "Awal bulan" are real pages (base text in `add-account-and-sync`).
- `sync-consent`: one new requirement. The consent names the budgets.
- `local-data-safety`: one new requirement. The update keeps the data of stages 1 and 2.

The archive order is `add-money-records`, `add-account-and-sync`, `add-budgets`. The scenario "Open \"Pengaturan\" in stage 1" keeps its old title, because OpenSpec does not archive a change that removes a scenario title.

## PRD stage and codes

This change is row 3 of the table in PRD section 3 (line 458), with sections 2.2, 2.5, 4 and 7.

| Result in stage 3 | Codes |
|---|---|
| Complete | ANG-1 to ANG-12 |
| Complete for the budgets | R-2.1, R-2.2, R-2.3, R-4.1. The personal report uses the same periods in stage 6 |
| Tested again for the new data | SINK-1 to SINK-8, SINK-14, SINK-21 (only the restore of a backup), CAT-6, CAT-7, CAT-9 |
| One part only | UMUM-1: only the budgets that need attention. The nearest due date comes in stage 4. TGL-5: the report comes in stage 6. LAP-7: only the effect on the budget |
| Obeyed, not complete here | UMUM-2, UMUM-3, UMUM-5, UMUM-7, UANG-5, UANG-7, TGL-1, PRIV-1, PRIV-7, AKSES-1, AKSES-3, AKSES-4 |

### Where each code has its scenarios

| Code | Spec | Requirement | Scenarios with amounts (examples) |
|---|---|---|---|
| ANG-1 | `budgets` | A limit shows the used part and the amount that is left; The summary shows all limits of the period; A user can add a limit; The page of a category shows the records that use its budget | The example of the PRD; Four categories; Add a limit; Split, refund and transfer |
| ANG-2 | `budget-warnings`, `budget-sync` | Each threshold gives one warning in a period; A changed record can give a warning; A warning is not repeated on the other phone | Reach 80%; Reach 100% later; Go below 80% and reach it again; A known warning |
| ANG-3 | `budget-warnings` | One record that passes two thresholds gives one warning | Jump over the two thresholds; Back between the two thresholds |
| ANG-4 | `budgets` | An excess is clear and does not stop a record | Save an expense over the limit; Exactly at the limit |
| ANG-5 | `budgets` | A transfer and an adjustment do not use a budget | A transfer with a fee; A correction of a balance |
| ANG-6 | `budgets`, `budget-warnings`, `refunds` | A changed record updates the two budgets; A changed record can give a warning; A refund follows its expense | Another category; Another period |
| ANG-7 | `budgets`, `budget-period` | A changed limit does not change a past period; A user can copy the limits of the period before; The limits stay for the current period after a new start day | Change the limit of this month; Copy four limits |
| ANG-8 | `refunds`, `budget-sync`, `home` | All requirements of `refunds`; No refund is lost when two phones are offline; Beranda shows the balance and the totals of the month | A full example; A refund in the next month; Two refunds; The totals of the month |
| ANG-9 | `budgets`, `budget-sync` | A category has one limit in one period; The app keeps the two versions of a limit | Add a second limit; Two new limits for one category |
| ANG-10 | `budget-moves`, `budgets`, `budget-sync` | All requirements of `budget-moves`; A user can copy the limits of the period before; A move is complete or does not occur on each phone | Move from "Hiburan"; Exactly sufficient; Copy after a move; Two moves from different sources |
| ANG-11 | `budget-warnings`, `budget-sync` | A lower limit gives no 80% warning; "Perlu ditindak" shows the budgets that need attention; A warning is not repeated on the other phone | Move a limit; A later record; Reach 100% after the move; After the move from "Transportasi" |
| R-2.1 | `budget-period` | A period goes from start day to start day; A short month starts on its last day | The example of the PRD; Start day 31; Start day 30; Start day 29 in a normal year and a leap year |
| R-2.2 | `budget-period` | A new start day changes only the current and the later periods; The limits stay for the current period after a new start day; All pages use the same month | Past periods stay the same; A shorter period keeps the full limit; Beranda and "Transaksi" |
| R-2.3 | `budget-period`, `budget-sync` | The app shows the transition period before the save; A new start day changes only the current and the later periods; All phones use the same start day | From day 1 to day 25; Each day is in one period; Two different days |
| R-4.1 | `budgets`, `refunds` | Each part of a split expense uses its own budget; The user selects the category of a refund for a split expense | The example of the PRD; A refund for one part |
| SINK-1 to SINK-8, SINK-14 | `budget-sync` | All requirements | All phones and offline scenarios |
| CAT-9 | `local-data-safety`, `budget-sync` | The update to budgets keeps the data of stages 1 and 2; An app without budgets stops the sync safely | Update from stage 1; Update from stage 2 with unsent changes |

## Out of scope

| Part | Stage |
|---|---|
| A budget from a bill, "Dari tagihan", and the design screens 2.04 (01A, 08, 09, 10), with TAG-10, TAG-12, TAG-13 and the related owner decisions 1 to 14, 41 and 42 | 4 |
| A credit card bill without a budget (owner decision 13, TAG-15) | 4 |
| An installment that uses a budget, although only the interest is in the report (main flow 2 of PRD 2.2, second sentence) | 4 |
| On Beranda: overdue bills in "Perlu ditindak", the row of the week, "Akan datang", and the number on "Tagihan" | 4 |
| The page "Notifikasi" and notifications of the phone (TAG-5) | 4 |
| Personal report, comparison and trend with the same periods (LAP-1 to LAP-9) | 6 |
| Budgets and shared wallets (KEL-14) | 9 |
| Own thresholds in place of 80% and 100% | Not in the PRD. ANG-2 calls them "ambang bawaan" |
| Money that is left and goes to the next period | Not in the MVP (PRD line 164) |

The pages of stage 3 do not show these parts and have no empty place for them (UMUM-3). "Tagihan", "Laporan" and "Notifikasi" keep the simple page of the later stages. The sample totals of stage 3 are thus Rp 6.500.000, Rp 5.508.000, 85% and Rp 992.000, and not the Rp 7.605.000, Rp 6.128.000, 81% and Rp 1.477.000 of the design, which include bills.

## Questions for the owner

The owner answered on 29 December 2026 (owner decisions 144 to 147). The Tech Lead Manager decided Q-4. All answers are the recommendation of this table:

- Q-1: yes, on all pages (144).
- Q-2: 25 December, with the full limit in the two periods (145).
- Q-3: the user selects the part (146).
- Q-4: the real amount. This follows from ANG-8, and the owner can change it in the check of the MVP.
- Q-5: yes, with a confirmation, for the current and the next period (147, ANG-12). The requirement is "A user can delete a limit" in `budgets`.

| No. | Question | Recommendation | Result of the recommendation | Result of the other choice | Spec |
|---|---|---|---|---|---|
| Q-1 | Does the payday month also apply to "Masuk" and "Keluar" on Beranda and in a wallet, and to the month filter of "Transaksi"? | Yes, on all pages | "Keluar" on Beranda and the budgets use the same dates. The names of the months become dates, for example "25 Nov – 24 Des" | Calendar months on these pages: Beranda and "Anggaran" show different amounts for the same user, and the app must explain this | `budget-period`: All pages use the same month; `home` |
| Q-2 | On 26 December the user selects the start day 25. When does the new month start? | 25 December. The current month becomes two periods, 1 to 24 December and 25 December to 24 January, each with the full limit | The user sees the budget of the new salary immediately. Days that already passed go into the short period | 25 January. The current period then has 55 days with one limit, and the user waits one month | `budget-period`: A new start day changes only the current and the later periods |
| Q-3 | An expense is split into categories. Which budget goes down after a refund? | The user selects the part | The budget is correct for the thing that went back. It needs one more selection, only for a split expense | All parts in proportion: no selection, but a budget can go down for a thing that the user kept | `refunds`: The user selects the category of a refund for a split expense |
| Q-4 | A refund is more than the expenses of the category in this month. What does the budget show? | The real amount: limit Rp 500.000 and refund Rp 200.000 give "Sisa Rp 700.000" | The amounts stay correct after later expenses. "Sisa" can be more than the limit, and one sentence explains it | Stop at Rp 500.000: simpler to read, but Rp 200.000 of the refund does not help the budget | `refunds`: A refund can be more than the use of the period |
| Q-5 | Can a user take away a limit that was a mistake? The PRD and the design have only add and change | Yes, "Hapus batas" in "Ubah batas" with a confirmation, for the current and the next period | One small requirement and one screen come into this change. Records do not change | No: a wrong limit stays until the period ends, and the user can only make it larger | `budgets`: A user can delete a limit |

## Questions for the design step

`design.md` must answer these questions. This change does not change format 1.

| No. | Question | What the specs need |
|---|---|---|
| D-1 | Format 1 has a closed list of types: `wallet`, `category`, `record`, `favorite`, `phone`, `note` (decision 11 of `add-account-and-sync`). "A new type needs a new format number." The start day is now a local setting, and it is not in the sync | A format 2 or a different solution for a limit, a move, the start day, a refund and a given warning. An app of stage 2 answers with `format_new`, stops after this page and goes to `update_needed` |
| D-2 | Does the new app send the old types in format 1 or in format 2? | Format 1 for the old types, and format 2 only for the new ones. Thus an old app continues until the first budget data arrives (scenario "Only one phone has the new app"). After this, the old app receives nothing more before its update |
| D-3 | Should the app tell the user, before the first budget data goes out, that another phone needs an update? The server does not know the version of a phone | A decision only. The specs need the safe stop, not the notice |
| D-4 | A move changes two limits. With one item for each limit, the page can stop between the two. With one item for the full period, two changes of different categories make a question | No half move, and no question for different limits (the scenarios "A part of the data arrives" and "Different limits") |
| D-5 | How do two phones make the same item for the same category and period, and for the start day, without knowing each other? | One limit for a category in a period, and no question for equal values |
| D-6 | How does the start day store its history, and which key connects a limit to a period when a selection changes the periods? | All phones have the same periods, past periods stay, and each limit is in one period |
| D-7 | Is a given warning and a suppressed 80% warning (ANG-11) synced data or calculated? A question for a warning is not permitted | The requirement "A warning is not repeated on the other phone" |
| D-8 | Is a refund a new type or a new sort of record? `records.type` and `change_log.entity` permit only the current values, so the tables need a new migration (006 or later). A tagged migration does not change | A refund knows its expense and its part, and all old records and history stay |
| D-9 | How does the app calculate which refunds do not count, when two phones recorded too much, without a new change? | The same balances on all phones. The order of the server is known |

## Differences between the documents

The Tech Lead Manager accepted the treatment in the last column for all points on 29 December 2026. Point 2 is owner decision 144.

| No. | Difference | Where | Treatment |
|---|---|---|---|
| 1 | "Later transactions do not send the 80% warning" is an "assumption in the PRD" in the design, but the PRD marks it **[Owner]**, and the owner approved it | `design.md` line 272; `PRD.md` line 162; `KEPUTUSAN.md` line 189 (no. 117) | The PRD and the decision. The design text is old |
| 2 | The month is "bulan ini" for Beranda, but the payday month is only for "anggaran dan laporan pribadi". Stage 1 wrote the calendar month "in stage 1" | `PRD.md` lines 237 (UMUM-1) and 540 (TGL-5); `add-money-records/specs/home` | Question Q-1 |
| 3 | A refund has an owner decision, but no screen and no line in the list of screens | `PRD.md` line 159; `KEPUTUSAN.md` line 210 (no. 131); `DAFTAR-LAYAR.md` section 2; `screens.csv` lines 512 to 548 | The design team draws it (no. 129) |
| 4 | The warning is "dikirim" in the PRD and "Pengingat periode ini" with "Sudah dikirim sekali" in the design, but the stage has "peringatan di aplikasi". "Notifikasi" has only bills and shared wallets | `PRD.md` lines 154 and 458; `screens.csv` lines 15, 517 and 518 | Only in the app, without a permission. The moment of the warning is not drawn |
| 5 | The totals of the design include bills: Rp 7.605.000, 81% and Rp 1.477.000. "Keluar" on Beranda is Rp 5.628.000, with the interest of Rp 120.000 from an installment. "Dari tagihan" and the number on "Tagihan" are also in the images of 01 and 01C to 01N | `design.md` lines 268, 278 and 283 | Without bills: Rp 6.500.000, 85% and Rp 992.000, and "Keluar" Rp 5.508.000 |
| 6 | A category near its limit has no mark on "Anggaran", but it has "! Hampir habis" on its page | `design.md` line 273 | The percentage is in text, so AKSES-1 is correct. The two stay as they are |
| 7 | The empty page has "untuk bulan ini" in the figcraft file and in the prototype, but "untuk periode ini" in the image of the form | `fitur-1-3.figcraft`, frame 07; `prototype-html/index.html`; `form-tambah-anggaran.png` | "untuk bulan ini". TGL-5 says that "bulan" is this period |
| 8 | The name is "Awal bulan" in "Pengaturan" and in the field, but "Awal periode" for the page | `screens.csv` line 14; `DAFTAR-LAYAR.md` line 15 | "Awal bulan" for the row and for the title of the page |
| 9 | The older images say "Anda mengubah batas itu.", and the prototype says "Kamu" | `batas-pengingat-terang.png`; `prototype-html/index.html` | "Kamu" |
| 10 | The rule for two versions names records, wallets, categories and favorites, and not limits, moves, the start day or refunds | `PRD.md` line 264 (SINK-5); `KEPUTUSAN.md` line 225 (no. 141) | The same rule: the app asks. This agrees with "Aplikasi selalu bertanya" |
| 11 | The total of a day counts only expenses, but a refund makes "Keluar" smaller. The totals of the days can thus be more than "Keluar" of the month | `KEPUTUSAN.md` line 107 (no. 64); `PRD.md` line 159 | The total of a day stays as the owner decided. The total of the filter includes the refund |

KEPUTUSAN 13 is in the reading list of this task, but it is about a credit card bill and thus stage 4. KEPUTUSAN 44 and 48 agree with ANG-10 and ANG-11.

### Words "bulan" and "periode"

"Bulan" is the word for the setting and for a complete month of the user: "Awal bulan", "Salin dari bulan lalu", "untuk bulan ini". "Periode" is the word for a range of dates on a page: "hanya periode ini", "Periode peralihan". TGL-5 says that the two are the same time.

### Technical details that this change adds

These points follow from a rule or keep data safe. The Tech Lead Manager accepted them in the review of 29 December 2026.

- A new period has no limit until the user copies or adds one. This follows from main flow 4, from "Salin dari bulan lalu" in ANG-10 and from the empty page of the design.
- The user can prepare the next period, as in the HTML prototype. A past period cannot change its limits, but a changed old record changes its use.
- The thresholds start at exactly 80% and 100% ("Mencapai 80%" in the design).
- An added or copied limit that is already used for 80% gives no 80% warning, as a lowered limit. ANG-11 names only a moved and a lowered limit.
- A new start day gives no warning, and a shorter period keeps the full limit.
- The copy changes no limit that is already there. A limit that the user types after a move is the one for the copy.
- The move first selects the category with the largest amount left, and the button first covers the largest excess.
- A source that gives its full unused limit has a limit of Rp 0. The app then shows no percentage for an excess.
- The order in "Perlu ditindak" with the same percentage is the order of the categories in stage 1.
- A refund goes to the wallet of the expense, because decision 131 names only the amount and the date. For another wallet, the user can record a transfer.
- A refund goes to the trash with its expense, as the fee of a transfer (decision 61). A fee has no refund.
- The consent of an active sync stays valid after the update, because the app has only test users with sample data until the MVP (decision 126). Only the text of the page changes.

## Impact

- Code: new parts for budgets, warnings, periods and refunds in the phone app. Beranda, "Transaksi", the page of a wallet, "Detail transaksi", "Pengaturan", the trash, the consent and the pages for two versions change. The server does not need the content of the new data, but its tests need the new format.
- Data: at least one new migration after 005. An update from stage 1 or stage 2 must keep all data and the queue (CAT-9).
- Sync: the format of the locked data needs a decision (D-1). All phones of an account need the new app before they have the same data again.
- Screens: the design has the screens of groups 2.01 to 2.03 and 2.05 to 2.08 and the page for the start day. At the time of the proposal it did not have the refund, the moment of a warning, two versions of a limit or of the start day, an archived category with a limit, and an app without sufficient money to move. The UI/UX Designer 2 drew them (tasks 1.1 to 1.6), and the specs have their texts.
- Dependencies: no new package, service, permission or purchase is necessary.
- Tests: all scenarios use sample data. The amounts can go directly into tests. The sync scenarios need two databases and the real local server.
