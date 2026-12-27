# Spec Delta

## Purpose

Keeps the records of a user safe on one phone. The app works without internet, saves each change completely or not at all, and keeps private data out of error reports.

## ADDED Requirements

### Requirement: The app works without internet
A user SHALL be able to use all parts of stage 1 without internet (CAT-9). The app SHALL show no network error.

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

### Requirement: The data stays after the app closes
The app SHALL store a record on the phone before it shows the result of the save (CAT-9). All data SHALL be there at the next start.

#### Scenario: Close the app immediately after a save
- **GIVEN** the app shows "Catatan tersimpan" for "Kopi" of Rp 18.000
- **WHEN** the user closes the app immediately and opens it again
- **THEN** "Transaksi" has "Kopi" one time, and the balance is the same as before the app closed

### Requirement: An update of the app keeps all data
A new version of the app SHALL keep all wallets, records, parts, fees, categories and favorites (CAT-9). When the app cannot complete the change of the storage, it SHALL change nothing and SHALL show an error.

#### Scenario: Update with a split and a transfer fee
- **GIVEN** the phone has a split expense with two parts and a transfer with a fee, and a new version changes the storage of the records
- **WHEN** the user opens the new version
- **THEN** the records, the parts, the fee and all balances are the same as before the update

#### Scenario: The change of the storage fails
- **GIVEN** a test makes the change of the storage fail
- **WHEN** the app opens
- **THEN** the app shows an error, and the data on the phone is the same as before

### Requirement: A page that fails shows a way to continue
When a page cannot show because of an error in the app, the app SHALL show an error page with "Coba lagi". The page SHALL NOT show the text of the error, because the text can contain private data (PRIV-1).

#### Scenario: A page fails
- **GIVEN** a test makes the page "Transaksi" fail with an error that contains "Kopi" and "18.000"
- **WHEN** the user opens "Transaksi"
- **THEN** the app shows an error page with "Coba lagi", and the page has no "Kopi" and no "18.000"
- **AND** after the cause goes away, "Coba lagi" shows the page

### Requirement: A change is complete or does not occur
When the app cannot save a change, it SHALL change no balance and SHALL show an error (CAT-2, PRD 4.3). The input SHALL stay in the form, so that the user can try again.

#### Scenario: A save fails
- **GIVEN** the form has a complete expense of Rp 18.000, and a test makes the storage fail
- **WHEN** the user taps "Simpan"
- **THEN** the app shows "Belum tersimpan", "Isianmu masih ada.", "Coba lagi" and "Kembali ke catatan", and the balance stays the same
- **AND** "Kembali ke catatan" opens the form with all input
- **AND** when the storage works again, "Coba lagi" makes one record

#### Scenario: A transfer fails between its two sides
- **GIVEN** "Rekening Utama" has Rp 1.000.000, "Tunai" has Rp 200.000, and a test stops the save of a transfer after its first side
- **WHEN** the user taps "Simpan"
- **THEN** "Rekening Utama" still has Rp 1.000.000, and "Tunai" still has Rp 200.000

### Requirement: A release version does not open data without encryption
The app SHALL store all data encrypted on the phone (AMAN-1). When the encryption does not work, a release version SHALL NOT open the data and SHALL show an error. The change `add-app-foundation` makes the page for this error and the page for data that the app cannot open (AMAN-1, owner decision 62). This change adds no rule to them.

#### Scenario: A release version without encryption
- **GIVEN** a release version, and a test makes the encryption unavailable
- **WHEN** the user opens the app
- **THEN** the app shows an error and shows no record and no balance

#### Scenario: New data after the app could not open the old data
- **GIVEN** the user confirmed "Mulai baru" of `add-app-foundation`
- **WHEN** the app opens
- **THEN** the introduction starts at step 1, and the app shows no wallet and no record from before

### Requirement: A test version tells that the data is not encrypted
A test version without encryption SHALL show the notice "Versi uji. Data belum dienkripsi, jadi jangan isi data keuangan asli." on Beranda and on "Pengaturan". The entry form SHALL show "Versi uji. Jangan isi data keuangan asli." The notice SHALL NOT stop an entry.

#### Scenario: The test version in Expo Go
- **WHEN** a tester opens the app in Expo Go
- **THEN** Beranda and "Pengaturan" show "Versi uji. Data belum dienkripsi, jadi jangan isi data keuangan asli."

#### Scenario: A release version with encryption
- **GIVEN** a release version, and the encryption works
- **WHEN** the user opens Beranda and "Pengaturan"
- **THEN** the pages do not show the notice of the test version

### Requirement: The records stay on the phone
In stage 1, the app SHALL send no wallet, no record, no category and no favorite from the phone (PRD 5.1).

#### Scenario: Use the app with internet
- **GIVEN** the phone has internet, and a tester looks at the network traffic of a release version
- **WHEN** the tester makes a wallet, a record and a favorite
- **THEN** the app sends none of this data

### Requirement: Error reports have no private data
An error report, a log and a usage statistic SHALL NOT have an amount, the name of a wallet, the name of a record or a note (PRIV-1).

#### Scenario: An error during a save
- **GIVEN** a test makes the save of "Kopi" of Rp 18.000 from "Tunai" fail
- **WHEN** the test reads the error and the log
- **THEN** they do not have "Kopi", "18.000", "18000" or "Tunai"
