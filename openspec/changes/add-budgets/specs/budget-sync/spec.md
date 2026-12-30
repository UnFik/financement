# Spec Delta

## Purpose

Keeps limits, moves, the start day and refunds equal on all phones of an account, and loses no change when two phones are offline.

## ADDED Requirements

### Requirement: The budgets are equal on all phones
After the sync, all phones of an account SHALL have the same limits, moves, start day, periods, refunds and given warnings, and exactly the same used and left amounts (SINK-2). The app SHALL add no limit and no start day to the data when the user did not set one. When a new start day divides the current period, the second period SHALL read the limits of the first one until the user changes them, and the app SHALL send no new limit for this.

#### Scenario: All parts of the budget
- **GIVEN** HP A has the four limits with a move of Rp 180.000 from "Hiburan" to "Makan & Minum", a changed start day with its transition period, and a refund of Rp 100.000
- **WHEN** the two phones sync
- **THEN** HP B shows the same periods, limits, note about the move, used amounts, left amounts and "Perlu ditindak"
- **AND** "Salin dari bulan lalu" gives the same limits on the two phones

#### Scenario: Offline records on two phones
- **GIVEN** "Makan & Minum" has a limit of Rp 1.000.000 and no expense on the two phones
- **WHEN** HP A saves 10 expenses of Rp 10.000 and HP B saves 5 expenses of Rp 20.000 offline, and the two connect
- **THEN** the two phones show 15 expenses, 20% and "Sisa Rp 800.000" (SINK-3)

#### Scenario: A repeated send
- **GIVEN** HP A sent a limit, a move, a new start day and a refund, and the connection stopped before the answer
- **WHEN** HP A sends them again
- **THEN** each of them is there one time on the two phones (SINK-4)

#### Scenario: Only the calculated amounts change
- **GIVEN** the two phones have the same limit
- **WHEN** HP B gets an expense from HP A
- **THEN** the used amount changes on HP B, and HP B has no new change to send

#### Scenario: The server is restored
- **GIVEN** two phones have limits, a move that waits with a mark and two refunds of which one does not count, and the server goes back to a backup from before these changes
- **WHEN** the two phones connect again in any order
- **THEN** no limit, move or refund is lost, and the two phones show the same amounts and the same marks as each other

### Requirement: The app keeps the two versions of a limit
When two phones change the same limit offline, the app SHALL keep the two versions, SHALL mark the limit and SHALL ask the user (SINK-5, UMUM-5). Until the selection, all connected phones SHALL use the version that the server received first. Equal values SHALL give no question.

#### Scenario: Two different amounts
- **GIVEN** "Makan & Minum" has a limit of Rp 2.500.000 with Rp 2.070.000 used, HP A changes it offline to Rp 3.000.000, and HP B changes it offline to Rp 2.300.000
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones show the limit Rp 2.300.000, 90% and "Sisa Rp 230.000" with a mark, and the app shows "Pakai Rp 3.000.000 dari HP ini" and "Pakai Rp 2.300.000 dari HP lain" on HP A
- **AND** after the selection of Rp 3.000.000, the two phones show 69% and "Sisa Rp 930.000" without a mark

#### Scenario: Two new limits for one category
- **GIVEN** "Hiburan" has no limit, HP A adds Rp 1.000.000 offline, and HP B adds Rp 800.000 offline
- **WHEN** HP A connects first and then HP B connects
- **THEN** the two phones show one limit of Rp 1.000.000 with a mark, and not Rp 1.800.000 and not two cards (ANG-9)
- **AND** the user can select Rp 1.000.000 or Rp 800.000

#### Scenario: The facts of a decision
- **GIVEN** a decision about a limit, a move, the start day or a refund
- **WHEN** the app shows this decision
- **THEN** it can give the time of each change and the phone of each change
- **AND** for two limits that two phones added, it tells that the limits are new and not changed
- **AND** it gives the amount before the offline changes only when all versions come from the same known version, and it gives no amount in all other cases

#### Scenario: The same copy on two phones
- **GIVEN** the user copies the limits of the period before offline on the two phones
- **WHEN** the two phones connect
- **THEN** each category has one limit, the total limit is Rp 6.500.000, and the app does not ask

#### Scenario: Different limits
- **GIVEN** HP A changes the limit of "Makan & Minum" offline, and HP B changes the limit of "Belanja Harian" offline
- **WHEN** the two phones connect
- **THEN** the two phones have the two changes, and the app does not ask

#### Scenario: A deletion against a change
- **GIVEN** "Hiburan" has a limit of Rp 1.000.000, HP A deletes it offline, and HP B changes it offline to Rp 1.200.000
- **WHEN** the two phones connect in any order
- **THEN** the two phones show the limit Rp 1.200.000 with a mark, and the app asks the user to keep or to delete it (SINK-6)
- **AND** after the selection "delete", the two phones have no limit for "Hiburan" in this period

#### Scenario: The list of decisions
- **GIVEN** the record "Kopi" and the limit of "Makan & Minum" each have two versions
- **WHEN** the user opens "Sinkronisasi"
- **THEN** the page shows "2 data perlu dipilih", and the text does not call the limit a "catatan"

### Requirement: A move is complete or does not occur on each phone
All phones SHALL show the two limits of a move together, and never only one of them (ANG-10). When a move and another offline change use the same limit, the app SHALL keep the two and ask the user (SINK-5). A selection SHALL apply to the complete move. The app SHALL NOT add two moves for the same excess.

#### Scenario: A part of the data arrives
- **GIVEN** HP A moved Rp 180.000 from "Hiburan" to "Makan & Minum"
- **WHEN** the connection of HP B stops while it receives the changes
- **THEN** HP B shows Rp 2.500.000 and Rp 1.000.000, or Rp 2.680.000 and Rp 820.000, and never another pair

#### Scenario: A move against a change of the source
- **GIVEN** HP A moves Rp 180.000 offline from "Hiburan" (Rp 1.000.000) to "Makan & Minum" (Rp 2.500.000), and HP B changes the limit of "Hiburan" offline to Rp 900.000
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones show "Makan & Minum" Rp 2.500.000 and "Hiburan" Rp 900.000 with a mark
- **AND** when the user selects the move, the two phones show Rp 2.680.000 and Rp 820.000

#### Scenario: Two moves from different sources
- **GIVEN** HP A covers the excess of Rp 180.000 offline from "Hiburan", and HP B covers it offline from "Transportasi"
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones show "Makan & Minum" Rp 2.680.000, "Transportasi" Rp 1.020.000 and "Hiburan" Rp 1.000.000 with a mark, and not Rp 2.860.000
- **AND** when the user selects "Hiburan" as the source, the limits are Rp 2.680.000, Rp 1.200.000 and Rp 820.000
- **AND** the total limit is Rp 6.500.000 before and after the selection

#### Scenario: Three moves from different sources
- **GIVEN** three phones each cover the same excess of "Makan & Minum" offline from a different source
- **WHEN** the three phones connect
- **THEN** the app shows one question with the three sources
- **AND** one selection ends the question, and the total limit is the same before and after the selection

#### Scenario: The same move on two phones
- **GIVEN** the two phones move Rp 180.000 offline from "Hiburan" to "Makan & Minum"
- **WHEN** they connect
- **THEN** the limits are Rp 2.680.000 and Rp 820.000, and the app does not ask

#### Scenario: The source gets an expense on the other phone
- **GIVEN** HP A moves Rp 180.000 offline from "Belanja Harian", so that Rp 72.000 is left, and HP B saves an expense of Rp 100.000 in "Belanja Harian" offline
- **WHEN** the two phones connect
- **THEN** the move and the expense stay, and "Belanja Harian" shows "! 102%" and "Lebih Rp 28.000"

#### Scenario: The move arrives before the change of the source
- **GIVEN** HP A moves Rp 180.000 offline from "Hiburan" (Rp 1.000.000) to "Makan & Minum" (Rp 2.500.000), and HP B changes the limit of "Hiburan" offline to Rp 900.000
- **WHEN** HP A connects first and then HP B connects
- **THEN** the two phones show Rp 2.680.000 and Rp 820.000, and "Hiburan" has a mark
- **AND** when the user selects Rp 900.000, the two phones show "Makan & Minum" Rp 2.500.000 and "Hiburan" Rp 900.000

#### Scenario: The source already had a move
- **GIVEN** the two phones know a move of Rp 100.000 from "Hiburan" to "Transportasi", so that "Hiburan" is Rp 900.000 and "Transportasi" is Rp 1.300.000
- **WHEN** HP A moves Rp 180.000 offline from "Hiburan" to "Makan & Minum" (Rp 2.500.000), HP B changes "Hiburan" offline to Rp 800.000, and HP A connects first
- **THEN** the two phones show "Makan & Minum" Rp 2.680.000 and "Hiburan" Rp 720.000 with a mark
- **AND** the question has only these two states: Rp 2.680.000 and Rp 720.000, or Rp 2.500.000 and Rp 800.000
- **AND** "Transportasi" is Rp 1.300.000 before and after each selection

#### Scenario: The source already had a move, and its change arrives first
- **GIVEN** the same changes
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones show Rp 2.500.000 and Rp 800.000 with a mark, and the question has the same two states

#### Scenario: One phone makes two of the moves
- **GIVEN** two phones make three moves for "Makan & Minum" offline, and one phone made two of them
- **WHEN** the two phones connect and the user opens the question
- **THEN** the text says two phones, one option has the amounts that the phones use now with "Dipakai sekarang", and one selection ends the question

#### Scenario: Two different answers about a move
- **GIVEN** the two phones have the question about the move of HP A and the limit of Rp 900.000 of HP B
- **WHEN** the user selects the move on one phone and Rp 900.000 on the other phone, both offline, and the two phones connect in any order
- **THEN** the two phones show the move with Rp 2.680.000 and Rp 820.000, and no phone shows one half of the move

### Requirement: All phones use the same start day
When two phones change the start day offline to different days, the app SHALL keep the two and ask the user (SINK-5, R-2.3). Until the selection, all connected phones SHALL use the one that the server received first, with all its periods. The app SHALL NOT mix the periods of the two versions. No record SHALL change its date.

#### Scenario: Two different days
- **GIVEN** the start day is 1, and on 21 December 2026 HP A changes it offline to 25 and HP B changes it offline to 28
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones show the transition period 1 to 27 December and the next period 28 December to 27 January, with a mark on "Awal bulan"
- **AND** after the selection of 25, the two phones show 1 to 24 December and 25 December to 24 January, without a mark

#### Scenario: The change is after the new day
- **GIVEN** the start day is 1, and on 30 December 2026 HP A changes it offline to 25 and HP B changes it offline to 28
- **WHEN** the two phones connect and the user opens the question
- **THEN** the option 25 shows 1 to 24 December and then 25 December to 24 January
- **AND** the option 28 shows 1 to 27 December and then 28 December to 27 January, on the two phones

#### Scenario: The same day
- **GIVEN** the two phones change the start day offline from 1 to 25 on 21 December 2026
- **WHEN** the two phones connect
- **THEN** the start day is 25, and the app does not ask

#### Scenario: Only one phone changed it
- **GIVEN** HP A never changed the start day, and HP B changed it to 25
- **WHEN** the two phones connect
- **THEN** HP A uses 25, and the app does not ask

#### Scenario: An offline limit of a period that changed
- **GIVEN** HP A changes the start day from 1 to 25 on 21 December 2026, and HP B adds a limit of Rp 500.000 for "Rumah" offline in 1 to 31 December
- **WHEN** the two phones connect
- **THEN** the limit of Rp 500.000 is in the period 1 to 24 December on the two phones, because this period has the first day of the old period

#### Scenario: Two limits come into one period
- **GIVEN** a selection of the start day puts two limits of "Hiburan", Rp 1.000.000 and Rp 800.000, into the same period
- **WHEN** the app shows this period
- **THEN** "Hiburan" has one limit, the one that the server received first, with a mark, and the user can select the other one (ANG-9)

#### Scenario: A move and two limits in one period
- **GIVEN** a selection of the start day puts two limits of "Hiburan" into the same period, and a move uses the limit that is not shown
- **WHEN** the app shows this period
- **THEN** the move changes no limit and has a mark, and the total limit is the same on the two phones

#### Scenario: A move uses two limits that are not shown
- **GIVEN** a period has two limits of "Hiburan", Rp 900.000 shown and Rp 1.000.000 not shown, two limits of "Transportasi", Rp 1.100.000 shown and Rp 1.200.000 not shown, and a move of Rp 180.000 from "Transportasi" to "Hiburan" that uses the two limits that are not shown
- **WHEN** the user opens the questions
- **THEN** there is one question for "Hiburan" and "Transportasi", with the options "Hiburan Rp 900.000, Transportasi Rp 1.100.000" and "Hiburan Rp 1.180.000, Transportasi Rp 1.020.000"
- **AND** there is no other question about these limits

#### Scenario: One selection for the categories of a move
- **GIVEN** the question of the scenario "A move uses two limits that are not shown"
- **WHEN** the user selects "Hiburan Rp 1.180.000, Transportasi Rp 1.020.000"
- **THEN** the two categories show these amounts, the move has no mark and the app asks no more about them

#### Scenario: Equal limits and a move on a limit that is not shown
- **GIVEN** a period has two limits of Rp 1.000.000 for "Hiburan", and a move of Rp 180.000 from "Transportasi", which has one limit of Rp 1.200.000, to "Hiburan" uses the limit that is not shown
- **WHEN** the user opens the questions
- **THEN** there is one question with the options "Hiburan Rp 1.000.000, Transportasi Rp 1.200.000" and "Hiburan Rp 1.180.000, Transportasi Rp 1.020.000"

#### Scenario: Equal limits without a move
- **GIVEN** a period has two limits of Rp 1.000.000 for "Hiburan" and no move uses the limit that is not shown
- **WHEN** the app shows this period
- **THEN** there is no mark and no question

#### Scenario: The connection stops during the selection for a move
- **GIVEN** HP A selected one option for "Hiburan" and "Transportasi"
- **WHEN** HP B receives only a part of the changes
- **THEN** the move counts in the two categories or in neither of them
- **AND** after HP B receives the other changes, the two phones show the amounts of the selected option

#### Scenario: Two different selections for a move
- **GIVEN** HP A and HP B are offline and select different options for "Hiburan" and "Transportasi"
- **WHEN** the two phones connect
- **THEN** the two phones show the same amounts, no limit is lost, and the app asks again until one selection ends the question

### Requirement: A warning is not repeated on the other phone
A phone SHALL NOT give a warning that it knows from another phone of the account (ANG-2). Two phones that are offline at the same time can each give the same warning one time. The suppressed 80% warning of ANG-11 SHALL also apply on all phones.

#### Scenario: A known warning
- **GIVEN** HP A gave the 80% warning of "Hiburan" at Rp 800.000 of Rp 1.000.000, and the two phones synced
- **WHEN** the user saves an expense of Rp 20.000 in "Hiburan" on HP B
- **THEN** HP B gives no 80% warning

#### Scenario: Only the sum passes the threshold
- **GIVEN** "Hiburan" has a limit of Rp 1.000.000, HP A saves Rp 500.000 offline, and HP B saves Rp 350.000 offline
- **WHEN** HP B connects first and then HP A connects
- **THEN** HP A shows the 80% warning with 85% and "Sisa Rp 150.000", and HP B does not show it again after HP A sent it

#### Scenario: A move on the other phone
- **GIVEN** HP A moved a part of the limit of "Transportasi", so that its use went from 72% to 84%, and the two phones synced
- **WHEN** the user saves an expense of Rp 40.000 in "Transportasi" on HP B
- **THEN** HP B gives no 80% warning, and "Perlu ditindak" shows "Transportasi" on the two phones

### Requirement: No refund is lost when two phones are offline
A refund SHALL obey the rules for a record with two versions and for a deletion against a change (SINK-5, SINK-6). When the refunds of two phones are together more than the expense, the app SHALL keep all of them, SHALL mark the ones that are too much and SHALL ask the user. Until the decision, only the refunds that fit SHALL count, in the order of the server (ANG-8).

#### Scenario: Two refunds that are too much
- **GIVEN** an expense of Rp 100.000 in "Hiburan" from "Tunai", with Rp 400.000 in "Tunai", has a refund of Rp 60.000 offline on HP A and a refund of Rp 70.000 offline on HP B
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones show the two refunds, and the refund of Rp 60.000 has a mark and "Tidak dihitung dulu"
- **AND** "Tunai" has Rp 470.000, and "Hiburan" is used for Rp 30.000, on the two phones
- **AND** the user can delete or change one of the refunds, and after this the mark goes away

#### Scenario: Two refunds that fit
- **GIVEN** the same expense has a refund of Rp 40.000 offline on HP A and a refund of Rp 60.000 offline on HP B
- **WHEN** the two phones connect
- **THEN** the two refunds count, and the app does not ask

#### Scenario: A refund against the deletion of the expense
- **GIVEN** HP A records a refund of Rp 40.000 for "Sepatu" offline, and HP B deletes "Sepatu" offline
- **WHEN** the two phones connect in any order
- **THEN** the two phones show "Sepatu" and its refund with a mark, and the app asks the user to keep or to delete the two together

#### Scenario: A smaller expense on the other phone
- **GIVEN** HP A records a refund of Rp 80.000 for an expense of Rp 100.000 offline, and HP B changes this expense offline to Rp 50.000
- **WHEN** the two phones connect
- **THEN** no change is lost, the refund has a mark and does not count, and the app asks the user

#### Scenario: The expense gets a later date on the other phone
- **GIVEN** HP A records a refund with the date 12 December offline, and HP B changes the date of its expense offline from 10 to 13 December
- **WHEN** the two phones connect
- **THEN** the refund counts in the period of 12 December on the two phones, and the app does not ask

### Requirement: A join keeps the budgets of the two sides
"Gabungkan" SHALL keep the limits, the start day and the refunds of the phone and of the account (SINK-7). A limit for the same category and period, and a different start day, SHALL obey the rules of this spec for two versions. The app SHALL NOT add two limits. The app SHALL send and delete nothing before the selection.

#### Scenario: Limits on the two sides
- **GIVEN** the phone has a limit of Rp 1.000.000 for "Hiburan" and Rp 300.000 for "Rumah", and the account has a limit of Rp 800.000 for "Hiburan" in the same period
- **WHEN** the user taps "Gabungkan"
- **THEN** all phones show Rp 800.000 for "Hiburan" with a mark and Rp 300.000 for "Rumah", and the user can select Rp 1.000.000 for "Hiburan"

#### Scenario: Different start days
- **GIVEN** the phone uses the start day 25, and the account uses the start day 28
- **WHEN** the user taps "Gabungkan"
- **THEN** all phones use 28 with a mark, and the user can select 25

#### Scenario: Own categories with the same name
- **GIVEN** the phone and the account each have an own category "Kopi kantor" with a limit of Rp 200.000 and Rp 150.000
- **WHEN** the user taps "Gabungkan"
- **THEN** there are the categories "Kopi kantor" and "Kopi kantor (2)", each with its own limit, and the app does not ask about the limits

#### Scenario: Cancel
- **WHEN** the user taps "Batal"
- **THEN** the limits and the start day of the phone and of the account do not change

### Requirement: An app without budgets stops the sync safely
When an app of stage 2 receives data of a budget or a refund, it SHALL ask for an update, SHALL stop the sync on this phone and SHALL keep all its records and unsent changes (SINK-8, CAT-9). The new app SHALL send no data of a budget only because of its own update.

#### Scenario: Only one phone has the new app
- **GIVEN** HP A has the new app and no limit, start day or refund, and HP B has the app of stage 2
- **WHEN** the user saves "Kopi" of Rp 18.000 on HP A and the two phones sync
- **THEN** HP B gets "Kopi" and shows "Semua sudah tersinkron"

#### Scenario: The first limit
- **GIVEN** HP B has the app of stage 2 and 2 unsent changes
- **WHEN** the user saves a limit on HP A and the two phones sync
- **THEN** HP B shows "Aplikasi perlu diperbarui" and does not show "Semua sudah tersinkron"
- **AND** all records and the 2 changes stay on HP B, and the user can save a new record there

#### Scenario: Records after the stop
- **GIVEN** HP B stopped the sync, HP A saves "Bensin" of Rp 40.000, and HP B saves "Parkir" of Rp 5.000
- **WHEN** the user updates the app on HP B and it syncs
- **THEN** the two phones have the limit, "Bensin" and "Parkir" one time each, and the same balances

### Requirement: The server cannot read the budgets
The phone SHALL lock limits, moves, the start day, refunds and given warnings before it sends them (SINK-14). A log and an error report SHALL have no limit, no amount and no category name (PRIV-1).

#### Scenario: Search the server
- **GIVEN** HP A synced a limit of Rp 1.234.567 for the own category "Contoh Rahasia", a start day and a refund
- **WHEN** a test searches the open database and the log of the server
- **THEN** the search finds the control text, and does not find "Contoh Rahasia", 1234567 or the name of a data type of the budget

### Requirement: The budget works without internet
All parts of the budget SHALL work without an account and without internet (SINK-1). A change with an active sync SHALL wait in the queue and SHALL go to the server one time after the connection comes back.

#### Scenario: Airplane mode
- **GIVEN** the phone is in airplane mode
- **WHEN** the user adds a limit, copies limits, moves a limit, changes the start day and records a refund, and then closes and opens the app
- **THEN** all changes are there with the correct amounts, with and without an account
