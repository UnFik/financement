# Proposal

## Why

After stage 3, a user knows how much money is left for a category, but must remember each bill. Stage 4 of the PRD ("Tagihan") shows what is late and what comes next, reminds the user on the phone, and records a payment one time in the correct budget. A salary and a regular transfer wait for a confirmation, so the user does not type them again.

## What Changes

- Bills: one time, monthly or yearly, with a fixed or a changing amount, and "Belum dibayar", "Terlambat" and "Akan jatuh tempo".
- "Sudah dibayar" makes one record for one due date. A payment can be partial, and the user can take it back.
- Installments with a number of payments that stop after the last one.
- A bill makes its own budget or goes into an existing one. The payment counts in the budget period of its due date.
- One reminder for each bill at about 09.00 local time, without an amount on the locked screen.
- "Transaksi rutin": an income or a transfer waits for a confirmation in each period.
- Sync of all these parts, with a question when two phones made different changes.
- **Changes of the behaviour of stages 1 to 3:** "Tagihan", "Transaksi rutin" and "Notifikasi" open the real pages. Beranda has late bills, the row of the week and "Akan datang". A limit can have a part from bills. "Salin dari bulan lalu" copies only the limits of the user. A paid bill at 100% gives no budget warning.
- **An app of stage 2 or 3 stops its sync** when another phone sends the first bill or schedule. It asks for an update and keeps all its data.

## Capabilities

### New Capabilities

- `bills`: add, list, late state, skip, change with a scope, stop, Beranda and the number in the menu.
- `bill-schedule`: one time, monthly, yearly, short months, leap years and time zones.
- `bill-payments`: one payment for one due date, partial payment, take back, trash, credit card bill and history.
- `installments`: the number of payments, the stop and the full amount.
- `bill-budgets`: the budget of a bill, the limit, the due period, the estimate and the automatic archive.
- `bill-reminders`: the five choices, the time, the locked screen, the permission and the page "Notifikasi".
- `recurring-records`: schedules for an income or a transfer, with a confirmation.
- `bill-sync`: equal bills on all phones, double payments, versions, old apps and the join.

### Modified Capabilities

- `app-navigation`: three entrances are real pages, and "Pengaturan" shows two new states (base text in `add-budgets`).
- `home`: Beranda has the bills (base text in `add-budgets`).
- `budgets`: the used amount, the copy, the page of a category and the empty page know bills (base text in `add-budgets`).
- `budget-warnings`: late bills come first, and a budget with only bills gives no warning at 100% (base text in `add-budgets`).
- `sync-consent`: one new requirement. The consent names the bills.
- `local-data-safety`: one new requirement. The update keeps the data of stages 1 to 3.

The archive order is `add-money-records`, `add-account-and-sync`, `add-budgets`, `add-bills`. All old scenario titles stay, because OpenSpec does not archive a change that removes a scenario title. Thus "Open \"Pengaturan\" in stage 1" and "The page of stage 3 has no bill" keep their old titles.

## PRD stage and codes

This change is the row "4. Tagihan" of the table in PRD section 3 (line 460), with sections 2.3, 2.5, 2.6, 4, 5.5 and 7. The MVP is Android only (PRD 3.1, decision 127).

| Result in stage 4 | Codes |
|---|---|
| Complete | TAG-1 to TAG-12, TAG-14 to TAG-21, R-1.1, R-1.2, TGL-2, TGL-3, TGL-4, TGL-6 |
| One part only | TAG-13: the full amount in the budget. The report with only the interest needs a debt of stage 5 or the answer to T-1 |
| Complete with this change | UMUM-1: the nearest due date |
| Tested again for the new data | SINK-1, SINK-2, SINK-4 to SINK-7, SINK-14, CAT-6, CAT-9, CAT-10, ANG-1, ANG-2, ANG-7, ANG-10, R-2.2, R-2.3 |
| Obeyed, not complete here | UMUM-3, UMUM-5, UMUM-7, TGL-1, TGL-5, PRIV-1, PRIV-7, AKSES-1, AKSES-3, AKSES-5 |

The stage is complete only after a test on a real Android phone. The PRD asks for it in the row of the stage and in section 2.3.

### Where each code has its scenarios

The number counts the scenarios of the requirements in the row. One scenario can be in more than one row.

| Code | Spec | Requirement | Scenarios |
|---|---|---|---|
| TAG-1 | `bill-schedule` | A monthly bill uses the last day of a short month | 3: Day 31; Day 29 and day 30; … |
| TAG-2 | `bill-payments`, `bill-sync` | A payment makes one record for one due date; Two offline payments of one due date do not count two times | 8: Pay "Listrik"; Two fast taps; The same bill; Select one; … |
| TAG-3 | `bill-payments` | A user can take a payment back; A payment in "Transaksi" and the bill stay equal | 7: Take "Listrik" back; One of two parts; Delete and restore; The due date is paid again; … |
| TAG-4 | `bills`, `bill-schedule` | A bill stays late until the user pays or skips it; A user can skip one due date; The next date comes after a payment or a skip | 9: The due date itself; The detail of a late bill; Skip "Listrik"; The limit after the skip; … |
| TAG-5 | `bill-reminders` | The app works without the permission for notifications | 4: Refuse the permission; The first question; … |
| TAG-6 | `bills` | A change of a repeated bill asks for its scope | 4: Only this period; This period and later; … |
| TAG-7 | `installments` | An installment stops after its last payment | 4: Installment 4 of 12; Pay installment 4; … |
| TAG-8 | `bill-payments` | A partial payment shows the amount that is left | 4: Pay Rp 300.000 of Rp 620.000; Pay the rest; … |
| TAG-9 | `bill-reminders` | The locked screen shows no amount | 2: A locked phone; Tap the reminder |
| TAG-10 | `bills`, `bill-budgets` | A user can add a bill; A new bill makes its own budget | 7: Add a monthly bill; Only a monthly bill has a number of payments; The example of the PRD; A yearly bill; … |
| TAG-11 | `bill-budgets` | A budget with only bills has the sum of its bills as its limit; The app asks when the budget already has a limit | 5: Two bills in one budget; One bill changes; Add to the limit; Keep the limit; … |
| TAG-12 | `bill-budgets` | An unpaid bill is not used money | 3: One paid and one unpaid bill; Pay the unpaid bill; … |
| TAG-13 | `installments` | An installment uses its budget with the full amount | 2: The full amount in the budget; "Keluar" in stage 4 |
| TAG-14 | `bill-budgets` | A new bill makes its own budget | 3: The example of the PRD; A yearly bill; … |
| TAG-15 | `bill-payments` | The payment of a credit card bill is a transfer | 2: Pay the card; No budget |
| TAG-16 | `bills` | A user can stop a bill | 3: Stop "Listrik"; The budget and the history stay; … |
| TAG-17 | `bill-budgets` | A payment counts in the period of the due date | 3: Pay before the period starts; The confirmation tells the period; … |
| TAG-18 | `bills`, `bill-payments`, `bill-budgets` | The amount is fixed or changes; A payment of a changing bill asks for the amount; A changing bill has an estimated limit | 10: Select "Berubah" with an estimate; Select "Berubah" without an estimate; A higher amount; The first amount; … |
| TAG-19 | `bill-schedule` | A user can select one of three schedules; A yearly bill of 29 February uses 28 February in a normal year | 5: The three choices; A one-time bill; 29 February; A vehicle tax; … |
| TAG-20 | `bill-budgets` | The budget of a one-time bill archives itself | 5: "Servis motor" is paid in time; Paid after the period; … |
| TAG-21 | `bill-reminders` | Each bill has one reminder with five choices; A one-time bill has no reminder in the past | 6: The default; The examples in the panel; Due in two days; Due today, after 09.00; … |
| R-1.1 | `recurring-records`, `bill-sync` | A regular record waits for a confirmation; One period of a regular record is recorded once on two phones | 7: The salary comes; Confirm the salary; The same salary; The period appears on the two phones; … |
| R-1.2 | `recurring-records` | All periods wait after a long time | 3: Two periods; Confirm one of the two; … |
| TGL-2, TGL-6 | `bill-schedule` | A due date is a date without a time | 3: A different time zone; The local date decides; … |
| TGL-3 | `bill-reminders` | The reminder comes at about 09.00 local time | 4: The app is closed; After a restart; … |
| TGL-4 | `bills` | A bill stays late until the user pays or skips it | 4: The due date itself; The detail of a late bill; … |
| UMUM-1 | `bills`, `budget-warnings`, `home` | Beranda shows the nearest due dates; "Perlu ditindak" shows the budgets that need attention; Beranda does not show the parts of later stages | 12: Two bills come; A late bill is not in "Akan datang"; Two categories; After the move from "Transportasi"; … |
| R-2.2, R-2.3 | `bill-budgets` | A new start day keeps each bill in one period | 1: From day 1 to day 25 |
| SINK-1, SINK-2, SINK-4 | `bill-sync` | The bills are equal on all phones | 4: All parts; A repeated send; … |
| SINK-5, SINK-6 | `bill-sync` | Different changes of one bill ask the user | 3: Two amounts; Pay and skip; … |
| SINK-7 | `bill-sync` | A join makes no bill double or lost | 1: Two bills with one name |
| SINK-14 | `bill-sync` | The server cannot read the bills | 1: Look at the server |
| CAT-9 | `local-data-safety`, `bill-sync` | The update to bills keeps the data of stages 1 to 3; An app without bills stops the sync safely | 7: Update from stage 3; Update with unsent changes; Only one phone has the new app; The first bill; … |
| PRIV-7 | `sync-consent` | The consent includes the bills | 2: Read the consent; Refuse the consent |
| AKSES-1, AKSES-3 | `bills` | A state of a bill is readable without colour | 2: Late in grayscale; The largest text |
| AKSES-5 | `bills` | The menu shows the number of late bills | 2: One late bill; No late bill and many late bills |

## Out of scope

| Part | Stage |
|---|---|
| Debts, and the principal and interest of an installment that is connected to a debt (KAY-4, KAY-5) | 5 |
| The report, "Masuk laporan", and the text "Laporan hanya menghitung bunga…" of design screen 10 in group 2.04 | 5 and 6, see T-1 |
| Bills in a shared wallet, and the row "Belanja Rumah" on "Notifikasi" | 9 |
| iPhone reminders | After the MVP. The PRD says that their accuracy is not examined |
| The app pays a bill or reads a bank account | Not in the PRD. The user pays outside the app |
| R-5, the money that is left after coming bills, and R-6, a reminder to record | Postponed by the owner (PRD line 717) |
| More than one reminder for a bill, an own reminder time, a repeated reminder for a late bill | Not in the PRD (TAG-21, TGL-3) |
| Weekly or other schedules | Not in the PRD (TAG-19) |
| A reminder for "Transaksi rutin" | Not in the PRD |

## Questions for the owner

Only the owner can answer these questions. The texts are in Indonesian because they go to the owner. The specs use the last column until the answer.

| No. | Pertanyaan | Pilihan | Saran dan alasan | Dipakai sampai dijawab |
|---|---|---|---|---|
| T-1 | Cicilan motor Rp620.000 berisi pokok Rp500.000 dan bunga Rp120.000. Fitur Utang baru ada di tahap 5. Di tahap 4, berapa yang dihitung sebagai uang keluar? | A. Rp620.000 penuh dulu, dipisah mulai tahap 5. B. Kolom pokok dan bunga yang boleh dilewati sudah ada di tahap 4. C. Kolom itu wajib diisi | A. PRD sendiri bilang cicilan tanpa catatan utang dihitung penuh. Kalau pokok dipisah sekarang, belum ada utang yang berkurang | A |
| T-2 | Tagihan yang sudah lunas membuat posnya terpakai 100%. Perlu muncul peringatan anggaran? | A. Tidak, bila pos itu hanya berisi tagihan dan tidak lebih dari batasnya. B. Ya, sama seperti kategori lain | A. Membayar tepat sesuai tagihan itu hasil yang baik. Kalau tidak, setiap tagihan lunas masuk "Perlu ditindak" | A |
| T-3 | Kalau tagihan bulan ini dilewati, batas anggarannya bagaimana? | A. Batas dari tagihan itu hilang untuk periode ini saja. B. Batas tetap, jadi uangnya terlihat sebagai sisa | A. Tidak ada yang akan dibayar, jadi sisa anggaran tidak terlihat lebih besar dari sebenarnya | A |
| T-4 | Transaksi rutin boleh untuk jenis apa saja? | A. Pemasukan dan transfer. B. Pemasukan, transfer, dan pengeluaran | A. PRD menyebut gaji dan transfer rutin. Pengeluaran rutin sudah punya Tagihan | A |
| T-5 | Gaji bulan ini tidak masuk, atau jumlahnya beda. Apa yang bisa dilakukan? | A. Bisa ubah jumlah saat konfirmasi, bisa lewati periode itu, dan bisa hentikan jadwal. B. Hanya konfirmasi. Jumlah diubah lewat catatannya sesudah itu | A. Tanpa "lewati" dan "hentikan", periode yang tidak terjadi menunggu selamanya. Ini tambahan kecil di luar PRD, jadi perlu izin | B |
| T-6 | Tagihan yang salah dibuat boleh dihapus? PRD hanya punya "Hentikan" | A. Tidak. Pakai "Lewati periode ini", lalu "Hentikan tagihan". B. Ya, hanya bila belum ada pembayaran. C. Ya, selalu | A untuk MVP. Hasilnya hampir sama, dan riwayat tidak bisa hilang | A |

## Questions for the Tech Lead Manager

The sources have no complete answer, but the owner does not need to decide. The specs use the recommendation.

| No. | Question | Recommendation in the specs | Spec |
|---|---|---|---|
| L-1 | Which date does a payment have? The panel has no date | Today. The user can change the date of the record later | `bill-payments` |
| L-2 | Can a bill be paid without a record? The PRD says "menawarkan" and "paling banyak satu transaksi", the design has only "Catat pembayaran" and "Batal" | No. A payment always has a record | `bill-payments` |
| L-3 | Can a payment be more than the amount of a fixed bill? | No. The user first changes the bill with "Periode ini saja" | `bill-payments` |
| L-4 | What is a restore of a payment when the due date is paid again? | The app refuses the restore | `bill-payments` |
| L-5 | Which due dates are in "Akan jatuh tempo"? | The next date after a payment or a skip, and each date from the first day of its budget period | `bill-schedule` |
| L-6 | How far does "Akan datang" on Beranda go? | To the end of the next budget period | `bills` |
| L-7 | Does the answer "Tambah batas" or "Tetap" stay for later periods? | Yes. A period without a limit of the user has the sum of the bills | `bill-budgets` |
| L-8 | What is copied from a budget with bills? | Only the limit of the user. If not, a bill counts two times | `budgets` |
| L-9 | Can the unpaid money of a bill cover an excess of another category? | No | `bill-budgets` |
| L-10 | What if two phones pay the same bill offline? | One counts, the two stay visible, and the app asks (from decision 141) | `bill-sync` |
| L-11 | When does the app ask for the notification permission? | After the save of the first bill with a reminder | `bill-reminders` |
| L-12 | What occurs when the reminder time passed before the save? | A one-time bill cannot select it. A repeated bill starts with its next date | `bill-reminders` |
| L-13 | A new budget has the name of an existing or archived category | A different name or the existing budget. Stage 1 permits no equal names | `bill-budgets` |
| L-14 | Can the user archive the category of an active bill? | No, first stop the bill | `bill-budgets` |
| L-15 | Which date does a confirmed regular record have? | The date of the schedule, not the day of the confirmation | `recurring-records` |
| L-16 | TAG-9 says "secara bawaan". Is there a setting to show the amount on the locked screen? | No. The design has none | `bill-reminders` |
| L-17 | Does a one-time bill that was skipped archive its budget? TAG-20 says only "lunas" | No, only after a payment. The user can archive it | `bill-budgets` |

## Questions for the design step

`design.md` must answer these questions. This change does not change format 1 or format 2.

| No. | Question | What the specs need |
|---|---|---|
| D-1 | How does the phone keep a reminder when the app is closed? See F-3 to F-6. The app has no package for notifications now | One reminder at about 09.00, not before 09.00. An exact time is not necessary |
| D-2 | Does the app need the permission for exact alarms? See F-2 and F-3 | Recommendation: no, because the texts say "sekitar" |
| D-3 | What sets the reminders again after a restart, an update of the app or a restore? See F-5 | The scenario "After a restart" without an open app |
| D-4 | How does the app follow a change of the time zone while it is closed? See F-7 | 09.00 of the new zone, one time only |
| D-5 | How many reminders does the app set in advance, and what occurs after months without use? See F-9 | A bill with day 25 must also give the reminder of the next period when the user does not open the app |
| D-6 | How does the app know that a late reminder has no use any more? | No reminder for a paid, skipped, changed or stopped due date |
| D-7 | How is a due date identified, so that two phones make the same item without knowing each other? A change of the day must not make a second item | One item for one due date, also after "Periode ini saja" and in short months |
| D-8 | Are later due dates stored or calculated? | No lost date after a long time, and equal lists on all phones |
| D-9 | How is a payment connected to its due date and its record? `records` has data of stages 1 to 3 | A payment, its record and its state are saved together or not at all |
| D-10 | How does the app decide which offline payments count without a new change? Stage 3 has the same problem for refunds | The sum of the payments that count is not more than the bill |
| D-11 | A deleted payment on HP A and a changed or restored payment on HP B | No lost payment, and the app asks (SINK-6) |
| D-12 | Two phones show and confirm the same waiting period at the same time | One item and one record |
| D-13 | How is a limit divided into the part of the user and the part of bills, with moves, refunds and two versions? | The scenarios of `bill-budgets` and `budgets`. A calculated part is not sent |
| D-14 | Which device archives the budget of a one-time bill, and how does "activated again" stay known? | No question and no second automatic archive |
| D-15 | A new format number (3) for the new types, or a different solution? An unknown field in an old type is lost when an old app sends it again | An old app stops after the first new item, and not before |
| D-16 | A new migration after 006. A migration that makes `records` again must also keep the view of 006 | No change of a tagged migration, and all old data stays |
| D-17 | A changed category or wallet of a payment record, and a refund for a payment of a bill: which period and which budget? | The specs do not decide it. The used amount and the page of the budget must agree |
| D-18 | How does an installment of stage 4 get its debt in stage 5, and what occurs to old payments? | No change of old totals without a question to the user |
| D-19 | A credit card bill when the user has no credit card wallet | One transfer to a card, and no expense |

## Facts about Android

All pages were read on 29 December 2026. The quotes are from the pages. A real phone has not proved them for this app.

| No. | Fact | Quote | Source |
|---|---|---|---|
| F-1 | Android 13 and higher: notifications are off until the user gives the permission | "If a user installs your app on a device that runs Android 13 or higher, your app's notifications are off by default." | [Notification permission](https://developer.android.com/develop/ui/compose/notifications/notification-permission) |
| F-2 | Android 14: the permission for exact alarms is not given automatically | "is no longer being pre-granted to most newly installed apps targeting Android 13 and higher (will be set to denied by default)." | [Exact alarms](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms) |
| F-3 | An inexact alarm can come later | "the system invokes the alarm within one hour of the supplied trigger time, unless any battery-saving restrictions are in effect such as battery saver or Doze." | [Alarms](https://developer.android.com/develop/background-work/services/alarms) |
| F-4 | Doze moves standard alarms | "Defers standard AlarmManager alarms, including setExact() and setWindow(), to the next maintenance window." | [Doze](https://developer.android.com/training/monitoring-device-state/doze-standby) |
| F-5 | A shutdown removes the alarms | "By default, all alarms are canceled when a device shuts down." | [Alarms](https://developer.android.com/develop/background-work/services/alarms) |
| F-6 | Two alarms that work in Doze cannot come quickly after each other | "Neither setAndAllowWhileIdle() nor setExactAndAllowWhileIdle() can fire alarms more than once per nine minutes, per app." | [Doze](https://developer.android.com/training/monitoring-device-state/doze-standby) |
| F-7 | Android tells about a new time zone | "Broadcast Action: The timezone has changed." | [Intent](https://developer.android.com/reference/android/content/Intent) |
| F-8 | A private notification hides its content, but the user controls the locked screen | "only basic information, such as the notification's icon and the content title, shows on the lock screen." | [Create a notification](https://developer.android.com/develop/ui/compose/notifications/create-notification) |
| F-9 | An app that nobody uses for some months loses its permissions | "Your app's runtime permissions are reset." | [App hibernation](https://developer.android.com/topic/performance/app-hibernation) |
| F-10 | Android 15: a forced stop of the app removes what is planned | "the system also cancels all pending intents when the app enters the stopped state on a device running Android 15." | [Android 15](https://developer.android.com/about/versions/15/behavior-changes-all) |
| F-11 | Some manufacturers delay alarms | "Some OEM Android builds defer these alarms by minutes to save battery." | [Expo notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) |

After F-10, no reminder comes until the user opens the app again. The specs do not promise more.

## Differences between the documents

This change does not choose between the documents. The last column tells what the specs use until the Tech Lead Manager decides.

| No. | Difference | Where | Used in the specs |
|---|---|---|---|
| 1 | TAG-13 says that the report counts only the interest of Rp 120.000 in stage 4. A paragraph of the PRD says that an installment without its debt counts in full, and debts come in stage 5. The form has no field for the interest | `PRD.md` lines 196, 226 and 232; frame 02 of group 3.01 | The full amount, T-1 |
| 2 | "Keluar" is Rp 5.628.000 in the design, with only the interest. With the full installment it is Rp 6.128.000 | `design.md` line 286; `screens.csv` line 9 | Rp 6.128.000, T-1 |
| 3 | TAG-4 lets the user skip each bill, but an installment has no "Lewati periode ini" | `PRD.md` line 187; `design.md` line 306 | No skip for an installment |
| 4 | TAG-8 is about each bill, but only the installment has "Bayar sebagian" | `PRD.md` line 191; `screens.csv` lines 640 and 650 | Each bill. The screen for other bills is missing |
| 5 | A changing amount is "Diisi saat membayar", but the panel of the payment shows Rp 485.000 and has no field | `screens.csv` line 641; `PRD.md` line 201 | The user can type the amount. The screen is missing |
| 6 | The reminder comes at about 09.00, but the example of the locked screen shows 19.41 | `PRD.md` line 539 and decision 137; `screens.csv` line 15 | 09.00 |
| 7 | Each bill has its own reminder, but "Tagihan" shows one panel "Sekitar 3 hari sebelum jatuh tempo" for all | `PRD.md` line 204; `screens.csv` line 635 | One reminder for each bill |
| 8 | The form puts "Servis motor" into "Transportasi", but still shows "Pos Servis motor diarsipkan otomatis…" | `screens.csv` line 673 | "Transportasi" is not archived (TAG-20) |
| 9 | The number on "Tagihan" is a "design assumption until the PRD defines it" | `design.md` line 545 | As in the design |
| 10 | The PRD names "jatuh tempo terdekat". The row of the week and "Akan datang" are only in the design, which calls the row of the week "Open in the PRD" | `PRD.md` line 238; `design.md` line 537 | As in the design |
| 11 | The form of a regular record has no category for an income and no second wallet for a transfer. The PRD names a regular transfer, and stage 1 needs the two fields | `PRD.md` line 721; `screens.csv` line 241 | The two fields. The screen is missing |
| 12 | The rule for two versions names records, wallets, categories and favorites, but no bills | `PRD.md` line 265; decision 141 | The same rule: the app asks |
| 13 | A credit card bill uses the same confirmation as an expense, but CAT-10 calls its payment a transfer | `PRD.md` lines 132 and 198 | A transfer. The screen for the card is missing |

### Screens and texts that are missing

The design team draws them (decision 129). The specs mark them with "(text in work)" or "(screen in work)": the amount of a changing bill at the payment; "Bayar sebagian" for a bill that is not an installment; the card for a credit card bill; the result of a skip in the history; errors of the form and of a payment that is too large; a refused restore; a bill that uses a category; a paid installment 12 of 12; the note about the full installment; two payments or two versions of a bill; the category and the second wallet of a regular record; the bill in the consent; "Notifikasi" without the permission in "Pengaturan".

## Impact

- Code: new parts for bills, schedules, payments, reminders and regular records in the phone app. Beranda, "Anggaran", "Kategori", "Transaksi", the trash, "Pengaturan", the consent and the pages for two versions change. The server does not need the content, but its tests need the new format.
- Records of stage 1: a payment is an ordinary expense or transfer with a connection to a due date. A deletion, a restore and a change of this record change the bill.
- Budgets of stage 3: a limit has a part of the user and a part of bills. The used amount uses the due period for a payment of a bill. The copy, the source of a move, the warnings and the empty page change. The start day calculates the bills again.
- Sync of stages 2 and 3: the new types need a decision about the format (D-15). All phones of an account need the new app before they have the same data again.
- Data: at least one new migration after 006. An update from stage 1, 2 or 3 must keep all data and the queue (CAT-9).
- Dependencies: local reminders need a package for notifications and new permissions of the app. `mobile/package.json` has none now. The Tech Lead Manager must permit a change of the package and the app config. No push service and no server is necessary for reminders.
- Tests: all scenarios use sample data. The clock, the time zone and the permission must be under control of the test. The reminders need a test on a real Android phone with a closed app, Doze, a restart and a new time zone.
