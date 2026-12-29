# Spec Delta

## ADDED Requirements

### Requirement: The update to bills keeps the data of stages 1 to 3
An update from an app of stage 1, 2 or 3 SHALL keep all data and the state of the sync (CAT-9). This includes the limits, moves, refunds, given warnings, the trash, the history, the unsent changes and the decisions that wait. After the update, the app SHALL have no bill and no schedule. When the change of the storage fails, the app SHALL change nothing and SHALL show an error.

#### Scenario: Update from stage 3
- **GIVEN** an app of stage 3 has the start day 25, four limits of Rp 6.500.000 with a move of Rp 180.000, a refund of Rp 100.000 and a use of Rp 5.508.000
- **WHEN** the user updates the app
- **THEN** each limit, the move, the refund, each balance and "Terpakai 85%" are the same as before
- **AND** "Tagihan" shows "Belum ada tagihan", and "Transaksi rutin" shows "Belum ada jadwal"

#### Scenario: Update with unsent changes
- **GIVEN** an app of stage 3 has an active sync, 3 unsent changes and one limit with two versions
- **WHEN** the user updates the app and it syncs
- **THEN** the 3 changes arrive on the other phone one time, the limit still waits for a decision, and the app does not ask for the password, the recovery code or the consent

#### Scenario: Update from stage 1
- **GIVEN** an app of stage 1 has wallets, a split expense, a transfer with a fee and a record in the trash
- **WHEN** the user updates the app directly to stage 4
- **THEN** each item and each balance is the same as before

#### Scenario: The change of the storage stops
- **GIVEN** a test stops the change of the storage at each of its steps
- **WHEN** the app opens again
- **THEN** the data is the same as before the update, or the update is complete, and no record is lost or double
