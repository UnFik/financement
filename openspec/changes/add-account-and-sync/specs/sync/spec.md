# Spec Delta

## Purpose

Keeps the same records and balances on all phones of one account. The records are locked before they leave the phone, and a bad connection, a damaged server copy or a missing change does not damage the records on the phone.

## ADDED Requirements

### Requirement: Two phones have the same data
After the sync, all phones of an account SHALL have the same data and exactly the same balances (SINK-2). The sync SHALL include wallets with their opening balance, expenses, income, transfers with their fee, split expenses, adjustments, categories, favorites, the trash and the history of changes.

#### Scenario: 40 records from before the account
- **GIVEN** HP A has 40 records from before the account and "Saldo pribadi" of Rp 1.234.567
- **WHEN** the sync is complete, and the user opens the records on HP B
- **THEN** HP B shows the same 40 records and "Saldo pribadi" of Rp 1.234.567, and each wallet has the same balance

#### Scenario: Each type of data
- **GIVEN** HP A has one or more of each type: a wallet in the archive, an expense, an income, a transfer of Rp 50.000 with a fee of Rp 2.500, a split expense of Rp 100.000, an adjustment, an own category, a favorite, a changed record and a record in the trash
- **WHEN** the two phones sync
- **THEN** HP B shows each item with the same values, the history of the changed record, and the same "Sisa … hari" in the trash

#### Scenario: The account has no record
- **GIVEN** HP A has no record, and the user completes the start of the sync
- **WHEN** HP A syncs
- **THEN** the page shows "Semua sudah tersinkron" and no error

### Requirement: Records from two offline phones come together
The app SHALL bring together the changes of all phones after they connect, with no loss and no double (SINK-3, CAT-9). The app SHALL send and get changes by itself while it is open and has internet.

#### Scenario: 10 records and 5 records
- **GIVEN** HP A and HP B are in airplane mode, HP A adds 10 records, and HP B adds 5 records
- **WHEN** the two phones have internet and the app is open on each phone
- **THEN** each phone has the 15 new records one time, and the balances are the same

#### Scenario: Add, change and delete offline
- **GIVEN** the sync is active, and HP A is in airplane mode
- **WHEN** the user adds "Kopi" of Rp 20.000, changes "Bensin" to Rp 50.000, deletes "Parkir", and then connects
- **THEN** HP B has "Kopi" and the new amount of "Bensin", and has "Parkir" in the trash

#### Scenario: The clock of one phone is wrong
- **GIVEN** the clock of HP B is one day behind
- **WHEN** the two phones add different records and sync
- **THEN** each phone has all records one time, and no change is lost

#### Scenario: A wallet in the archive gets a record
- **GIVEN** the user archived "Uang harian" with Rp 0 on HP A, and added an income of Rp 50.000 to it on HP B while HP B was offline
- **WHEN** the two phones sync
- **THEN** "Uang harian" is active with Rp 50.000 on the two phones, and the app tells the user about the wallet (owner decision 72)

#### Scenario: The last active category
- **GIVEN** two categories for expenses are active, and the user moves one to the archive on HP A and the other one on HP B while the two phones are offline
- **WHEN** the two phones sync
- **THEN** the two phones have the same active category for expenses, and there is one or more

#### Scenario: A half transfer does not show
- **GIVEN** HP A sends a transfer of Rp 50.000 with a fee of Rp 2.500, and the connection stops at any point
- **WHEN** HP B shows its balances
- **THEN** HP B has the transfer with its two sides and its fee, or has none of them

### Requirement: Items with the same name both stay
When two different wallets, two own categories of one type or two favorites of one type have the same name after a join or a sync, the app SHALL keep the two items and SHALL show a different name for the second one, for example "Tunai (2)" (SINK-7). The user SHALL be able to change the name. The balances and the records of the two items SHALL NOT mix.

#### Scenario: Two wallets from two offline phones
- **GIVEN** the sync is active, the two phones are offline, HP A adds the wallet "Tunai kecil" with Rp 50.000, and HP B adds the wallet "tunai kecil" with Rp 70.000
- **WHEN** the two phones sync
- **THEN** each phone has the two wallets, and exactly one of the two names has " (2)" at the end
- **AND** one wallet has Rp 50.000, the other one has Rp 70.000, and the same wallet has the number on the two phones

#### Scenario: Change the name
- **GIVEN** the phones show "Tunai" and "Tunai (2)"
- **WHEN** the user opens "Tunai (2)" on HP A, changes the name to "Tunai rumah" and saves
- **THEN** after the sync, all phones show "Tunai" and "Tunai rumah", and no balance changes

#### Scenario: Save without a change of the name
- **GIVEN** the form of "Tunai (2)" is open
- **WHEN** the user changes only "Saldo awal" and saves
- **THEN** all phones still show "Tunai" and "Tunai (2)"

#### Scenario: Own categories
- **GIVEN** each phone has a different own category "Kopi kantor" for expenses with one record
- **WHEN** the two sets come together
- **THEN** all phones show "Kopi kantor" and "Kopi kantor (2)", each with its one record

#### Scenario: Favorites
- **GIVEN** each phone has a favorite "Kopi" for expenses
- **WHEN** the two sets come together
- **THEN** all phones show "Kopi" and "Kopi (2)", and no name of an old record changes

#### Scenario: Built-in categories
- **GIVEN** the two phones have the built-in category "Makan"
- **WHEN** the two sets come together
- **THEN** "Makan" is there one time and has no number

### Requirement: All phones show the same names for equal items
All phones SHALL show the same names and the same numbers, in each order of the sync (SINK-7, SINK-2). A name SHALL have 50 characters at most, and this includes the number. Two names are equal also when only the capital letters or the spaces at the start and the end are different. The number SHALL show only while two names are equal.

#### Scenario: The order of the sync is different
- **GIVEN** HP A and HP B each added a wallet "Tunai kecil" offline
- **WHEN** a tester does the test two times, one time with HP A first and one time with HP B first
- **THEN** the same wallet has the name with " (2)" each time

#### Scenario: The first item gets a different name
- **GIVEN** the phones show "Tunai" and "Tunai (2)"
- **WHEN** the user changes the name of the first wallet to "Dompet saku"
- **THEN** all phones show "Dompet saku" and "Tunai", because the number is not necessary

#### Scenario: The next number
- **GIVEN** the user has two wallets "Tunai" and one wallet that the user named "Tunai (2)"
- **WHEN** the sync is complete
- **THEN** all phones show "Tunai", "Tunai (2)" and "Tunai (3)", and the wallet with the name from the user keeps "Tunai (2)"

#### Scenario: A name of 50 characters
- **GIVEN** two wallets have the same name of 50 characters
- **WHEN** the sync is complete
- **THEN** the second name has the first 46 characters and " (2)", and this is 50 characters

#### Scenario: A name that is in use
- **GIVEN** the phones show "Tunai" and "Tunai (2)"
- **WHEN** the user adds a wallet with the name "Tunai" or "Tunai (2)"
- **THEN** the app refuses the name as in stage 1

#### Scenario: The same name in two types
- **GIVEN** HP A has the own category "Bonus kantor" for income, and HP B has the own category "Bonus kantor" for expenses
- **WHEN** the two sets come together
- **THEN** the two categories keep their names without a number

### Requirement: A repeated send stores a record one time
When a send stops and the phone repeats it, each change SHALL be stored one time (SINK-4).

#### Scenario: The connection stops before the answer
- **GIVEN** HP A sends 10 records, and the connection stops after the server stored them and before HP A gets the answer
- **WHEN** HP A sends them again
- **THEN** the server and HP B have each of the 10 records one time

#### Scenario: The app stops in the middle of a send
- **GIVEN** HP A has 10 unsent records
- **WHEN** a tester closes the app after a part of the send and opens it again
- **THEN** HP A sends the rest, and HP B has the 10 records one time

#### Scenario: Two sends at the same time
- **WHEN** the user taps "Sinkronkan sekarang" two times quickly while the app already sends
- **THEN** each change is stored one time

### Requirement: The page "Sinkronisasi" shows the true state
The page SHALL always show the time of the last sync and the number of unsent changes (SINK-8). It SHALL have the button "Sinkronkan sekarang". The state "no internet" SHALL NOT look like an error. A percentage SHALL NOT show when it is not true.

#### Scenario: No internet
- **GIVEN** the last sync was on 21 December at 18.40, the phone is in airplane mode, and 2 changes wait
- **WHEN** the user opens "Sinkronisasi"
- **THEN** the page shows "Catatanmu aman di HP ini", "Terakhir tersinkron" with "21 Des, 18.40" and "Belum terkirim" with "2 perubahan"

#### Scenario: Sync now
- **GIVEN** 2 changes wait, and the phone has internet
- **WHEN** the user taps "Sinkronkan sekarang"
- **THEN** the page shows "Mengirim catatanmu", and after the send it shows "Semua sudah tersinkron", the new time and "Tidak ada"

#### Scenario: Sync now without internet
- **GIVEN** the phone is in airplane mode, and 2 changes wait
- **WHEN** the user taps "Sinkronkan sekarang"
- **THEN** the page shows "Sedang tanpa internet. Perubahan dikirim setelah HP ini tersambung lagi.", and the last time and the 2 changes stay

#### Scenario: The server does not answer
- **GIVEN** the phone has internet, a test stops the server, and 2 changes wait
- **WHEN** the user taps "Sinkronkan sekarang"
- **THEN** the page tells that the server cannot be reached and that the records are safe on the phone (text in work)
- **AND** the last time and the 2 changes stay, and the app sends them when the server works again

#### Scenario: One record changes two times
- **GIVEN** the phone is in airplane mode, and all changes are sent
- **WHEN** the user changes "Kopi" to Rp 25.000 and then to Rp 30.000
- **THEN** "Belum terkirim" shows "1 perubahan", and after the sync HP B has Rp 30.000

#### Scenario: Before the first sync
- **GIVEN** the sync never completed
- **WHEN** the user opens "Sinkronisasi"
- **THEN** the page tells that no sync is complete (text in work) and does not show a time

### Requirement: The server cannot read the records
The phone SHALL lock all synced data before it sends it (SINK-14). The server and its operators SHALL NOT be able to read an amount, a name, a category, a wallet or a date. This SHALL be the same for each user with an active sync. No setting SHALL send readable records.

#### Scenario: Search for the sample record
- **GIVEN** HP A synced "Kopi" of Rp 20.000 with the category "Makan" from "Tunai" on 21 December 2026, and HP A also synced a record with a unique test name and a unique test amount
- **WHEN** a tester searches the server database, its logs and a backup of it
- **THEN** the tester does not find the names, the amounts, the category, the wallet or the date of these records

#### Scenario: Each type of data is locked
- **GIVEN** HP A synced each type of data of the requirement "Two phones have the same data", each with a unique test text
- **WHEN** a tester searches the same places
- **THEN** the tester finds none of these texts

#### Scenario: Look at the network
- **WHEN** a tester reads the content of each request that HP A sends for the sync
- **THEN** no request has a readable name, amount, category, wallet or date of a record

### Requirement: The phone refuses damaged data
When data from the server is damaged or changed by another party, the phone SHALL refuse it and SHALL tell the user (SINK-20). The records on the phone SHALL NOT change, and the other records SHALL still sync.

#### Scenario: One damaged record
- **GIVEN** HP A sent "Kopi", "Bensin" and "Parkir", and a tester changed one byte of the locked "Bensin" on the server
- **WHEN** HP B syncs
- **THEN** HP B gets "Kopi" and "Parkir", refuses the damaged data and tells the user (screen in work)
- **AND** all records that were on HP B are the same

#### Scenario: Two records change places
- **GIVEN** a tester exchanged the locked content of "Kopi" and "Bensin" on the server
- **WHEN** HP B syncs
- **THEN** HP B refuses the two contents and does not show one record with the content of the other

#### Scenario: An old version comes again
- **GIVEN** "Kopi" changed from Rp 20.000 to Rp 25.000, and the two phones have Rp 25.000
- **WHEN** a tester puts the old locked version in place of the new one on the server, and HP B syncs
- **THEN** HP B still has Rp 25.000

#### Scenario: The message is private
- **WHEN** the phone refuses data
- **THEN** the logs and the error reports have no name and no amount (PRIV-1)

### Requirement: The phone finds missing changes
When changes are missing on the server, the phones SHALL first try to repair this by a new send (SINK-21). When changes are still missing, the app SHALL tell the user that a part of the changes of another phone did not arrive, and SHALL name that phone. The records on the phone SHALL NOT change.

#### Scenario: The phones repair the server
- **GIVEN** HP A and HP B are in sync, and a tester puts back an older server backup without the last 3 changes of HP A
- **WHEN** HP A and HP B connect
- **THEN** HP A sends the 3 changes again, each phone has each change one time, and no phone shows a message about missing changes

#### Scenario: The changes stay missing
- **GIVEN** HP B sent 3 changes, a tester deleted the second one on the server before HP A got it, and HP B is not available
- **WHEN** HP A syncs and the repair is not possible
- **THEN** HP A tells that a part of the changes of the other phone did not arrive, and names HP B (screen in work)
- **AND** the records that were on HP A do not change, and HP A gets the other 2 changes

#### Scenario: The missing change arrives later
- **GIVEN** HP A shows this message
- **WHEN** HP B connects and sends the change again
- **THEN** HP A has the change one time, and the message goes away

#### Scenario: The other phone is only offline
- **GIVEN** HP B has 5 records that it did not send
- **WHEN** HP A syncs
- **THEN** HP A shows no message about missing changes

#### Scenario: A permanent removal is not a missing change
- **GIVEN** "Kopi" was in the trash for 30 days, and the app removed it permanently (CAT-6)
- **WHEN** a new phone opens the records of the account
- **THEN** the new phone does not have "Kopi" and shows no message about missing changes

### Requirement: An app that is too old stops the sync safely
When another phone or the server uses a newer data format that this app cannot read, the app SHALL stop the sync on this phone and SHALL ask the user to update the app (SINK-8, CAT-9). The app SHALL NOT change or delete a record because of this. The user SHALL be able to continue to record.

#### Scenario: Another phone has a newer app
- **GIVEN** HP B sent a change in a newer format, and HP A has an old app and 2 unsent changes
- **WHEN** HP A syncs
- **THEN** HP A tells that an update of the app is necessary (text in work), and does not show "Semua sudah tersinkron"
- **AND** all records and the 2 changes on HP A stay, and the user can save a new record

#### Scenario: After the update
- **GIVEN** HP A shows this message
- **WHEN** the user updates the app and HP A syncs
- **THEN** HP A has the change of HP B one time and sends its own changes one time
