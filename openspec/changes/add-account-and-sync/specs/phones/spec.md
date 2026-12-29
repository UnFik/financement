# Spec Delta

## Purpose

Shows which phones can open the records of the account, lets the user remove one phone, for example a lost phone, and tells the other phones about each change of the list.

## ADDED Requirements

### Requirement: A user can see the phones that can open the records
The page "HP di akunmu" SHALL show each phone that can open the records of the account (SINK-23). It SHALL mark the current phone with "HP ini". The name of a phone SHALL have 50 characters at most. The page SHALL NOT show a state or a time that the app does not know (UMUM-3).

#### Scenario: Two phones
- **GIVEN** HP A and HP B can open the records, and the name of HP B is "Redmi 13"
- **WHEN** the user opens "Sinkronisasi" and then "HP di akunmu" on HP A
- **THEN** the page shows the two phones, HP A has the mark "HP ini", and "Redmi 13" has the button "Lepas"
- **AND** HP A does not have the button "Lepas"

#### Scenario: Only one phone
- **GIVEN** only HP A can open the records
- **WHEN** the user opens "HP di akunmu"
- **THEN** the page shows HP A with "HP ini", shows no button "Lepas", and offers "Hubungkan HP baru"
- **AND** it tells that only the recovery code can open the records on another phone when this phone is lost (text in work)

#### Scenario: A phone that is still locked
- **GIVEN** the user signed in on HP C and did not open the records on it
- **WHEN** the user opens "HP di akunmu" on HP A
- **THEN** the page does not show HP C, because HP C cannot open the records

#### Scenario: Two phones of the same model
- **GIVEN** HP B and HP C can open the records, and each has the name "Redmi 13"
- **WHEN** the user opens "HP di akunmu" on HP A
- **THEN** the page shows the two phones as two rows, and the user can see which one is which before "Lepas" (screen in work)

#### Scenario: A phone without a name
- **GIVEN** the app does not know the name of HP B
- **WHEN** the user opens "HP di akunmu"
- **THEN** the row shows "HP lain" and has the button "Lepas"

#### Scenario: A long name
- **GIVEN** the model name of HP B has 60 characters
- **WHEN** HP B opens the records of the account
- **THEN** the list shows its name with 50 characters at most

#### Scenario: Open the list without internet
- **GIVEN** HP A is in airplane mode
- **WHEN** the user opens "HP di akunmu"
- **THEN** the page shows the list of the last sync and shows no error

### Requirement: A user can remove one phone
A phone that can open the records SHALL be able to remove one other phone (SINK-23). Before the removal, the app SHALL explain that the data that is already on that phone cannot be taken back. The user SHALL enter the password of the account, SHALL get a new recovery code and SHALL type the requested part of it. Only then SHALL the phone be removed and the old code become invalid, the two together.

#### Scenario: Read the explanation
- **WHEN** the user taps "Lepas" for "Redmi 13"
- **THEN** the app shows "Lepas Redmi 13?", and tells that this phone gets and sends no more changes and that the records that are already on it cannot be taken back
- **AND** it tells that a new recovery code is made in the same step (text in work)

#### Scenario: Remove a phone
- **GIVEN** HP A, HP B and HP C can open the records, and HP A has internet
- **WHEN** the user removes HP B on HP A, enters the correct password, stores the new recovery code and types the requested part correctly
- **THEN** HP A tells that HP B is removed, and the list on HP A and HP C has only these two phones
- **AND** the new code opens the records on a new phone, and the old code opens nothing
- **AND** HP A and HP C continue to sync without a QR and without a code

#### Scenario: Cancel
- **WHEN** the user taps "Batal" on "Lepas Redmi 13?"
- **THEN** HP B stays in the list and continues to sync, and the old code still works

#### Scenario: Wrong password
- **WHEN** the user enters a wrong password for the removal
- **THEN** the app shows no new code, HP B stays in the list, and the old code still works

#### Scenario: Wrong part of the new code
- **GIVEN** the app shows the new code and asks for a part of it
- **WHEN** the user types a wrong part
- **THEN** the app tells that the part is not correct (text in work) and lets the user see the new code again
- **AND** HP B stays in the list, and the old code still works

#### Scenario: Stop before the end
- **GIVEN** the user entered the password and did not type the part of the new code
- **WHEN** the user goes back, closes the app, or waits longer than 10 minutes
- **THEN** HP B stays in the list and can sync again, the old code still works, and the new code opens nothing
- **AND** a new try asks for the password again

#### Scenario: No internet
- **GIVEN** HP A is in airplane mode
- **WHEN** the user tries to remove HP B
- **THEN** the app tells that this step needs internet (text in work), and does not tell that HP B is removed
- **AND** HP B stays in the list, and the old code still works

#### Scenario: The connection stops during the removal
- **GIVEN** the user typed the part correctly, and a test stops the connection before HP A gets the answer
- **WHEN** the connection comes back
- **THEN** either HP B is removed and only the new code works, or HP B is in the list and only the old code works
- **AND** HP A tells the user which of the two is true and which code to keep

#### Scenario: Two phones change the list at the same time
- **GIVEN** the user removes HP C on HP A and on HP B at the same time
- **WHEN** the server gets the two requests
- **THEN** HP C is removed one time, exactly one new code works, and the other phone tells the user that its code is not valid (text in work)

#### Scenario: Remove the last other phone
- **GIVEN** only HP A and HP B can open the records
- **WHEN** the user removes HP B on HP A
- **THEN** the list has only HP A, and HP A keeps all records and syncs

#### Scenario: A locked phone
- **GIVEN** a person has the email and the password, and signed in on a phone that cannot open the records
- **WHEN** the person tries to see the list or to remove a phone, in the app or directly on the server
- **THEN** the app does not offer it, the server refuses the removal, and all phones stay in the list

### Requirement: A removed phone cannot open new data
From the removal, the server SHALL refuse each session of the removed phone (SINK-23). The removed phone SHALL NOT be able to open data that another phone adds or changes after the removal, also when it gets the locked data in a different way. The records that are already on this phone SHALL stay on it.

#### Scenario: The removed phone connects
- **GIVEN** HP B has 40 records and 2 unsent changes, and the user removed HP B on HP A
- **WHEN** HP B connects
- **THEN** the server refuses its session, and HP B shows "HP ini sudah dilepas" and tells that its records stay but are not sent
- **AND** HP B still has its 40 records and its 2 changes, and no other phone gets the 2 changes

#### Scenario: More than one session
- **GIVEN** a tester has two valid sessions of HP B
- **WHEN** the user removes HP B, and the tester uses each session directly on the server
- **THEN** the server refuses the two sessions

#### Scenario: New data
- **GIVEN** the user removed HP B on HP A, and a tester has all keys that HP B had
- **WHEN** HP A saves "Kopi" of Rp 20.000, and the tester takes the locked data directly from the server database
- **THEN** the tester cannot open "Kopi" with the keys of HP B

#### Scenario: A late change with the old key
- **GIVEN** the user removed HP B
- **WHEN** a tester puts a new change that HP B locked and signed after the removal in the server database
- **THEN** HP A refuses the change, and its records and balances do not change

#### Scenario: The removed phone is offline
- **GIVEN** HP B is in airplane mode during the removal
- **WHEN** the user opens the app on HP B
- **THEN** HP B still shows its old records, and the app on HP A did not promise that this data is gone

#### Scenario: Record on the removed phone
- **GIVEN** HP B shows "HP ini sudah dilepas"
- **WHEN** the user selects to continue on this phone and saves "Kopi" of Rp 20.000
- **THEN** HP B has the record, and nothing goes to the server

#### Scenario: Use the phone again
- **GIVEN** the user removed HP B and found it again
- **WHEN** the user signs in on HP B with the correct password
- **THEN** the new data stays locked until an old phone scans the QR of HP B or the user enters the new recovery code (SINK-16)
- **AND** the old recovery code does not open it

### Requirement: A phone that leaves the account by itself
"Keluar dan hapus dari HP" with internet SHALL also take this phone out of the list, and SHALL NOT make a new recovery code (SINK-9, SINK-23).

#### Scenario: Sign out and delete with internet
- **GIVEN** HP A and HP B can open the records
- **WHEN** the user completes "Keluar dan hapus dari HP" on HP B with internet
- **THEN** the list on HP A does not have HP B after the next sync, and the recovery code of before still works

#### Scenario: Sign out and delete without internet
- **GIVEN** HP B is in airplane mode
- **WHEN** the user completes "Keluar dan hapus dari HP" on HP B, and HP B connects later
- **THEN** the session of HP B ends, and HP B has no records and no keys
- **AND** HP B stays in the list on HP A until the user removes it with "Lepas"

#### Scenario: Sign out and keep the data
- **WHEN** the user completes "Keluar dan simpan di HP" on HP B
- **THEN** HP B stays in the list, because it still has the records and the keys

### Requirement: The other phones tell about a change of the list
Each other phone SHALL show a notice when a phone was added, when a phone was removed or left, and when the recovery code was replaced (SINK-23). The notice SHALL stay until the user reads it. It SHALL have no amount and no name of a record (PRIV-1).

#### Scenario: A phone was added
- **GIVEN** HP A and HP B can open the records
- **WHEN** HP C opens the records with the recovery code, and HP A and HP B sync
- **THEN** HP A and HP B each show a notice that HP C was added, with its name (text in work)

#### Scenario: A phone was removed
- **GIVEN** HP A, HP B and HP C can open the records
- **WHEN** the user removes HP B on HP A, and HP C syncs
- **THEN** HP C tells that HP B was removed and that the recovery code was replaced (text in work)

#### Scenario: Only the code was replaced
- **WHEN** the user makes a new recovery code on HP A, and HP B syncs
- **THEN** HP B tells that the recovery code was replaced and that the old code does not work (text in work), and does not show the code

#### Scenario: The phone that made the change
- **WHEN** the user adds or removes a phone, or replaces the code on HP A
- **THEN** HP A shows the result of the step and no second notice

#### Scenario: A new phone
- **GIVEN** the user removed HP B last week
- **WHEN** HP C opens the records of the account today
- **THEN** HP C shows no notice about HP B

#### Scenario: The notice waits
- **GIVEN** HP B was offline when HP C was added
- **WHEN** HP B connects, the app closes before the user reads the notice, and the app opens again
- **THEN** HP B still shows the notice, and after the user reads it, it does not come back

#### Scenario: A phone that the user does not know
- **WHEN** the user opens the notice about an added phone
- **THEN** the user can go to "HP di akunmu" and remove this phone
