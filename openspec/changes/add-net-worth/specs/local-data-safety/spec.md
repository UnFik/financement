# Spec Delta

## ADDED Requirements

### Requirement: The update to the net worth keeps the data of stages 1 to 4
An update from an app of stage 1, 2, 3 or 4 SHALL keep all data and the state of the sync (CAT-9). This includes bills, payments, schedules, limits, the trash, the history, unsent changes and decisions that wait. After the update, the app SHALL have no target, debt, receivable or investment, and no total SHALL change. When the change of the storage fails, the app SHALL change nothing and SHALL show an error.

#### Scenario: Update from stage 4
- **GIVEN** an app of stage 4 has "Cicilan motor" with three payments of Rp 620.000, "Keluar" of Rp 6.128.000 and "Saldo pribadi" of Rp 28.400.000
- **WHEN** the user updates the app
- **THEN** the payments, "Keluar", "Saldo pribadi" and each budget are the same as before
- **AND** "Kekayaan pribadi" shows the wallets and the credit cards only

#### Scenario: Update with unsent changes
- **GIVEN** an app of stage 4 has an active sync, 3 unsent changes and one bill with two versions
- **WHEN** the user updates the app and it syncs
- **THEN** the 3 changes arrive one time, the bill still waits for a decision, and the app does not ask for the password, the recovery code or the consent

#### Scenario: Update from stage 1
- **GIVEN** an app of stage 1 has wallets, a split expense, a transfer with a fee and a record in the trash
- **WHEN** the user updates the app directly to stage 5
- **THEN** each item and each balance is the same as before

#### Scenario: The change of the storage stops
- **GIVEN** a test stops the change of the storage at each of its steps
- **WHEN** the app opens again
- **THEN** the data is the same as before the update, or the update is complete, and no record is lost or double
