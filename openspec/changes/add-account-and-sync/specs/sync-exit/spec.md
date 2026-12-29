# Spec Delta

## Purpose

Lets a user leave the account or stop the sync, with a clear choice about the data on the phone and on the server.

## ADDED Requirements

### Requirement: A sign-out tells about unsent changes
Before a sign-out with unsent changes, the app SHALL warn the user and SHALL show their number (SINK-9). The user SHALL select to keep or to delete the personal data on this phone. The copy on the server SHALL stay. A sign-out without internet SHALL be complete on the phone immediately. The phone MAY then send one message later that ends its session on the server. This message SHALL NOT contain a record or a change.

#### Scenario: Two unsent changes
- **GIVEN** 2 changes are not sent
- **WHEN** the user taps "Keluar akun"
- **THEN** the page shows "Simpan data di HP ini?", "Kalau data di HP dihapus, perubahan yang belum terkirim ikut hilang." and "2 perubahan"
- **AND** the buttons are "Keluar dan simpan di HP", "Keluar dan hapus dari HP" and "Batal"

#### Scenario: No unsent change
- **GIVEN** all changes are sent
- **WHEN** the user taps "Keluar akun"
- **THEN** the page shows "Semua perubahan sudah terkirim. Catatan di akunmu tetap ada." and "Tidak ada"

#### Scenario: Cancel
- **WHEN** the user taps "Batal"
- **THEN** "Sinkronisasi" opens, and the user is still signed in

#### Scenario: Sign out without internet
- **GIVEN** the phone is in airplane mode, and 2 changes are not sent
- **WHEN** the user taps "Keluar dan simpan di HP"
- **THEN** the phone is signed out immediately and keeps its records and the 2 changes
- **AND** when the internet comes back, the phone sends one message that ends its session, and a tester who reads it finds no record and no change
- **AND** the server does not have the 2 changes, and it refuses the old session after this message

#### Scenario: Sign out and delete without internet
- **GIVEN** the phone is in airplane mode
- **WHEN** the user completes "Keluar dan hapus dari HP"
- **THEN** the phone immediately has no wallet, no record and no key of the account
- **AND** when the internet comes back, the phone sends only the message that ends its session

#### Scenario: The later message gets no answer
- **GIVEN** the user signed out without internet, and the server does not answer when the internet comes back
- **WHEN** the server works again
- **THEN** the phone sends the same message again until the server answers, and the app shows no error about it

### Requirement: A user can keep the data on the phone after a sign-out
"Keluar dan simpan di HP" SHALL keep all records and unsent changes on the phone (SINK-9).

#### Scenario: Keep and sign in again
- **GIVEN** the phone has 40 records and 2 unsent changes
- **WHEN** the user taps "Keluar dan simpan di HP", saves "Kopi" of Rp 20.000, and later signs in to the same account
- **THEN** the phone had 41 records all the time, and after the sign-in it sends the 3 changes one time
- **AND** the records open without a QR and without the recovery code (SINK-17)

### Requirement: A user can delete the data on the phone at a sign-out
"Keluar dan hapus dari HP" SHALL ask again before it deletes the personal data on this phone (SINK-9). The data on the server and on the other phones SHALL stay.

#### Scenario: Delete with unsent changes
- **GIVEN** 2 changes are not sent
- **WHEN** the user taps "Keluar dan hapus dari HP"
- **THEN** the app shows "Hapus data di HP ini?", "Perubahan yang belum terkirim tidak bisa dipulihkan." and "2 perubahan belum terkirim"
- **AND** after the second confirmation, the phone has no wallet and no record, and the introduction opens

#### Scenario: Delete with no unsent change
- **GIVEN** the account has 40 sent records
- **WHEN** the user deletes the data on HP A and confirms two times
- **THEN** the server and HP B still have the 40 records
- **AND** a new sign-in on HP A asks for the QR or the recovery code (SINK-16)

#### Scenario: Cancel the second question
- **WHEN** the user taps "Batal" on "Hapus data di HP ini?"
- **THEN** the phone deletes nothing, and the user is still signed in

### Requirement: A user can stop the sync and delete the server copy
A user SHALL be able to stop the sync and to delete the personal data on the server (SINK-10). The app SHALL ask for the password of the account before the deletion, and the server SHALL refuse a deletion without this check. The records on each phone SHALL stay. The account SHALL stay. After the deletion, the server SHALL send an email that tells it.

#### Scenario: Stop the sync
- **GIVEN** HP A has 40 records and an active sync
- **WHEN** the user taps "Hentikan sinkronisasi", reads "Hapus salinan di server?" and "Data pribadi di HP ini tetap ada, tetapi tidak disinkronkan lagi.", taps "Hentikan dan hapus salinan" and enters the correct password
- **THEN** HP A still has the 40 records with the same balances, and the user is still signed in
- **AND** the active server database has no synced data of this account
- **AND** the local email capture has one email with the action and the time, and without a record

#### Scenario: Wrong password
- **WHEN** the user enters a wrong password for the stop of the sync
- **THEN** the app tells it, the sync stays active, and the server copy stays

#### Scenario: Record after the stop
- **GIVEN** the user stopped the sync
- **WHEN** the user saves "Kopi" of Rp 20.000 with internet
- **THEN** the phone has the record, and the server gets nothing
- **AND** "Pengaturan" does not show "Sinkronisasi aktif"

#### Scenario: The other phone after the stop
- **GIVEN** HP B has 40 records and 2 unsent changes, and the user stopped the sync on HP A
- **WHEN** HP B connects
- **THEN** HP B keeps its records and the 2 changes, tells the user that the sync stopped (text in work), and sends nothing

#### Scenario: Cancel
- **WHEN** the user taps "Batal"
- **THEN** the sync stays active, and the server copy stays

#### Scenario: No internet
- **GIVEN** the phone is in airplane mode
- **WHEN** the user taps "Hentikan dan hapus salinan"
- **THEN** the app tells that this step needs internet (text in work) and does not tell that the copy is deleted

#### Scenario: Data in the server backup
- **GIVEN** the server has a backup from before the stop
- **WHEN** the user reads the page before the confirmation
- **THEN** it tells that locked data stays in the backup for 30 days at most (text in work)
