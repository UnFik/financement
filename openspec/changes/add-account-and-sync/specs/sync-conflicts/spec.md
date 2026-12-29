# Spec Delta

## Purpose

Protects a record when two phones change it without internet. The app keeps each version, and the user decides.

## ADDED Requirements

### Requirement: The app keeps the two versions of a record
When two phones change the same record offline, the app SHALL keep the two versions and SHALL ask the user to select one (SINK-5, UMUM-5). Until the selection, all connected phones SHALL use the version that the server received first and SHALL mark the record. A transfer with its fee and a split expense are each one record. Question Q-3 of the proposal contains the rule for a wallet, a category and a favorite.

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
- **GIVEN** a third phone changed "Kopi" offline to Rp 35.000
- **WHEN** the three phones connect
- **THEN** the app keeps the three versions, and the user can select each of them (screen in work)

#### Scenario: A transfer with a fee
- **GIVEN** a transfer of Rp 50.000 with a fee of Rp 2.500 changes offline to Rp 60.000 on HP A and to a fee of Rp 5.000 on HP B
- **WHEN** the user selects the version of HP A
- **THEN** each phone has the transfer of Rp 60.000 with the fee of Rp 2.500, and the two wallets have the balances of this version

### Requirement: A deletion and a change need a decision
When one phone deletes a record and another phone changes it offline, the record SHALL NOT be lost silently (SINK-6, UMUM-5). The user SHALL select to keep it or to delete it. Question Q-1 of the proposal tells which state the other phones use before the decision.

#### Scenario: See the question
- **GIVEN** "Bensin" of Rp 40.000 changes offline to Rp 50.000 on HP A, and HP B deletes it offline
- **WHEN** the two phones connect in any order
- **THEN** HP A shows "Pertahankan Bensin?", "Catatan ini tidak akan hilang sebelum kamu memilih." and the buttons "Pertahankan Rp 50.000" and "Hapus di semua HP"
- **AND** the version of Rp 50.000 and the deletion stay stored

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

#### Scenario: The change arrives after the permanent removal
- **GIVEN** HP B deleted "Bensin" and removed it permanently after 30 days, and HP A changed it to Rp 50.000 while HP A was offline for that time
- **WHEN** HP A connects
- **THEN** the app asks the same question and does not remove "Bensin" from HP A before the decision

### Requirement: The app shows how many records need a decision
The page "Sinkronisasi" SHALL show the number and the list of the records that need a decision (SINK-5, SINK-6). The mark on a record SHALL NOT be only a colour (AKSES-1).

#### Scenario: Two records wait
- **GIVEN** "Kopi" has two versions, and "Bensin" was deleted on another phone
- **WHEN** the user opens "Sinkronisasi"
- **THEN** the page shows "2 catatan perlu dipilih", "Kopi" with "Nominalnya berbeda" and "Bensin" with "Dihapus di HP lain", each with "Pilih"

#### Scenario: Close the question
- **GIVEN** the page "Pilih versi" is open
- **WHEN** the user goes back without a selection
- **THEN** the two versions stay, the record keeps its mark, and the user can continue to record

#### Scenario: No record waits
- **WHEN** the user completed all decisions and the sync
- **THEN** the page shows "Semua sudah tersinkron", and no record has a mark
