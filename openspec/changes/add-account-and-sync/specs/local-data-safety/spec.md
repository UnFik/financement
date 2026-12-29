# Spec Delta

## MODIFIED Requirements

### Requirement: The app works without internet
A user SHALL be able to use all parts of the app that exist without internet, except the steps that need the server (CAT-9, SINK-1). These steps are the account, the start and the stop of the sync, the access for a new phone, the removal of a phone and a new recovery code. With an active sync, no record SHALL be lost or double when the internet comes back. The app SHALL NOT show a network error on a page that does not need the server.

#### Scenario: Record without internet
- **GIVEN** the app is open, the phone is in airplane mode, and "Tunai" has Rp 100.000
- **WHEN** the user saves an expense of Rp 25.500 from "Tunai"
- **THEN** the balance is Rp 74.500, and "Transaksi" shows the record

#### Scenario: Change, delete and restore without internet
- **GIVEN** the phone is in airplane mode, and "Tunai" has Rp 74.500 after an expense of Rp 25.500
- **WHEN** the user changes the amount to Rp 20.000, deletes the record and restores it
- **THEN** the balance is Rp 80.000, then Rp 100.000 and then Rp 80.000

#### Scenario: The internet comes back
- **GIVEN** the user saved two records in airplane mode
- **WHEN** the phone gets internet again
- **THEN** "Transaksi" still has each of the two records one time

#### Scenario: The internet comes back with an active sync
- **GIVEN** the sync is active on HP A and HP B, and in airplane mode the user saved "Kopi" of Rp 20.000, changed "Bensin" to Rp 50.000 and deleted "Parkir" on HP A
- **WHEN** HP A gets internet again and the sync is complete
- **THEN** the two phones have "Kopi" one time, "Bensin" of Rp 50.000 and "Parkir" in the trash, with the same balances

#### Scenario: Signed in, but without internet
- **GIVEN** the user is signed in, and the phone is in airplane mode
- **WHEN** the user closes the app, opens it again and saves a record
- **THEN** the app opens all records without a new sign-in, and it saves the record

### Requirement: The records stay on the phone
The app SHALL send no wallet, no record, no category and no favorite from the phone before the user starts the sync and completes its steps (PRD 5.1, PRIV-7, SINK-15, SINK-22). After the start, it SHALL send this data only in locked form (SINK-14).

#### Scenario: Use the app with internet
- **GIVEN** the phone has internet and no active sync, and a tester looks at the network traffic of a release version
- **WHEN** the tester makes a wallet, a record and a favorite
- **THEN** the app sends none of this data

#### Scenario: Signed in without the sync
- **GIVEN** the user is signed in and did not start the sync
- **WHEN** the user makes a wallet, a record and a favorite
- **THEN** the app sends none of this data
