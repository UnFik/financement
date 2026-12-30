# Spec Delta

## Purpose

Calculates the due dates of a bill: one time, each month or each year, also in short months and in other time zones.

## ADDED Requirements

### Requirement: A user can select one of three schedules
The panel "Jadwal tagihan" SHALL offer "Sekali", "Bulanan" and "Tahunan" (TAG-19). "Sekali" SHALL ask for a date, "Bulanan" for a day from 1 to 31, and "Tahunan" for a month and a day.

#### Scenario: The three choices
- **WHEN** the user taps the row "Jadwal"
- **THEN** the panel shows "Sekali" with "Satu kali bayar, tidak berulang", "Bulanan" with "Setiap bulan, termasuk cicilan" and "Tahunan" with "Contoh: pajak kendaraan"

#### Scenario: A one-time bill
- **GIVEN** today is 21 December 2026
- **WHEN** the user selects "Sekali" and "Pakai 23 Desember"
- **THEN** the form shows "Jadwal · 2 hari lagi" and "Sekali · 23 Des 2026"

#### Scenario: A one-time bill has no next date
- **GIVEN** "Servis motor" is due one time on 23 December 2026
- **WHEN** the user pays it
- **THEN** "Akan jatuh tempo" does not show "Servis motor" again

### Requirement: A monthly bill uses the last day of a short month
When a month does not have the selected day, the due date SHALL be the last day of this month. The next month that has the day SHALL use the selected day again (TAG-1).

#### Scenario: Day 31
- **GIVEN** a bill is due on day 31 from 31 December 2026
- **WHEN** the app calculates the next five dates
- **THEN** they are 31 January, 28 February, 31 March, 30 April and 31 May 2027

#### Scenario: Day 29 and day 30
- **WHEN** the app calculates the dates in February 2027 and February 2028 for day 29 and for day 30
- **THEN** they are 28 February 2027 for the two bills, and 29 February 2028 for the two bills

#### Scenario: The panel explains the rule
- **WHEN** the user selects day 31
- **THEN** the panel shows "Di bulan yang lebih pendek, tanggal 29 sampai 31 memakai hari terakhir." and "Pakai tanggal 31"

### Requirement: A yearly bill of 29 February uses 28 February in a normal year
A yearly bill SHALL have the same day and month each year. A bill of 29 February SHALL be due on 28 February in a year without 29 February (TAG-19).

#### Scenario: 29 February
- **GIVEN** a yearly bill is due on 29 February
- **WHEN** the app calculates the dates of 2027, 2028 and 2029
- **THEN** they are 28 February 2027, 29 February 2028 and 28 February 2029

#### Scenario: A vehicle tax
- **GIVEN** today is 21 December 2026
- **WHEN** the user adds "Pajak kendaraan" with "Tahunan" on 15 January
- **THEN** the first date is 15 January 2027, and the date after its payment is 15 January 2028

### Requirement: A due date is a date without a time
A due date SHALL be the same date in each time zone (TGL-2). The app SHALL NOT move it because of a weekend or a holiday (TGL-6). The number of days SHALL use the local date of the phone.

#### Scenario: A different time zone
- **GIVEN** "Internet" is due on 25 December 2026, and the phone uses WIB
- **WHEN** the phone changes to WITA and then to WIT
- **THEN** the due date is still 25 December 2026

#### Scenario: The local date decides
- **GIVEN** "Listrik" is due on 19 December 2026, and the time is 23.30 WIB on 19 December
- **WHEN** the phone changes to WIT, where it is 01.30 on 20 December
- **THEN** the bill shows "Terlambat 1 hari", and its due date does not change

#### Scenario: A Sunday
- **GIVEN** a bill is due on 27 December 2026, a Sunday
- **WHEN** the user opens "Tagihan"
- **THEN** the due date is 27 December 2026

### Requirement: The next date comes after a payment or a skip
When the user pays a due date in full or skips it, the next date SHALL show in "Akan jatuh tempo". When a date stays unpaid, the next date SHALL also show from the first day of its budget period. No date SHALL be lost when the app was closed for a long time (TAG-4).

#### Scenario: After a payment
- **GIVEN** the user pays "Listrik" of 19 December on 21 December 2026
- **WHEN** the user opens "Tagihan"
- **THEN** the next date of "Listrik" is 19 January 2027

#### Scenario: Not paid in the new period
- **GIVEN** the start day is 25, and "Listrik" of 19 December 2026 is not paid
- **WHEN** the user opens "Tagihan" on 24 December and on 25 December
- **THEN** 19 January 2027 is not in the list on 24 December, and it is in the list on 25 December

#### Scenario: The app was closed
- **GIVEN** the user did not open the app from 1 December 2026 to 20 February 2027, "Internet" is due on day 25, and the start day is 1
- **WHEN** the user opens "Tagihan" on 20 February
- **THEN** 25 December and 25 January are late with 57 and 26 days, and 25 February is in "Akan jatuh tempo"
