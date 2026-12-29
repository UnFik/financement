# Spec Delta

## Purpose

Lets a user delete the account from the app, with a clear explanation, the password, a second confirmation and a selection for the records on this phone.

## ADDED Requirements

### Requirement: The app explains the deletion of the account
A user SHALL be able to start the deletion of the account in the app (DATA-4). Before the confirmation, the app SHALL explain what it deletes and what stays. The text SHALL name only data that exists in this stage (UMUM-3).

#### Scenario: Read the explanation
- **GIVEN** the user is signed in
- **WHEN** the user opens "Pengaturan", "Tentang data" and "Hapus akun"
- **THEN** the page shows "Hapus akun dan data?" and "Akun tidak bisa dibuka lagi."
- **AND** it tells that the account and the server copy of the wallets and records are deleted (text in work)
- **AND** it tells that the user selects what happens with the records on this phone, and that the other phones keep their records (text in work)

#### Scenario: A user without an account
- **GIVEN** the user has no account
- **WHEN** the user opens "Tentang data"
- **THEN** the page does not offer "Hapus akun"

#### Scenario: Unsent changes
- **GIVEN** 2 changes are not sent
- **WHEN** the user opens "Hapus akun"
- **THEN** the page also shows that 2 changes are not sent (text in work)

### Requirement: The deletion needs a second confirmation
The app SHALL ask for the password of the account, and SHALL ask a second time with the email of the account, before it deletes the account (DATA-4). The server SHALL refuse a deletion without a check of the password. After the deletion, the server SHALL send an email that tells it.

#### Scenario: Confirm two times
- **GIVEN** the user confirmed the first page, selected what happens with the records on this phone, and entered the correct password
- **WHEN** the app shows "Hapus akun sari@example.com?" and "Tindakan ini permanen dan tidak bisa dibatalkan.", and the user taps "Ya, hapus akun"
- **THEN** the server deletes the account, and the app tells that it is complete (text in work)

#### Scenario: Wrong password
- **WHEN** the user enters a wrong password for the deletion
- **THEN** the app tells it, and the account, the server copy and the records on the phone do not change

#### Scenario: The email about the deletion
- **WHEN** the server deleted the account "sari@example.com"
- **THEN** the local email capture has one email to this address with the action and the time
- **AND** the email has no amount, no name of a wallet and no record

#### Scenario: A phone that is still locked
- **GIVEN** the user signed in on a phone that cannot open the records of the account
- **WHEN** the user enters the correct password and confirms two times
- **THEN** the server deletes the account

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
- **AND** the app then keeps or deletes the records on this phone, as the user selected before

### Requirement: The user selects what happens with the records on this phone
Before the deletion of the account, the user SHALL select to keep or to delete the records on this phone (DATA-4). No choice SHALL be selected in advance. The app SHALL delete records on this phone only after the server deleted the account. The other phones SHALL keep their records.

#### Scenario: Keep the records
- **GIVEN** HP A has 40 records, and "Tunai" has Rp 80.000
- **WHEN** the user selects to keep the records on this phone and completes the deletion of the account
- **THEN** HP A has the 40 records, "Tunai" has Rp 80.000, and the user can continue to record without an account

#### Scenario: Delete the records
- **GIVEN** HP A has 40 records
- **WHEN** the user selects to delete the records on this phone and completes the deletion of the account
- **THEN** HP A has no wallet, no record and no trash, and the introduction opens

#### Scenario: The app stops during the deletion of the records
- **GIVEN** the user selected to delete the records on this phone, and the server deleted the account
- **WHEN** the app stops before the deletion on the phone is complete, and the user opens the app again
- **THEN** the app completes the deletion, and the old database file and its key are not on the phone
- **AND** the app tells that the account is deleted
- **AND** no other new database file with the email or the account id stays on the phone

#### Scenario: Delete the records with unsent changes
- **GIVEN** HP A has 2 unsent changes
- **WHEN** the user selects to delete the records on this phone
- **THEN** the app tells that these 2 changes cannot be restored (text in work) before the second confirmation

#### Scenario: No selection
- **WHEN** the user tries to continue without a selection
- **THEN** the app asks for the selection (text in work) and deletes nothing

#### Scenario: The server does not delete the account
- **GIVEN** the user selected to delete the records on this phone
- **WHEN** the server cannot be reached or refuses the deletion
- **THEN** the account and all records on the phone stay, and the app tells that nothing is deleted (text in work)

#### Scenario: The records on the other phone
- **GIVEN** HP A and HP B have the 40 records
- **WHEN** the user deletes the account on HP A and selects to delete the records on this phone
- **THEN** HP B still has its 40 records and its unsent changes, and the user can continue to record on HP B without an account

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
- **THEN** the server refuses it, and HP B tells that the account does not exist and that the records on HP B stay (text in work)

#### Scenario: Other accounts stay
- **GIVEN** "budi@example.com" has 12 synced records
- **WHEN** the account "sari@example.com" is deleted
- **THEN** the account and the 12 records of "budi@example.com" do not change

#### Scenario: A new account with the same email
- **GIVEN** the account "sari@example.com" is deleted
- **WHEN** the user makes a new account with this email
- **THEN** the new account is empty and needs a new proof of the email

### Requirement: The app tells which data stays in a backup
When data stays in a backup or must be stored by law, the app SHALL tell the type, the reason and the time before the confirmation (DATA-5). The server backup SHALL keep deleted data for 30 days at most. A restored backup SHALL NOT bring a deleted account back.

#### Scenario: Data in the server backup
- **GIVEN** the server has a backup from before the deletion
- **WHEN** the user reads the page "Hapus akun"
- **THEN** it shows the type of data in the backup, the reason and the time "paling lama 30 hari" (text in work)

#### Scenario: Thirty days after the deletion
- **GIVEN** a tester has all backups that the server keeps 31 days after the deletion
- **WHEN** the tester opens them
- **THEN** no backup has data of the deleted account

#### Scenario: Restore a backup from before the deletion
- **GIVEN** a tester restores a backup from before the deletion
- **WHEN** the server is in use again
- **THEN** nobody can sign in to the deleted account, and its data is not in the active system
