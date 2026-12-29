# Spec Delta

## ADDED Requirements

### Requirement: The update to budgets keeps the data of stages 1 and 2
An update from an app of stage 1 or stage 2 SHALL keep all data and the state of the sync (CAT-9). This includes the trash, the history, the unsent changes and the decisions that wait. After the update, the app SHALL have the start day 1, no limit and no refund. When the change of the storage fails, the app SHALL change nothing and SHALL show an error.

#### Scenario: Update from stage 1
- **GIVEN** an app of stage 1 has wallets, a split expense of Rp 100.000, a transfer of Rp 50.000 with a fee of Rp 2.500, an adjustment, an archived category, a favorite, a changed record and a record in the trash
- **WHEN** the user updates the app
- **THEN** each item, each balance, the history and "Sisa … hari" are the same as before
- **AND** "Anggaran" shows "Belum ada batas", and "Awal bulan" shows "Tanggal 1"

#### Scenario: Update from stage 2 with unsent changes
- **GIVEN** an app of stage 2 has an active sync, 3 unsent changes and one record with two versions
- **WHEN** the user updates the app and it syncs
- **THEN** the 3 changes arrive on the other phone one time, the record still waits for a decision, and the app does not ask for the password, the recovery code or the consent

#### Scenario: Old records count immediately
- **GIVEN** the app of stage 1 has expenses of Rp 420.000 in "Hiburan" in the current month
- **WHEN** the user updates the app and adds a limit of Rp 1.000.000 for "Hiburan"
- **THEN** the card shows 42% and "Sisa Rp 580.000"

#### Scenario: The change of the storage stops
- **GIVEN** a test stops the change of the storage at each of its steps
- **WHEN** the app opens again
- **THEN** the data is the same as before the update, or the update is complete, and no record is lost or double
