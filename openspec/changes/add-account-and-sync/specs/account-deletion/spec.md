# Spec Delta

## Purpose

Lets a user delete the account from the app, with a clear explanation and a second confirmation.

## ADDED Requirements

### Requirement: The app explains the deletion of the account
A user SHALL be able to start the deletion of the account in the app (DATA-4). Before the confirmation, the app SHALL explain what it deletes and what stays. The text SHALL name only data that exists in this stage (UMUM-3).

#### Scenario: Read the explanation
- **GIVEN** the user is signed in
- **WHEN** the user opens "Pengaturan", "Tentang data" and "Hapus akun"
- **THEN** the page shows "Hapus akun dan data?" and "Akun tidak bisa dibuka lagi."
- **AND** it tells that the account and the server copy of the wallets and records are deleted (text in work)
- **AND** it tells what happens with the records on the phones. This rule waits for question Q-4 of the proposal

#### Scenario: A user without an account
- **GIVEN** the user has no account
- **WHEN** the user opens "Tentang data"
- **THEN** the page does not offer "Hapus akun"

#### Scenario: Unsent changes
- **GIVEN** 2 changes are not sent
- **WHEN** the user opens "Hapus akun"
- **THEN** the page also shows that 2 changes are not sent (text in work)

### Requirement: The deletion needs a second confirmation
The app SHALL ask a second time, with the email of the account, before it deletes the account (DATA-4).

#### Scenario: Confirm two times
- **GIVEN** the user confirmed the first page
- **WHEN** the app shows "Hapus akun sari@example.com?" and "Tindakan ini permanen dan tidak bisa dibatalkan.", and the user taps "Ya, hapus akun"
- **THEN** the server deletes the account, and the app tells that it is complete (text in work)

#### Scenario: Cancel
- **WHEN** the user taps "Batal" on the first or on the second page
- **THEN** the account, the server copy and the records on the phone do not change

#### Scenario: No internet
- **GIVEN** the phone is in airplane mode
- **WHEN** the user taps "Ya, hapus akun"
- **THEN** the app tells that this step needs internet (text in work), and the account and all records stay

#### Scenario: The connection stops before the answer
- **GIVEN** the server deleted the account, and the connection stopped before the app got the answer
- **WHEN** the phone connects again
- **THEN** the app tells that the account is deleted and shows no active account

### Requirement: The account and its data are gone after the deletion
After the deletion, nobody SHALL be able to open the account, and its data SHALL be gone from the active system (DATA-5).

#### Scenario: Try to sign in
- **GIVEN** the user deleted the account "sari@example.com"
- **WHEN** a person signs in with the old email and the old password
- **THEN** the app shows "Email atau kata sandi salah"

#### Scenario: Search the active system
- **GIVEN** the account had each type of synced data, an open reset link and two signed-in phones
- **WHEN** the deletion is complete and a tester searches the active server database
- **THEN** there is no email, no synced data, no phone, no session, no link and no locked key of this account
- **AND** the old reset link and the old proof link do not work

#### Scenario: The other phone
- **GIVEN** HP B is signed in to the deleted account
- **WHEN** HP B connects
- **THEN** the server refuses it, and HP B tells that the account does not exist (text in work)

#### Scenario: Other accounts stay
- **GIVEN** "budi@example.com" has 12 synced records
- **WHEN** the account "sari@example.com" is deleted
- **THEN** the account and the 12 records of "budi@example.com" do not change

#### Scenario: A new account with the same email
- **GIVEN** the account "sari@example.com" is deleted
- **WHEN** the user makes a new account with this email
- **THEN** the new account is empty and needs a new proof of the email

### Requirement: The app tells which data stays in a backup
When data stays in a backup or must be stored by law, the app SHALL tell the type, the reason and the time before the confirmation (DATA-5). A restored backup SHALL NOT bring a deleted account back.

#### Scenario: Data in the server backup
- **GIVEN** the server has a backup from before the deletion
- **WHEN** the user reads the page "Hapus akun"
- **THEN** it shows the type of data in the backup, the reason and the time (text in work). The time waits for question Q-5 of the proposal

#### Scenario: Restore a backup from before the deletion
- **GIVEN** a tester restores a backup from before the deletion
- **WHEN** the server is in use again
- **THEN** nobody can sign in to the deleted account, and its data is not in the active system
