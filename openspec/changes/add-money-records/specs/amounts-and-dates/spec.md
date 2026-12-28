# Spec Delta

## Purpose

Makes each amount exact and keeps each record on its own day. The same data gives the same numbers on each phone.

## ADDED Requirements

### Requirement: Amounts are exact
The app SHALL store and calculate each amount exactly to the smallest unit of its currency (UANG-1). A sum SHALL NOT have a small difference.

#### Scenario: Ten equal expenses
- **GIVEN** a wallet has Rp 1.000.000
- **WHEN** the user saves ten expenses of Rp 25.500
- **THEN** the balance is exactly Rp 745.000

#### Scenario: Add sen
- **GIVEN** a test has the amounts Rp 0,10 and Rp 0,20
- **WHEN** the test adds them
- **THEN** the result is exactly Rp 0,30

### Requirement: Each amount has a currency
The app SHALL store a currency code with each amount (UANG-2). The number of decimal digits SHALL follow the currency (UANG-3). The app SHALL NOT add amounts of different currencies (PRD 4.2). In version 1, a user can record only whole rupiah (CAT-2). Only calculated data and test data can have sen.

#### Scenario: Decimal digits of three currencies
- **GIVEN** a test has one amount in rupiah, one in yen and one in Kuwaiti dinar
- **WHEN** the test reads the number of decimal digits
- **THEN** the numbers are 2, 0 and 3

#### Scenario: Two different currencies
- **GIVEN** a test has one amount in rupiah and one in yen
- **WHEN** the test adds them
- **THEN** the calculation gives an error and no total

### Requirement: Rupiah has one form on all screens
The app SHALL show rupiah as in the design: "Rp", a space, and a period for each thousand. The app SHALL show no decimals for full rupiah, and SHALL show sen when an amount has sen (UANG-4).

#### Scenario: Full rupiah
- **GIVEN** an expense of Rp 25.500
- **WHEN** a screen shows its amount
- **THEN** the text is "−Rp 25.500"

#### Scenario: An amount with sen
- **GIVEN** test data has a balance of 25.500 rupiah and 75 sen
- **WHEN** a screen shows the balance
- **THEN** the text is "Rp 25.500,75"

### Requirement: The app rounds only at the end
The app SHALL round only the final result of a calculation, to the smallest unit of the currency. A value exactly in the middle SHALL go away from zero (UANG-5).

#### Scenario: Half a sen
- **GIVEN** a test divides Rp 10,01 and −Rp 10,01 by 2
- **WHEN** the test rounds the results
- **THEN** the results are Rp 5,01 and −Rp 5,01

### Requirement: A record stays on its local day
The app SHALL store the local date and the time zone of each record (TGL-1). A change of the time zone SHALL NOT move a record to a different day or month.

#### Scenario: The phone moves to a different time zone
- **GIVEN** the user in Jakarta saves an expense of Rp 18.000 on 31 December 2026 at 23.30
- **WHEN** the phone changes to the time zone of Jayapura, where it is 1 January 2027
- **THEN** the record still has the date 31 December 2026, and "Keluar" of December 2026 still counts it

#### Scenario: A record just after midnight
- **GIVEN** the local time of the phone in Jakarta is 1 January 2027 at 00.30
- **WHEN** the user opens the entry form and saves an expense
- **THEN** the date of the record is 1 January 2027

### Requirement: No date is after the current day
The app SHALL NOT accept a date after the current day for a record or for the balance date of a wallet (TGL-1). The current day SHALL be the local day of the phone at the time of the save. When the user changes a record or a wallet and keeps its date, the app SHALL NOT check the date again (owner decision 95). A plan for a later day is part of "Tagihan" in stage 4.

#### Scenario: The current day and the next day
- **GIVEN** the current day is 21 December 2026
- **WHEN** the user saves an expense on 21 December 2026, and a test tries to save an expense on 22 December 2026
- **THEN** the app saves the first record and refuses the second record

#### Scenario: The day changes while the calendar is available
- **GIVEN** the user opened the entry form on 21 December 2026 at 23.59
- **WHEN** the user opens the calendar on 22 December 2026 at 00.01
- **THEN** the user can select 22 December 2026, and the date in the form stays 21 December 2026 until the user changes it

#### Scenario: A record from a time zone that is ahead
- **GIVEN** the user saved a record in Jayapura on 1 January 2027, and the phone is now in Jakarta, where it is 31 December 2026
- **WHEN** the user opens the app
- **THEN** the record stays on 1 January 2027, and the app removes nothing
- **AND** the user can change the name and the amount of the record while its date stays the same
- **AND** when the user changes the date, the latest possible day is 31 December 2026

### Requirement: The same data gives the same numbers on each phone
The app SHALL give the same balances, totals and shares on Android and on iPhone when the data is the same (UMUM-4).

#### Scenario: Compare two phones
- **GIVEN** an Android phone and an iPhone have the same sample wallets and records
- **WHEN** a tester compares Beranda, "Dompet" and "Transaksi"
- **THEN** all amounts, dates and percentages are the same

### Requirement: A different language does not change the records
All texts, names of days and months, and forms of numbers SHALL be in Indonesian in version 1. The app SHALL be ready for a different language without a change of the records of a user (UMUM-6).

#### Scenario: Change the language in a test
- **GIVEN** a record "Kopi" of Rp 18.000 has the built-in category "Makan & Minum"
- **WHEN** a test gives the app a second language
- **THEN** the texts of the app and the name of the built-in category use the second language
- **AND** the name "Kopi", the amount, the date and the category of the record stay the same
