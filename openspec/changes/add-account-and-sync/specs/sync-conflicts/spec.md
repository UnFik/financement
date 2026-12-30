# Spec Delta

## Purpose

Protects a record, a wallet, a category and a favorite when two phones change it without internet. The app keeps each version, and the user decides.

## ADDED Requirements

### Requirement: The app keeps the two versions of a record
When two phones change the same record offline, the app SHALL keep the two versions and SHALL ask the user to select one (SINK-5, UMUM-5). Until the selection, all connected phones SHALL use the version that the server received first and SHALL mark the record. A transfer with its fee and a split expense are each one record. The same rule for a wallet, a category and a favorite is in the next requirement.

#### Scenario: The version of the other phone arrives first
- **GIVEN** "Tunai" has Rp 80.000 after "Kopi" of Rp 20.000 on the two phones, HP A changes it offline to Rp 25.000, and HP B changes it offline to Rp 30.000
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones show "Kopi" of Rp 30.000 with a mark, and "Tunai" has Rp 70.000
- **AND** HP A shows "Mana yang benar?", "HP ini" with "Rp 25.000", "HP lain" with "Rp 30.000" and "Sampai kamu memilih, semua HP memakai Rp 30.000."

#### Scenario: The order is different
- **GIVEN** the same two changes
- **WHEN** HP A connects first and then HP B connects
- **THEN** the two phones show Rp 25.000 with a mark, and "Tunai" has Rp 75.000

#### Scenario: The clock does not decide
- **GIVEN** the same two changes, and the clock of HP A is one day ahead
- **WHEN** HP B connects first
- **THEN** the two phones use Rp 30.000 until the selection

#### Scenario: Select a version
- **GIVEN** the two phones use Rp 30.000, and the page "Pilih versi" is open on HP A
- **WHEN** the user taps "Pakai Rp 25.000 dari HP ini"
- **THEN** after the sync the two phones show Rp 25.000 without a mark, and "Tunai" has Rp 75.000
- **AND** the history of the record has the two versions

#### Scenario: Select without internet
- **GIVEN** the page "Pilih versi" is open on HP A in airplane mode
- **WHEN** the user selects Rp 25.000
- **THEN** HP A uses Rp 25.000, and HP B gets the selection after HP A connects

#### Scenario: Different selections on two phones
- **GIVEN** the two phones are offline, and the user selects Rp 25.000 on HP A and Rp 30.000 on HP B
- **WHEN** the two phones connect
- **THEN** no version is lost, and the app asks again with the same rule

#### Scenario: Different fields
- **GIVEN** HP A changes only the amount of "Kopi" offline, and HP B changes only its name to "Kopi susu" offline
- **WHEN** the two phones connect
- **THEN** the app keeps the two versions and asks the user, and it does not mix them by itself

#### Scenario: Equal changes
- **GIVEN** the two phones change "Kopi" offline to the same values
- **WHEN** the two phones connect
- **THEN** the record has these values, and the app does not ask

#### Scenario: Three phones
- **GIVEN** HP A, HP B and HP C changed "Kopi" offline to Rp 25.000, Rp 30.000 and Rp 35.000
- **WHEN** HP B connects first, and then HP A and HP C connect
- **THEN** the three phones use Rp 30.000 with a mark, and the page shows the three versions, and the user can select each of them (screen in work)
- **AND** after the selection of Rp 35.000, the three phones show Rp 35.000 without a mark, and the history has the three versions

#### Scenario: A transfer with a fee
- **GIVEN** a transfer of Rp 50.000 with a fee of Rp 2.500 changes offline to Rp 60.000 on HP A and to a fee of Rp 5.000 on HP B
- **WHEN** the user selects the version of HP A
- **THEN** each phone has the transfer of Rp 60.000 with the fee of Rp 2.500, and the two wallets have the balances of this version

### Requirement: The app keeps the two versions of a wallet, a category and a favorite
When two phones change the same wallet, category or favorite offline, the app SHALL obey the same rule as for a record (SINK-5). A wallet and a category cannot be deleted in this stage. A move to the archive is a change of the item, and this rule is also for it. The texts of these pages are in work.

#### Scenario: The opening balance of a wallet
- **GIVEN** "Tunai" has an opening balance of Rp 100.000 and no record, HP A changes it offline to Rp 150.000, and HP B changes it offline to Rp 120.000
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones show "Tunai" with Rp 120.000 and a mark, and the app asks the user to select Rp 150.000 or Rp 120.000
- **AND** after the selection of Rp 150.000, the two phones show Rp 150.000 without a mark, and "Saldo pribadi" is the same on the two phones

#### Scenario: The records of a wallet with two versions
- **GIVEN** "Tunai" has two versions and waits for a selection
- **WHEN** the user saves an expense of Rp 20.000 from "Tunai"
- **THEN** the app saves it, and the expense stays after each of the two selections

#### Scenario: The name of a category
- **GIVEN** the own category "Kopi kantor" gets the name "Kopi kerja" offline on HP A and the name "Ngopi" offline on HP B
- **WHEN** the two phones connect
- **THEN** the two phones show the name that the server received first, with a mark, and the user can select each name
- **AND** the records of the category stay in it after the selection

#### Scenario: A change against the archive
- **GIVEN** HP A changes the name of the own category "Kopi kantor" offline, and HP B moves this category to the archive offline
- **WHEN** the two phones connect
- **THEN** the app keeps the two versions and asks the user, and it does not mix them by itself

#### Scenario: The name of a favorite
- **GIVEN** the favorite "Kopi" gets the name "Kopi susu" offline on HP A and the name "Kopi hitam" offline on HP B
- **WHEN** the two phones connect
- **THEN** the two phones show the name that the server received first, with a mark, and the user can select each name
- **AND** no old record changes its name

#### Scenario: The use of a favorite is not a change
- **GIVEN** the two phones use the favorite "Kopi" offline at different times, and nobody changes its name
- **WHEN** the two phones connect
- **THEN** the app does not ask, and the two phones have the same order of favorites

#### Scenario: Three versions of a wallet
- **GIVEN** three phones changed the opening balance of "Tunai" offline to Rp 150.000, Rp 120.000 and Rp 130.000
- **WHEN** the three phones connect
- **THEN** the page shows the three versions, and the user can select each of them (screen in work)

### Requirement: The balance date stays correct after a sync
After a sync, the app SHALL NOT show a balance date after the date of the first record of the wallet (owner decision 73). When the stored date is later, the app SHALL show the date of the first record. A record in the trash SHALL NOT count. The opening amount and the balance SHALL stay the same. The app SHALL NOT make a change or a question because of this rule.

#### Scenario: An earlier record from a different phone
- **GIVEN** "Tunai" has a balance date of 1 December 2026, an opening balance of Rp 100.000 and no record
- **AND** HP A changes the balance date offline to 20 December 2026, and HP B saves an expense of Rp 20.000 on 19 December 2026 offline
- **WHEN** the two phones connect
- **THEN** the two phones show the balance date 19 December 2026, the opening balance Rp 100.000 and the balance Rp 80.000
- **AND** no phone asks the user, and no phone has a new change to send

#### Scenario: The user selects the later date
- **GIVEN** "Tunai" has two versions with the balance dates 1 December 2026 and 20 December 2026, and its first record is on 19 December 2026
- **WHEN** the user selects the version of 20 December 2026
- **THEN** the two phones show the balance date 19 December 2026, and the mark goes away

#### Scenario: The first record goes to the trash
- **GIVEN** the stored balance date is 20 December 2026, the app shows 19 December 2026, and the only record before 20 December is on 19 December
- **WHEN** the user moves this record to the trash
- **THEN** the app shows the balance date 20 December 2026

#### Scenario: Change only the name of the wallet
- **GIVEN** the stored balance date is 20 December 2026, and the app shows 19 December 2026
- **WHEN** the user changes only the name of the wallet and saves
- **THEN** the change has the new name and the stored balance date 20 December 2026

### Requirement: A deletion and a change need a decision
When one phone deletes a record or a favorite and another phone changes it offline, the item SHALL NOT be lost silently (SINK-6, UMUM-5). Until the decision, all connected phones SHALL show the changed version with a mark, and the balances SHALL include it. The user SHALL select to keep it or to delete it.

#### Scenario: See the question
- **GIVEN** "Bensin" of Rp 40.000 changes offline to Rp 50.000 on HP A, and HP B deletes it offline
- **WHEN** the two phones connect in any order
- **THEN** HP A shows "Pertahankan Bensin?", "Catatan ini tidak akan hilang sebelum kamu memilih." and the buttons "Pertahankan Rp 50.000" and "Hapus di semua HP"
- **AND** the version of Rp 50.000 and the deletion stay stored

#### Scenario: Before the decision
- **GIVEN** HP B deleted "Bensin" and connected first, so that "Bensin" was in the trash on HP B and HP C
- **WHEN** HP A connects with the change to Rp 50.000, and all phones sync
- **THEN** HP A, HP B and HP C show "Bensin" of Rp 50.000 in "Transaksi" with a mark, and not in the trash
- **AND** the balances are the same on the three phones and include Rp 50.000
- **AND** the user can decide on each of the three phones

#### Scenario: Keep the record
- **WHEN** the user taps "Pertahankan Rp 50.000"
- **THEN** after the sync, "Bensin" of Rp 50.000 is in "Transaksi" on the two phones, and the trash does not have it

#### Scenario: Delete the record
- **WHEN** the user taps "Hapus di semua HP"
- **THEN** after the sync, "Bensin" is in the trash on the two phones, and no balance includes it

#### Scenario: Two deletions
- **GIVEN** the two phones delete "Bensin" offline
- **WHEN** they connect
- **THEN** "Bensin" is in the trash one time, and the app does not ask

#### Scenario: Two changes and one deletion
- **GIVEN** HP A changes "Bensin" offline to Rp 50.000, HP C changes it offline to Rp 60.000, and HP B deletes it offline
- **WHEN** HP B connects first, then HP C and then HP A
- **THEN** all phones show Rp 60.000 with a mark, because this is the first changed version that the server received
- **AND** the page shows the two amounts and the deletion, and the user can select each of the three (screen in work)

#### Scenario: A deleted and changed favorite
- **GIVEN** HP A changes the favorite "Kopi" offline to "Kopi susu", and HP B deletes this favorite offline
- **WHEN** the two phones connect in any order
- **THEN** the two phones show the favorite "Kopi susu" with a mark, and the app asks the user to keep it or to delete it on all phones (text in work)
- **AND** after the selection to delete it, no phone has the favorite, and no old record changes

#### Scenario: A deleted favorite that another phone only used
- **GIVEN** HP A uses the favorite "Kopi" offline and does not change it, and HP B deletes this favorite offline
- **WHEN** the two phones connect in any order
- **THEN** no phone has the favorite, and the app does not ask
- **AND** the record that HP A made with the favorite stays

#### Scenario: A restore of a known deletion
- **GIVEN** "Bensin" is in the trash of the two phones
- **WHEN** the user restores it on HP A
- **THEN** after the sync, the two phones have "Bensin" in "Transaksi", and the app does not ask

#### Scenario: The change arrives after the permanent removal
- **GIVEN** HP B deleted "Bensin" and removed it permanently after 30 days, and HP A changed it to Rp 50.000 while HP A was offline for that time
- **WHEN** HP A connects
- **THEN** the app asks the same question and does not remove "Bensin" from HP A before the decision

### Requirement: The app shows how many items need a decision
The page "Sinkronisasi" SHALL show the number and the list of the records, wallets, categories and favorites that need a decision (SINK-5, SINK-6). The mark on an item SHALL NOT be only a colour (AKSES-1).

#### Scenario: Two records wait
- **GIVEN** "Kopi" has two versions, and "Bensin" was deleted on another phone
- **WHEN** the user opens "Sinkronisasi"
- **THEN** the page shows "2 catatan perlu dipilih", "Kopi" with "Nominalnya berbeda" and "Bensin" with "Dihapus di HP lain", each with "Pilih"

#### Scenario: A wallet and a record wait
- **GIVEN** "Kopi" and the wallet "Tunai" each have two versions
- **WHEN** the user opens "Sinkronisasi"
- **THEN** the page shows the number 2, and the list has "Kopi" and "Tunai", each with "Pilih"
- **AND** the text does not call the wallet a "catatan" (text in work)

#### Scenario: Close the question
- **GIVEN** the page "Pilih versi" is open
- **WHEN** the user goes back without a selection
- **THEN** the two versions stay, the record keeps its mark, and the user can continue to record

#### Scenario: The list of questions is not ready
- **GIVEN** one item waits for a selection
- **WHEN** the user opens "Sinkronisasi", and the app still reads the list
- **THEN** the page does not show "Semua sudah tersinkron", and then it shows the number 1

#### Scenario: No item waits
- **WHEN** the user completed all decisions and the sync
- **THEN** the page shows "Semua sudah tersinkron", and no item has a mark
