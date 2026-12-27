# Spec Delta

## Purpose

Lets each user read and use all screens of stage 1: with large text, with a screen reader, and without a difference that only a colour shows.

## ADDED Requirements

### Requirement: A colour is never the only sign
All screens SHALL show the type of a record and a state with a sign, a word or a symbol together with the colour (AKSES-1). This rule SHALL apply to income, expenses, a selected choice, an active filter and an error.

#### Scenario: Read a list without colours
- **GIVEN** a tester sets the phone to grey colours, and a wallet has an expense of Rp 18.000 and an income of Rp 50.000
- **WHEN** the tester reads the records of the wallet
- **THEN** the tester can tell the expense from the income

#### Scenario: Read an error without colours
- **GIVEN** a tester sets the phone to grey colours
- **WHEN** the tester taps "Simpan" on an empty form
- **THEN** a text next to each field tells the error

### Requirement: The text has sufficient contrast
On all screens of stage 1, normal text SHALL have a contrast of 4,5:1 or more, and large text SHALL have a contrast of 3:1 or more (AKSES-2). This rule SHALL apply to the light and the dark appearance.

#### Scenario: Light and dark
- **WHEN** a tester measures the texts of each screen in the light and in the dark appearance
- **THEN** each normal text has 4,5:1 or more, and each large text has 3:1 or more

### Requirement: Text at 200% stays complete
All screens SHALL stay complete and usable when the text of the phone is at 200% (AKSES-3).

#### Scenario: The entry form at 200%
- **GIVEN** the text size of the phone is 200%
- **WHEN** the user makes a complete expense of Rp 999.999.999.999
- **THEN** each text and each button is complete, the part above the keypad scrolls, and the keypad and "Simpan" stay on the screen

#### Scenario: The lists at 200%
- **GIVEN** the text size of the phone is 200%
- **WHEN** the user opens Beranda, "Dompet" and "Transaksi"
- **THEN** no text covers a different text, the wallets are in one column, and the user can reach all filters

### Requirement: The screen reader says names, amounts and states
The screen reader SHALL say the name of each button, each amount with its sign, and each state (AKSES-5). A button that has only an icon SHALL have a name.

#### Scenario: Use the form with a screen reader
- **GIVEN** the screen reader of the phone is on
- **WHEN** the user makes a complete expense without a look at the screen
- **THEN** the reader says the name of each key, the type, the amount, the category, the wallet and the date
- **AND** the user can save the record

#### Scenario: Buttons with only an icon
- **GIVEN** the screen reader of the phone is on
- **WHEN** the user touches the icons for close, favorites, camera, trash, delete, archive, back and profile
- **THEN** the reader says a different name for each icon

#### Scenario: A choice that is not possible
- **GIVEN** the screen reader of the phone is on, and "Dari" has "Rekening Utama"
- **WHEN** the user touches "Rekening Utama" in the choices of "Ke"
- **THEN** the reader says the name of the wallet, "Sudah dipakai di Dari" and that the choice is not possible

#### Scenario: An error shows
- **GIVEN** the screen reader of the phone is on, and the form has no amount
- **WHEN** the user taps "Simpan"
- **THEN** the reader says "Isi nominal di atas nol"

### Requirement: The screen reader says a change on the page
When a text changes without a move of the focus, the screen reader SHALL say the new text one time (AKSES-5). This rule SHALL apply to an error, a notice, the entered amount, the month of the calendar and the rest of a split. It SHALL apply on Android and on iPhone (UMUM-4).

#### Scenario: The rest of a split changes
- **GIVEN** the screen reader is on, and "Bagi kategori" shows "Sisa Rp 100.000 belum dibagi"
- **WHEN** the user enters Rp 70.000 for one part
- **THEN** the reader says "Sisa Rp 30.000 belum dibagi" one time, on Android and on iPhone

### Requirement: A user can check, cancel or confirm a change
Each change or deletion of data SHALL have a check before the save, a confirmation, or a way back (AKSES-6).

#### Scenario: Each action has a way back
- **WHEN** a tester does each of these actions: delete a record, archive a category, archive a wallet, delete a favorite, adjust a balance, move an opening balance, change a record
- **THEN** a deletion and an archive ask for a confirmation, "Sesuaikan saldo" shows the difference before the save, the move of an opening balance needs an answer of the user, and the user can change a record again

### Requirement: Each bar has numbers in text
The bar of the wallet shares and the bar of a split SHALL have the same data as text (AKSES-7).

#### Scenario: Read the shares without the bar
- **GIVEN** the balances are Rp 24.800.000, Rp 2.150.000 and Rp 1.450.000
- **WHEN** a user opens "Dompet" with a screen reader
- **THEN** the reader says each wallet with 87%, 8% and 5%
