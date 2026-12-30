# Spec Delta

## Purpose

Keeps bills, payments and regular records equal on all phones, and makes no double payment when two phones are offline.

## ADDED Requirements

### Requirement: The bills are equal on all phones
After the sync, all phones of an account SHALL have the same bills, due dates, payments, skips, schedules, waiting periods and limits from bills (SINK-2). A repeated send SHALL make nothing double (SINK-4). A value that a phone can calculate, such as a late state or an automatic archive, SHALL give no question.

#### Scenario: All parts
- **GIVEN** HP A has "Listrik" late, "Internet" with a changed amount for one period, "Cicilan motor" with a part of Rp 300.000 paid, and "Gaji" with two waiting periods
- **WHEN** the two phones sync
- **THEN** HP B shows the same states, "Belum dibayar", limits and waiting periods

#### Scenario: A repeated send
- **GIVEN** HP A sent a payment, and the connection stopped before the answer
- **WHEN** HP A sends it again
- **THEN** the two phones have one payment and one record

#### Scenario: The two phones archive the same category
- **GIVEN** "Servis motor" is paid, and the two phones are offline on 25 December 2026
- **WHEN** the two connect
- **THEN** the category is archived on the two phones, and the app asks nothing

#### Scenario: Works without internet
- **GIVEN** the phone has no account and is in airplane mode
- **WHEN** the user adds, pays, skips and stops a bill and confirms a salary
- **THEN** all of them work (SINK-1)

### Requirement: Two offline payments of one due date do not count two times
When two phones pay the same due date offline, the app SHALL keep the two payments, SHALL mark the bill and SHALL ask the user. Until the selection, only the payments that the server received first SHALL count, so that the sum is not more than the amount of the bill (TAG-2, UMUM-5). The payment that is not selected SHALL go to the trash.

#### Scenario: The same bill
- **GIVEN** "Rekening Utama" has Rp 5.000.000, and HP A and HP B each pay "Listrik" Rp 485.000 of 19 December offline
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones show "Rekening Utama" Rp 4.515.000, one payment that counts and a mark on "Listrik" with "Dibayar di dua HP. Pilih pembayaran yang dipakai."

#### Scenario: Select one
- **WHEN** the user keeps the payment of HP A
- **THEN** the payment of HP B is in the trash, "Rekening Utama" has Rp 4.515.000 on the two phones, and the mark goes away

#### Scenario: Two parts that fit
- **GIVEN** installment 4 is Rp 620.000, HP A pays Rp 300.000 and HP B pays Rp 320.000 offline
- **WHEN** the two connect
- **THEN** the two payments count, installment 4 is paid, and the app asks nothing

#### Scenario: Different due dates
- **GIVEN** HP A pays 19 December and HP B pays 19 January offline
- **WHEN** the two connect
- **THEN** the two payments count, and the app asks nothing

### Requirement: Different changes of one bill ask the user
When two phones make different changes of the same bill or schedule offline, the app SHALL keep the two versions, SHALL mark it and SHALL ask (SINK-5, SINK-6). Until the selection, all connected phones SHALL use the version that the server received first. A payment against a skip, a stop or a change SHALL never lose the payment. "Periode ini saja" on one phone and "Ini dan seterusnya" on the other phone SHALL both apply without a question.

#### Scenario: Two amounts
- **GIVEN** "Internet" is Rp 350.000, HP A changes it offline to Rp 375.000 and HP B to Rp 400.000, each with "Ini dan seterusnya"
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones use Rp 400.000 with a mark until the user selects one version

#### Scenario: One period and all later periods
- **GIVEN** "Internet" is Rp 350.000 on day 25. From 25 December 2026, HP A changes it offline to Rp 375.000 with "Periode ini saja", and HP B to Rp 400.000 with "Ini dan seterusnya"
- **WHEN** the two connect in any order
- **THEN** 25 December is Rp 375.000 and 25 January 2027 is Rp 400.000 on the two phones, and the app asks nothing

#### Scenario: Two versions of one schedule
- **GIVEN** "Gaji" is Rp 5.000.000 on day 25. From 25 January 2027, HP A changes it offline to Rp 5.250.000, and HP B to Rp 5.500.000
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones use Rp 5.500.000 with a mark, and the app asks "Mana yang benar?" with "Gaji Rp 5.000.000 diubah di dua HP saat tanpa internet. Keduanya untuk 25 Jan dan seterusnya."

#### Scenario: Pay and skip
- **GIVEN** HP A pays "Listrik" of 19 December, and HP B skips it offline
- **WHEN** the two connect in any order
- **THEN** the record of Rp 485.000 is on the two phones, and the app asks "Listrik 19 Des dibayar?"
- **AND** "Ya, pakai pembayaran" removes the skip, and "Tidak, lewati" moves the record to the trash

#### Scenario: A skip is taken back on one phone
- **GIVEN** the two phones have the skip of "Listrik" of 19 December
- **WHEN** HP A takes the skip back and the two connect
- **THEN** 19 December waits on the two phones with Rp 485.000, and the app asks nothing

#### Scenario: Pay and stop
- **GIVEN** HP A pays "Listrik" of 19 December, and HP B stops the bill offline
- **WHEN** the two connect
- **THEN** 19 December is paid, the bill is stopped, and the app asks nothing

### Requirement: One period of a regular record is recorded once on two phones
The same period of the same schedule SHALL be one item on all phones. When two phones confirm it offline, only one record SHALL count (R-1.1). Equal records SHALL give no question. Different records SHALL give a question. A confirmation against a skip or a stop SHALL never lose the record.

#### Scenario: The same salary
- **GIVEN** "Rekening Utama" has Rp 1.000.000, and each phone confirms "Gaji" Rp 5.000.000 of 25 December offline
- **WHEN** the two connect
- **THEN** the two phones have one income of Rp 5.000.000 and a balance of Rp 6.000.000, and the app asks nothing

#### Scenario: The period appears on the two phones
- **GIVEN** the two phones are offline on 25 December 2026
- **WHEN** each phone shows the waiting period of "Gaji", and the two connect
- **THEN** there is one waiting period

#### Scenario: Two different amounts
- **GIVEN** "Rekening Utama" has Rp 1.000.000, HP A confirms 25 December offline with Rp 4.750.000 and HP B with Rp 5.000.000
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones have one income that counts, a balance of Rp 6.000.000 and a mark, and the app asks "Gajinya berapa?"

#### Scenario: Confirm and skip
- **GIVEN** HP A confirms 25 December, and HP B skips it offline
- **WHEN** the two connect in any order
- **THEN** the income is on the two phones, and the app asks "Gaji 25 Des sudah masuk?"
- **AND** "Ya, pakai catatannya" removes the skip, and "Tidak, lewati" moves the record to the trash

#### Scenario: Confirm and stop
- **GIVEN** HP A confirms 25 December, and HP B stops the schedule offline on 26 December
- **WHEN** the two connect
- **THEN** the income is on the two phones, the schedule is stopped, and the app asks nothing

### Requirement: Each phone gives its own reminders
Each phone SHALL give reminders by its own permission and local time. When a phone receives a payment, a skip or a change from another phone, it SHALL update its reminders. The server SHALL NOT send a reminder and SHALL NOT know a due date.

#### Scenario: Paid on the other phone
- **GIVEN** HP A pays "Cicilan motor" of 31 December, and HP B syncs on 27 December 2026
- **WHEN** it is 28 December
- **THEN** HP B gives no reminder for this bill

#### Scenario: The other phone is offline
- **GIVEN** HP B did not sync after the payment on HP A
- **WHEN** it is 28 December
- **THEN** HP B can give the reminder, and after the sync the bill is paid

### Requirement: An app without bills stops the sync safely
When another phone sends the first bill or schedule, an app of stage 2 or 3 SHALL stop its sync, SHALL ask for an update and SHALL keep all its data. It SHALL NOT damage or lose a bill. After the update, it SHALL have all data.

#### Scenario: Only one phone has the new app
- **GIVEN** HP A has the app of stage 4 and no bill, and HP B has the app of stage 3
- **WHEN** HP A saves an expense of Rp 18.000
- **THEN** HP B gets the expense

#### Scenario: The first bill
- **WHEN** HP A adds "Listrik" and HP B syncs
- **THEN** HP B shows "Aplikasi perlu diperbarui", keeps its records and can still record

#### Scenario: Update the old phone
- **GIVEN** HP B has 3 unsent expenses
- **WHEN** the user updates the app on HP B
- **THEN** HP B gets "Listrik", and the 3 expenses arrive on HP A one time

### Requirement: The server cannot read the bills
The name, the amount, the due date, the reminder, the payment and the schedule SHALL be locked before they leave the phone (PRIV-7, SINK-14). The server SHALL see only the use of this part, the number of changes and their size and time.

#### Scenario: Look at the server
- **GIVEN** the account has the bill "Listrik" Rp 485.000 of 19 December
- **WHEN** a test reads the database and the logs of the server
- **THEN** it finds no "Listrik", no 485000 and no 2026-12-19

### Requirement: A join makes no bill double or lost
When a phone with its own bills joins an account, all bills of the two sides SHALL stay (SINK-7). The app SHALL NOT join two bills only because their names are equal. Two new categories with the same name SHALL follow the rule of the join of stage 2.

#### Scenario: Two bills with one name
- **GIVEN** the account has "Internet" Rp 350.000, and the phone has its own "Internet" Rp 300.000
- **WHEN** the phone joins the account
- **THEN** the two bills with their payments are there on all phones
