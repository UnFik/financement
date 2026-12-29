# Spec Delta

## Purpose

Gives the user a random code that can open the locked records when no old phone is available. The user must store it before the first record leaves the phone.

## ADDED Requirements

### Requirement: The first start of the sync makes a recovery code
At the first start of the sync, the app SHALL make a random recovery code and SHALL ask the user to store it (SINK-15). The app SHALL explain that nobody can open the records on the server when all phones and the code are lost.

#### Scenario: See the code
- **GIVEN** the user gave consent for the sync
- **WHEN** the step with the recovery code opens
- **THEN** the page shows the code, asks the user to store it, and tells that nobody, also not the team, can open the records without a phone or the code (screen in work)

#### Scenario: Two accounts
- **WHEN** a tester starts the sync for two new accounts
- **THEN** the two codes are different

#### Scenario: The code stays private
- **GIVEN** a tester knows the code
- **WHEN** the tester searches the database, the logs and a backup of the server and the logs of the app
- **THEN** the code is not there (PRIV-1, SINK-14)

### Requirement: The user types a part of the code before the first send
The app SHALL send the first record only after the user types the requested part of the code correctly (SINK-15). The user SHALL NOT be able to skip this step.

#### Scenario: Correct part
- **GIVEN** the phone has 40 records, and the app asks for a part of the code
- **WHEN** the user types this part correctly
- **THEN** the app locks and sends the 40 records and shows the state of the sync

#### Scenario: Wrong part
- **WHEN** the user types a wrong part
- **THEN** the app tells that the part is not correct (text in work), lets the user see the code again, and sends nothing

#### Scenario: Try to skip
- **GIVEN** the app asks for a part of the code
- **WHEN** the user goes back, or closes the app and opens it again
- **THEN** the server has no record, the sync is not active, and "Sinkronisasi" leads the user to the step with the code
- **AND** the user can still record on the phone

#### Scenario: The internet stops during the step
- **GIVEN** the user typed the part correctly, and the phone lost its internet
- **WHEN** the app cannot send
- **THEN** the page shows 40 records that wait and shows no error state, and the app sends them when the internet comes back

### Requirement: A phone with the records can make a new code
A phone that can open the records SHALL be able to make a new recovery code after the user enters the account password (SINK-19). The user SHALL type the requested part of the new code. The old code SHALL be invalid immediately after this step, and SHALL work until then. In this stage the password is the only check, because the app lock does not exist.

#### Scenario: Make a new code
- **GIVEN** HP A can open the records and has internet
- **WHEN** the user selects a new recovery code and enters the correct password
- **THEN** the app shows a new code that is different from the old one, asks the user to store it and then asks for a part of it
- **AND** after the correct part, the app shows "Kode baru sudah berlaku"

#### Scenario: Wrong part of the new code
- **GIVEN** the app asks for a part of the new code
- **WHEN** the user types a wrong part
- **THEN** the app tells that the part is not correct (text in work) and lets the user see the new code again
- **AND** the old code still works, and the new code opens nothing

#### Scenario: Stop before the user types the part
- **GIVEN** the app shows the new code
- **WHEN** the user goes back, closes the app, or waits longer than 10 minutes
- **THEN** the old code still works, the new code opens nothing, and the app does not tell the user to keep the new code
- **AND** a new try asks for the password again

#### Scenario: The old code after the change
- **GIVEN** the user made a new code and typed the requested part correctly
- **WHEN** a person signs in on a new phone and enters the old code, and then the new code
- **THEN** the old code opens nothing, and the new code opens the records

#### Scenario: The other phones after the change
- **GIVEN** HP A and HP B can open the records
- **WHEN** the user makes a new code on HP A and then saves "Kopi" of Rp 20.000
- **THEN** HP B gets "Kopi" without a QR and without a code
- **AND** HP B tells that the recovery code was replaced (SINK-23)

#### Scenario: Wrong password
- **WHEN** the user enters a wrong password
- **THEN** the app shows no new code, and the old code still works
- **AND** the attempt counts for the limit of this phone in the spec `server-access`

#### Scenario: No internet
- **GIVEN** HP A is in airplane mode
- **WHEN** the user asks for a new code
- **THEN** the app tells that this step needs internet (text in work), and the old code still works

#### Scenario: The connection stops during the change
- **GIVEN** a test stops the connection while the server gets the change
- **WHEN** the connection comes back
- **THEN** exactly one code works, and it is the code that the app tells the user to keep

#### Scenario: A locked phone
- **GIVEN** a phone is signed in but its records are locked
- **WHEN** the user looks for a new recovery code
- **THEN** the app does not offer it, and the server refuses the request of this phone

#### Scenario: The text does not promise too much
- **WHEN** the user reads the page with the new code
- **THEN** it tells that the old code no longer opens the records from the server, and it does not tell that an older copy in other hands is safe (text in work)
