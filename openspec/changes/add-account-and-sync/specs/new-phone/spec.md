# Spec Delta

## Purpose

Opens the locked records on a new phone with an old phone or the recovery code, joins them with the records that are already on that phone, and helps a user who lost both.

## ADDED Requirements

### Requirement: The records are locked on a new phone
After the sign-in on a new phone, the app SHALL explain that the records of the account are locked (SINK-16). It SHALL show no amount, no balance and no number of the account until the user opens them.

#### Scenario: Sign in on a new phone
- **GIVEN** the account has 40 records, and HP B has no record
- **WHEN** the user signs in on HP B
- **THEN** HP B tells that the records are locked and offers the QR and the recovery code (screen in work)
- **AND** no page shows Rp 0, 40 or another number as a value of the account

#### Scenario: Close the app before the records are open
- **GIVEN** the records on HP B are locked
- **WHEN** the user closes the app and opens it again
- **THEN** HP B still tells that the records are locked

#### Scenario: The phone has its own records
- **GIVEN** HP B has 12 own records and the records of the account are locked
- **WHEN** the user opens "Transaksi" and saves "Kopi" of Rp 20.000
- **THEN** HP B shows its own 13 records, and no record goes to the account

### Requirement: An old phone opens the records with a QR
The old phone SHALL be able to open the records on the new phone with a scan of the QR on the new phone (SINK-16). The two phones SHALL use the same account. After the scan, the old phone SHALL ask for the password of the account before it gives access. A QR SHALL work one time and for 5 minutes.

#### Scenario: Scan the QR
- **GIVEN** HP A can open the 40 records, HP B shows a QR, and the two phones have internet
- **WHEN** the user scans the QR of HP B with HP A, confirms and enters the correct password
- **THEN** HP B shows the same 40 records and the same balances as HP A

#### Scenario: Wrong password after the scan
- **GIVEN** the user scanned the QR of HP B with HP A
- **WHEN** the user enters a wrong password
- **THEN** HP A tells it, and HP B stays locked

#### Scenario: The user does not confirm
- **GIVEN** the user scanned the QR of HP B with HP A, and HP A asks for a confirmation for "HP baru"
- **WHEN** the user goes back without the password
- **THEN** HP B stays locked and gets no access

#### Scenario: The QR is too old or was used
- **WHEN** the user scans a QR that is older than 5 minutes, or scans a used QR again
- **THEN** no phone gets access, HP A tells that the QR is not valid (text in work), and HP B can make a new QR

#### Scenario: A QR of a different account
- **GIVEN** HP A uses "sari@example.com", and the phone with the QR uses "budi@example.com"
- **WHEN** the user scans the QR with HP A
- **THEN** HP A refuses it, and the other phone gets no access

#### Scenario: A different QR
- **WHEN** the user scans a QR that is not from the app
- **THEN** HP A tells that this is not the correct QR (text in work) and opens no link

#### Scenario: The user does not permit the camera
- **WHEN** HP A asks for the camera for the scan and the user refuses
- **THEN** the app gives the reason for the camera and tells that the recovery code is the other way (PRIV-3, text in work)
- **AND** the app did not ask for the camera before the user opened the scan

#### Scenario: No internet during the scan
- **GIVEN** HP A or HP B is in airplane mode
- **WHEN** the user scans the QR
- **THEN** the app tells that the two phones need internet (text in work), and HP B stays locked

### Requirement: The recovery code opens the records
The user SHALL be able to open the records on a new phone with the recovery code (SINK-16).

#### Scenario: Correct code
- **GIVEN** the account has 40 records, and HP A is not available
- **WHEN** the user enters the recovery code on HP B
- **THEN** HP B shows the 40 records with the same balances

#### Scenario: Capital letters and spaces
- **WHEN** the user types the correct code with small letters or with different spaces
- **THEN** HP B accepts the code

#### Scenario: Wrong code
- **WHEN** the user enters a wrong code
- **THEN** HP B tells that the code is not correct (text in work), stays locked and shows no number
- **AND** the user can try again, and the server copy does not change

#### Scenario: No internet
- **GIVEN** HP B is in airplane mode
- **WHEN** the user enters the code
- **THEN** HP B tells that this step needs internet and does not tell that the code is wrong (text in work)

#### Scenario: Go to Beranda after the join
- **GIVEN** the user started the sign-in from "Pengaturan", and the page tells "Catatanmu sudah terbuka"
- **WHEN** the user taps "Ke Beranda"
- **THEN** Beranda opens, and the back button of Android does not return to the pages of the sign-in

### Requirement: The app asks before it joins two sets of records
When the phone already has other records, the app SHALL show the number of records on the phone and in the account after the records of the account are open (SINK-7, SINK-16). The user SHALL select "Gabungkan" or "Batal". The app SHALL delete and send nothing before the selection. The rule for equal names is in the spec `sync`.

#### Scenario: See the two numbers
- **GIVEN** the phone has 12 records, and the account has 40 different records
- **WHEN** the records of the account open
- **THEN** the page shows "Gabungkan catatan?", "HP ini dan akunmu sama-sama berisi catatan. Belum ada yang dihapus.", "Di HP ini" with "12 catatan" and "Di akun" with "40 catatan"

#### Scenario: Join
- **GIVEN** this page is open
- **WHEN** the user taps "Gabungkan"
- **THEN** each phone of the account has the 52 records one time
- **AND** each wallet has the same balance as before, and each built-in category is there one time

#### Scenario: Join two wallets with the same name
- **GIVEN** "Tunai" on the phone has Rp 80.000, and a different "Tunai" in the account has Rp 100.000
- **WHEN** the user taps "Gabungkan"
- **THEN** each phone of the account has two wallets, "Tunai" and "Tunai (2)", one with Rp 80.000 and one with Rp 100.000
- **AND** each record stays in its own wallet

#### Scenario: Cancel
- **GIVEN** this page is open
- **WHEN** the user taps "Batal"
- **THEN** the phone has its 12 records, the account has its 40 records, and the sync does not start on this phone

#### Scenario: The app closes before the selection
- **GIVEN** this page is open
- **WHEN** the app closes and opens again
- **THEN** the two sets did not change, and the app asks again

#### Scenario: The connection stops during the join
- **GIVEN** the user tapped "Gabungkan", and the connection stops after a part of the records
- **WHEN** the connection comes back
- **THEN** each phone has the 52 records one time

#### Scenario: The phone has only records of this account
- **GIVEN** the user signed out and kept the 40 records of this account on the phone
- **WHEN** the user signs in again to the same account
- **THEN** the app does not show "Gabungkan catatan?", and each record is there one time

#### Scenario: The records come from a different account
- **GIVEN** the phone kept 12 records of "sari@example.com" after a sign-out
- **WHEN** the user signs in as "budi@example.com" and opens the 40 records of that account
- **THEN** the page "Gabungkan catatan?" shows 12 and 40, and no record of Sari is sent before "Gabungkan"

### Requirement: A user who lost all phones and the code gets an honest explanation
The app SHALL explain that nobody, also not the team, can open the old records when all phones and the recovery code are lost (SINK-18). The user SHALL be able to try again later or start new in the same account. A new start SHALL need the password of the account, because it deletes the locked copy.

#### Scenario: Try again later
- **GIVEN** the records are locked, and the user has no old phone and no code
- **WHEN** the user opens the explanation and selects to try again later (screen in work)
- **THEN** the locked copy stays on the server, and the correct code still opens it at a later time

#### Scenario: Start new
- **GIVEN** the account has 40 locked records
- **WHEN** the user selects to start new, reads that the locked copy is deleted permanently, confirms and enters the correct password
- **THEN** the server deletes the locked copy, the account stays, and the first start of the sync begins with the consent and a new recovery code
- **AND** the local email capture has one email about the deletion of the copy, without a record

#### Scenario: Wrong password for the new start
- **WHEN** the user confirms the new start and enters a wrong password
- **THEN** the server still has the locked copy, and the correct recovery code still opens it

#### Scenario: Do not confirm
- **WHEN** the user cancels the confirmation
- **THEN** the server still has the locked copy

#### Scenario: No internet
- **GIVEN** the phone is in airplane mode
- **WHEN** the user confirms to start new
- **THEN** the app tells that this step needs internet (text in work), and the server copy stays

#### Scenario: An old phone comes back after a new start
- **GIVEN** the user started new on HP B, and HP A still has the 40 old records
- **WHEN** HP A connects to the server
- **THEN** HP A keeps its 40 records, tells the user that the account started new, and sends nothing by itself (text in work)
- **AND** after HP A opens the new records of the account, "Gabungkan catatan?" shows the two numbers (SINK-7)
