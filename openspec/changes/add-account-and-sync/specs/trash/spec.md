# Spec Delta

## MODIFIED Requirements

### Requirement: The app removes a record after 30 days
Thirty local days after the deletion, the app SHALL remove the record and its history permanently (CAT-6, PRD 4.4). The app SHALL do this at the start of the app and at the start of a new day. The balances SHALL stay the same. With an active sync, the removal SHALL NOT lose an unsent deletion or an unsent restore (CAT-9). A record that waits for a decision SHALL stay until the user decides (SINK-6).

#### Scenario: Day 30
- **GIVEN** the user deleted "Kopi" 30 days ago
- **WHEN** the user opens the app
- **THEN** the trash does not have "Kopi", nobody can restore it, and all balances stay the same

#### Scenario: The app was closed for a long time
- **GIVEN** the user deleted "Kopi" and did not open the app for 40 days
- **WHEN** the user opens the app
- **THEN** the trash does not have "Kopi", and all balances stay the same

#### Scenario: Day 30 on two phones
- **GIVEN** the sync is active, and the user deleted "Kopi" on HP A 30 days ago
- **WHEN** the user opens the app on HP A and HP B
- **THEN** the trash of the two phones does not have "Kopi", and it does not come back after a sync

#### Scenario: The deletion was not sent for 30 days
- **GIVEN** the user deleted "Kopi" on HP A, HP A had no internet for 30 days, and HP B still has "Kopi"
- **WHEN** HP A connects
- **THEN** "Kopi" is not in "Transaksi" on the two phones, and the balances are the same

#### Scenario: A restore from day 29 arrives on day 31
- **GIVEN** the user restored "Kopi" on HP A without internet 29 days after the deletion, and HP B removed "Kopi" on day 30
- **WHEN** HP A connects on day 31
- **THEN** the two phones have "Kopi" in "Transaksi", and the balances are the same

#### Scenario: A decision waits on day 30
- **GIVEN** "Bensin" was deleted on HP B and changed on HP A, and the user did not decide for 30 days
- **WHEN** the user opens the app
- **THEN** the app still has the changed version and still asks the user
