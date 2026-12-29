# Spec Delta

## Purpose

Tells the user honestly what goes to the server, what the server can see and how to stop, before the phone sends the first record.

## ADDED Requirements

### Requirement: The phone sends data only after the consent
The app SHALL send no wallet, record, category or favorite before the user gives consent for the sync (PRIV-7, PRD 2.6 and 5.2). The consent SHALL be a different step from the creation of the account. No choice SHALL be selected in advance.

#### Scenario: Give consent
- **GIVEN** the email is proved, and the phone has 40 records
- **WHEN** the user reads "Aktifkan sinkronisasi?" and taps "Izinkan dan sinkronkan"
- **THEN** the app opens the step with the recovery code, and it sends no record before that step is complete

#### Scenario: Refuse consent
- **GIVEN** the page "Aktifkan sinkronisasi?" is open
- **WHEN** the user taps "Tetap di HP ini" or goes back
- **THEN** the server has no record, the phone has all 40 records, and the user stays signed in
- **AND** the user can open the consent again from "Sinkronisasi"

#### Scenario: No answer
- **GIVEN** the page "Aktifkan sinkronisasi?" is open
- **WHEN** the user closes the app and opens it again
- **THEN** the consent is not given, and the server has no record

### Requirement: The consent tells purpose, data and storage time
The consent SHALL tell the purpose, the types of data, the storage time and the way to stop (PRD 5.2, UU PDP Pasal 21 and Pasal 9). It SHALL tell that the phone locks the records before it sends them (SINK-14).

#### Scenario: Read the consent
- **GIVEN** the phone has 40 records
- **WHEN** the consent page opens
- **THEN** it shows "Yang dikirim" with "40 catatan pribadi dan saldonya", "Gunanya" with "Cadangan, dan bisa dibuka di HP lain", and "Bisa dihentikan" with "Salinan di server bisa kamu hapus"
- **AND** it tells that the records are locked on the phone and that the server cannot read them (text in work)
- **AND** it tells the storage time of the active copy and of the server backup (text in work). The backup time waits for question Q-5 of the proposal

#### Scenario: Large text
- **GIVEN** the phone uses text of 200%
- **WHEN** the consent page opens
- **THEN** the user can read all text and use the two buttons (AKSES-3)

### Requirement: The consent tells what the server can see
The consent SHALL tell that the server can see the email, the sync times, the number and size of the data, and who shares a wallet with whom (PRIV-7). It SHALL tell that AI receipt photos do not use end-to-end encryption, because the AI must see the photo. The text SHALL NOT suggest that shared wallets or receipt photos are available in this stage (UMUM-3).

#### Scenario: Read what stays visible
- **WHEN** the user reads the consent page
- **THEN** it names each of these items (text in work)
- **AND** it does not tell that the server sees nothing

#### Scenario: Compare the text with the server
- **GIVEN** HP A and HP B synced the sample data
- **WHEN** a tester makes a list of all data about the user that the server can read
- **THEN** each type on the list is in the consent text

### Requirement: One consent is sufficient for one start of the sync
The app SHALL NOT ask for the consent again on a second phone of the same account while the sync is active. After the user stops the sync, a new start SHALL ask for the consent again (PRD 5.2).

#### Scenario: Second phone
- **GIVEN** the user gave consent on HP A
- **WHEN** the user signs in on HP B and opens the records
- **THEN** HP B does not show "Aktifkan sinkronisasi?"

#### Scenario: Start again after a stop
- **GIVEN** the user stopped the sync and deleted the server copy
- **WHEN** the user starts the sync again
- **THEN** the consent page opens, and nothing is sent before the consent
