# Spec Delta

## Purpose

Makes sure that each account reads and changes only its own data. The server applies the rule itself, also when a request does not come from the app.

## ADDED Requirements

### Requirement: An account cannot read or change data of another account
The server SHALL refuse each request of one account for data of another account (AMAN-2). The tests SHALL send the requests directly to the server, for each data type. The data types are: account and email, synced data, phones, locked keys, state of the sync, and the start of a new phone. Shared wallets come in stage 9.

#### Scenario: Read
- **GIVEN** "sari@example.com" and "budi@example.com" have an account, and a tester knows the identifiers of the data of Sari
- **WHEN** the tester reads each data type of Sari with the session of Budi
- **THEN** the server gives no data of Sari, and the answer is the same as for data that does not exist

#### Scenario: Change and delete
- **GIVEN** the same two accounts
- **WHEN** the tester changes and deletes each data type of Sari with the session of Budi
- **THEN** the server refuses each request, and the data of Sari does not change

#### Scenario: Write with the identifier of another account
- **GIVEN** a tester knows the identifier of "Kopi" of Sari
- **WHEN** the tester sends new data with this identifier with the session of Budi
- **THEN** "Kopi" of Sari does not change, and the phones of Sari get nothing from Budi

#### Scenario: All data types have a test
- **WHEN** a new data type of the server has no read, change and delete test for two accounts
- **THEN** the automatic check fails

### Requirement: The server refuses a request without a valid session
The server SHALL refuse a request for personal data without a valid session (AMAN-2). After a sign-out, a reset or a deletion of the account, the old session SHALL NOT work (AMAN-4, SINK-13, DATA-5).

#### Scenario: No session
- **WHEN** a tester sends a request for each data type without a session or with a changed session
- **THEN** the server refuses each request and gives no personal data

#### Scenario: An old session
- **GIVEN** a tester kept a session from before a sign-out, a sign-out of all devices, a reset or a deletion of the account
- **WHEN** the tester uses it
- **THEN** the server refuses each request

### Requirement: The server stores no readable secret
The database, the logs and a backup of the server SHALL NOT have a readable password, recovery code, session or link of an email (AMAN-1, SINK-14). The logs SHALL NOT have the content of a request (PRIV-1).

#### Scenario: Search for the secrets
- **GIVEN** a tester made an account, signed in, asked for a reset and started the sync, and knows each secret
- **WHEN** the tester searches the database, the logs and a backup of the server
- **THEN** the tester finds none of the secrets

#### Scenario: Search after an error
- **GIVEN** a test makes a request fail in the server
- **WHEN** the tester reads the logs
- **THEN** they have no password, session, link or content of the request

### Requirement: A locked phone cannot take over the records
A phone with a sign-in but without access to the records SHALL NOT be able to give access to a phone or to replace the recovery code (SINK-16, SINK-19). Before a phone gives access, it SHALL check that the new phone is the one with the scanned QR. A new phone without the QR or the recovery code SHALL NOT get access.

#### Scenario: A person has only the email and the password
- **GIVEN** a person signs in as Sari on an unknown phone and has no QR scan and no recovery code
- **WHEN** the person asks the server to give access or to replace the recovery code
- **THEN** the server refuses it, the records stay locked, and the phones of Sari still open their records

#### Scenario: The server puts a phone in the list
- **GIVEN** a tester adds an unknown phone directly in the server database
- **WHEN** HP A of Sari syncs and saves "Kopi" of Rp 20.000
- **THEN** the unknown phone cannot open "Kopi"
