# Spec Delta

## Purpose

Gives a user an optional account with an email and a password. The account is necessary only for the sync. A lost password does not stop the use of the records on the phone.

## ADDED Requirements

### Requirement: The app works without an account
A user without an account SHALL be able to use all parts of the app that exist in this stage, also in airplane mode (SINK-1). No page of these parts SHALL ask for an account.

#### Scenario: Use the app without an account in airplane mode
- **GIVEN** the user has no account, the phone is in airplane mode, and "Tunai" has Rp 100.000
- **WHEN** the user saves an expense "Kopi" of Rp 20.000, changes it to Rp 25.000, deletes it and restores it
- **THEN** the balance is Rp 80.000, Rp 75.000, Rp 100.000 and then Rp 75.000
- **AND** the app does not ask for an account and shows no network error

#### Scenario: Continue without an account
- **GIVEN** the page "Buat akun" is open
- **WHEN** the user taps "Lanjut tanpa akun"
- **THEN** the app returns to the page before, and all records and balances are the same

### Requirement: A user can make an account
The app SHALL make an account with an email and a password (SINK-11). The new account SHALL NOT send a record before the consent, the proof of the email and the recovery code are complete (SINK-15, SINK-22, PRIV-7).

#### Scenario: Make an account
- **GIVEN** the phone has 40 records and internet
- **WHEN** the user enters "sari@example.com" and a password of 15 characters that the app accepts, and taps "Buat akun"
- **THEN** the user is signed in, and "Pengaturan" shows "sari@example.com"
- **AND** the phone still has the 40 records, and the server has none of them

#### Scenario: The email is not complete
- **WHEN** the user enters "sari@" and taps "Buat akun"
- **THEN** the app makes no account, tells that the email is not correct (text in work) and keeps the input

#### Scenario: Two fast taps
- **WHEN** the user taps "Buat akun" two times quickly
- **THEN** the server has one account for "sari@example.com"

#### Scenario: The email already has an account
- **GIVEN** "sari@example.com" has an account
- **WHEN** a person tries to make an account with "Sari@example.com" and a different password
- **THEN** the server makes no second account, and the password and the data of the first account do not change
- **AND** the page tells directly that this email has an account and offers "Masuk" (text in work)

#### Scenario: Many new accounts from one address
- **GIVEN** 10 new accounts were made from one network address in the last hour
- **WHEN** a tester makes one more account from this address
- **THEN** the server makes no account, and the app tells the user to try again later (text in work) and keeps the email

#### Scenario: Make an account without internet
- **GIVEN** the phone is in airplane mode
- **WHEN** the user taps "Buat akun" with complete input
- **THEN** the app tells that this step needs internet (text in work), keeps the email, and makes no account
- **AND** "Lanjut tanpa akun" still works

### Requirement: The password has 15 characters or more
The app and the server SHALL refuse a password of fewer than 15 characters and a password that is easy to guess (SINK-12). They SHALL NOT ask for a symbol or a capital letter. The rule SHALL be the same for a new account and for a new password after a reset. A space counts as a character.

#### Scenario: Read the advice
- **WHEN** the user selects the password field of "Buat akun" or "Buat kata sandi baru"
- **THEN** the page shows "Minimal 15 karakter. Pakai kalimat agar mudah diingat. Simbol tidak wajib."

#### Scenario: The limit of 15 characters
- **GIVEN** two passwords that are not easy to guess, one with 14 characters and one with 15 characters
- **WHEN** a tester uses each password for a new account
- **THEN** the app refuses the first one with an explanation and accepts the second one

#### Scenario: Only small letters and spaces
- **WHEN** the user enters a sentence of 30 small letters and spaces that is not easy to guess
- **THEN** the app accepts the password

#### Scenario: Easy to guess
- **WHEN** the user enters "passwordpassword", "123456789012345" or "aaaaaaaaaaaaaaa"
- **THEN** the page shows "Terlalu mudah ditebak" and "Coba kalimat dengan kata yang tidak berkaitan. Simbol tidak wajib.", and the password does not change

#### Scenario: A request directly to the server
- **WHEN** a tester sends a password of 14 characters or "passwordpassword" directly to the server
- **THEN** the server refuses it

### Requirement: A user can sign in
A user SHALL be able to sign in with the email and the password (SINK-11). For a wrong email and for a wrong password, the app SHALL show the same message.

#### Scenario: Sign in
- **GIVEN** "sari@example.com" has an account
- **WHEN** the user enters the correct email and password and taps "Masuk"
- **THEN** the user is signed in

#### Scenario: Wrong password or unknown email
- **GIVEN** "sari@example.com" has an account and "budi@example.com" does not
- **WHEN** a person tries "sari@example.com" with a wrong password, and then "budi@example.com" with a password
- **THEN** the app shows "Email atau kata sandi salah" each time, and the email stays in the field
- **AND** the two answers of the server have the same content

#### Scenario: Sign in without internet
- **GIVEN** the phone is in airplane mode and has 12 records
- **WHEN** the user taps "Masuk" with complete input
- **THEN** the app tells that this step needs internet (text in work), and does not show "Email atau kata sandi salah"
- **AND** the 12 records stay available

### Requirement: Five wrong passwords start a wait of 15 minutes
After 5 wrong passwords for one email, the server SHALL refuse the next attempt until 15 minutes have passed (AMAN-4). The rule SHALL be the same for an email without an account. The records on the phone SHALL stay available. A reset of the password by email SHALL end the wait. A phone that is signed in SHALL stay signed in.

#### Scenario: The sixth attempt
- **GIVEN** a person entered 5 wrong passwords for "sari@example.com"
- **WHEN** the person enters the correct password less than 15 minutes after the fifth attempt
- **THEN** the server refuses the sign-in, also for a request directly to the server
- **AND** the page "Login dibatasi" shows "Terlalu banyak percobaan" and "Kamu tetap bisa mencatat di HP ini tanpa masuk. Catatan yang sudah ada tidak berubah."

#### Scenario: After the wait
- **GIVEN** 15 minutes have passed since the fifth wrong password
- **WHEN** the user enters the correct password
- **THEN** the user is signed in

#### Scenario: A reset during the wait
- **GIVEN** the wait for "sari@example.com" started 2 minutes ago
- **WHEN** the user makes a new password with the reset link and signs in with it
- **THEN** the user is signed in without the rest of the wait

#### Scenario: Four wrong passwords
- **GIVEN** a person entered 4 wrong passwords
- **WHEN** the user enters the correct password
- **THEN** the user is signed in without a wait

#### Scenario: An email without an account
- **GIVEN** "budi@example.com" has no account
- **WHEN** a person enters 5 wrong passwords for it and tries again
- **THEN** the page "Login dibatasi" shows, the same as for an email with an account

#### Scenario: Record during the wait
- **GIVEN** the page "Login dibatasi" is open, and "Tunai" has Rp 100.000
- **WHEN** the user goes back and saves an expense of Rp 20.000
- **THEN** the balance is Rp 80.000

### Requirement: The app never asks for bank secrets
The app SHALL NOT ask for a bank PIN, an OTP, a bank password or a complete card number (AMAN-5). The pages "Buat akun", "Masuk", "Login dibatasi" and "Buat kata sandi baru" SHALL tell this to the user.

#### Scenario: Read the pages
- **WHEN** a tester opens each page of this change
- **THEN** no field asks for a bank PIN, an OTP, a bank password or a card number
- **AND** the four pages show "Kami tidak pernah meminta PIN, OTP, atau kata sandi bankmu."

### Requirement: The sync waits for the proof of the email
The sync SHALL start only after the user opens the proof link in the email (SINK-22). The link SHALL be valid for 24 hours, and the user SHALL be able to ask for a new one. The account and the records on the phone SHALL work before that. The server SHALL obey this rule, not only the app.

#### Scenario: Use the app before the proof
- **GIVEN** the user made an account and did not open the link
- **WHEN** the user saves "Kopi" of Rp 20.000
- **THEN** the phone has the record, and the server does not have it
- **AND** the page "Sinkronisasi" tells that the user must open the link in the email first (screen in work)

#### Scenario: Open the link
- **GIVEN** the local email capture has the proof email for "sari@example.com"
- **WHEN** the user opens the link on the phone or on a different device
- **THEN** the email is proved, and the app lets the user start the sync
- **AND** nothing is sent before the consent and the recovery code are complete

#### Scenario: The link is too old
- **GIVEN** one proof link is 23 hours old, and another one is 25 hours old
- **WHEN** the user opens each link
- **THEN** the first link proves the email, and the second one shows "Tautan tidak berlaku" and proves nothing

#### Scenario: Ask for a new link
- **GIVEN** the email is not proved, and the first link is lost or too old
- **WHEN** the user asks for a new link in the app
- **THEN** the local email capture has a new email, the app shows "Tautan dikirim lagi", and the new link proves the email

#### Scenario: Ask for a new link without internet
- **GIVEN** the phone is in airplane mode
- **WHEN** the user asks for a new link
- **THEN** the app tells that the email is not sent and that this step needs internet (text in work)

#### Scenario: Open the link two times
- **GIVEN** the user opened the link
- **WHEN** the user opens the same link again
- **THEN** the email stays proved, and the account does not change

#### Scenario: The link is not correct
- **WHEN** a person opens a proof link with one changed character
- **THEN** no email is proved, and the page tells that the link is not valid (text in work)

#### Scenario: Send directly to the server before the proof
- **GIVEN** the email of the account is not proved
- **WHEN** a tester sends synced data directly to the server with the session of this account
- **THEN** the server refuses it and stores nothing

### Requirement: A reset request gives the same answer for each email
A user who forgot the password SHALL be able to ask for a reset link by email (SINK-11). The answer SHALL be the same for an email with an account and for an email without one.

#### Scenario: Ask for a link
- **GIVEN** "sari@example.com" has an account
- **WHEN** the user taps "Lupa kata sandi?", enters the email and taps "Kirim tautan"
- **THEN** the page shows "Kalau sari@example.com terdaftar, tautan untuk membuat kata sandi baru sudah dikirim." and "Tautan berlaku 1 jam dan hanya bisa dipakai sekali. Kalau belum ada, periksa juga folder spam."
- **AND** the local email capture has one email with a link

#### Scenario: An email without an account
- **GIVEN** "budi@example.com" has no account
- **WHEN** a person asks for a link for it
- **THEN** the page shows the same text with "budi@example.com", and the local email capture has no email
- **AND** the content of the server answer is the same, and its response time does not show if the account exists

#### Scenario: Ask without internet
- **GIVEN** the phone is in airplane mode
- **WHEN** the user taps "Kirim tautan"
- **THEN** the app tells that this step needs internet (text in work), keeps the email and does not show "Periksa emailmu"

### Requirement: A reset link works one time in one hour
A reset link SHALL work one time and SHALL be valid for 1 hour (SINK-11). After the reset, the user SHALL sign in with the new password.

#### Scenario: Make a new password
- **GIVEN** the link is 59 minutes old and not used
- **WHEN** the user opens it, enters a new password that the app accepts and taps "Simpan kata sandi"
- **THEN** the page shows "Kata sandi sudah diganti" and "Masuk dengan kata sandi barumu. Semua HP lain dikeluarkan. Catatan di HP ini tidak berubah."
- **AND** the new password works, and the old password does not work

#### Scenario: The link is too old
- **GIVEN** the link is 61 minutes old and not used
- **WHEN** the user opens it
- **THEN** the page shows "Tautan tidak berlaku lagi" and "Minta tautan baru", and the password does not change

#### Scenario: The link was used
- **GIVEN** the user made a new password with the link
- **WHEN** a person opens the same link again
- **THEN** the page shows "Tautan tidak berlaku lagi", and the password does not change

#### Scenario: The server refuses the new password
- **GIVEN** the link is valid
- **WHEN** the user enters "passwordpassword"
- **THEN** the page shows "Terlalu mudah ditebak", and the same link still works for a better password

### Requirement: A reset signs out all other phones
After a reset, all other phones SHALL be signed out (SINK-13). Their records SHALL stay. Their unsent changes SHALL wait until the user signs in again.

#### Scenario: The other phone has unsent changes
- **GIVEN** HP B is signed in, has 40 records and has 2 unsent changes, and the user made a new password on HP A
- **WHEN** HP B connects to the server
- **THEN** HP B shows "Masuk lagi di HP ini", "Kata sandi akunmu sudah diganti, jadi semua HP lain dikeluarkan." and "2 perubahan"
- **AND** HP B still has its 40 records, and the server does not have the 2 changes

#### Scenario: Continue without a sign-in
- **GIVEN** HP B shows "Masuk lagi di HP ini"
- **WHEN** the user taps "Lanjut tanpa masuk" and saves "Kopi" of Rp 20.000
- **THEN** HP B has the record, and the number of unsent changes is 3

#### Scenario: Sign in again
- **GIVEN** HP B was signed out and has 2 unsent changes
- **WHEN** the user signs in on HP B with the new password
- **THEN** HP B sends the 2 changes one time, and all phones have them

### Requirement: A reset restores the account and not the records
The reset pages SHALL explain that a new password restores the account and does not open the records (SINK-17). A phone that still has the records SHALL open them immediately after the sign-in. Any other phone SHALL obey the rules of the spec `new-phone` (SINK-16).

#### Scenario: Read the explanation
- **WHEN** the user opens "Lupa kata sandi" and then the page "Buat kata sandi baru"
- **THEN** the pages tell that the new password does not open the records on a new phone, and that the old phone or the recovery code is necessary (text in work)

#### Scenario: A phone that still has the records
- **GIVEN** HP A has 40 records, and the user made a new password
- **WHEN** the user signs in on HP A
- **THEN** HP A shows the 40 records and syncs without a QR and without the recovery code

#### Scenario: A phone without the records
- **GIVEN** the user made a new password
- **WHEN** the user signs in on a phone that never had the records
- **THEN** the phone tells that the records are locked and asks for the QR or the recovery code

### Requirement: A user can sign out of all devices
A user SHALL be able to sign out of all devices, and this includes the current phone (AMAN-4). The records on each phone SHALL stay.

#### Scenario: Sign out of all devices
- **GIVEN** HP A and HP B are signed in, and HP B has 2 unsent changes
- **WHEN** the user taps "Keluar dari semua perangkat" on HP A, reads "Kamu perlu masuk lagi untuk membuka akun di setiap perangkat." and confirms
- **THEN** HP A is signed out, and the server refuses the next request of HP B
- **AND** the two phones keep their records, and the 2 changes of HP B wait

#### Scenario: Cancel
- **WHEN** the user taps "Batal" on this question
- **THEN** the two phones stay signed in

#### Scenario: No internet
- **GIVEN** HP A is in airplane mode
- **WHEN** the user confirms "Keluar dari semua perangkat"
- **THEN** the app tells that this step needs internet (text in work), and no phone is signed out
