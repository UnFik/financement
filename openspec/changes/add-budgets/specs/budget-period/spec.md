# Spec Delta

## Purpose

Lets the month of the budgets start on the payday, and makes sure that each record is in exactly one period.

## ADDED Requirements

### Requirement: A user can select the start day of the month
A user SHALL be able to select a start day from 1 to 31 (TGL-5). The start day SHALL be 1 until the user changes it. "Awal bulan" in "Pengaturan" SHALL open the page and SHALL show the selected day.

#### Scenario: The start value
- **GIVEN** the user did not change the start day, and today is 21 December 2026
- **WHEN** the user opens "Anggaran"
- **THEN** the period is 1 to 31 December 2026, and "Awal bulan" shows "Tanggal 1"

#### Scenario: Save day 25
- **WHEN** the user opens "Awal bulan", selects 25 and taps "Simpan"
- **THEN** "Pengaturan" shows "Awal bulan" with "Tanggal 25"

### Requirement: A period goes from start day to start day
A period SHALL start on the start day and SHALL end on the day before the next start (R-2.1, TGL-5). The local date of a record SHALL decide its period. The time of the record and the time zone SHALL NOT change it (TGL-1).

#### Scenario: The example of the PRD
- **GIVEN** the start day is 25 since October 2026, and "Makan & Minum" has a limit of Rp 1.000.000 in the two periods
- **WHEN** the user saves an expense of Rp 40.000 on 24 December and an expense of Rp 60.000 on 25 December 2026
- **THEN** the period 25 November to 24 December has a used amount of Rp 40.000 and "Sisa Rp 960.000"
- **AND** the period 25 December 2026 to 24 January 2027 has a used amount of Rp 60.000 and "Sisa Rp 940.000"

#### Scenario: The next period starts while the app is open
- **GIVEN** the start day is 25, and "Anggaran" is open on 24 December 2026
- **WHEN** the date changes to 25 December and the user goes back to the app
- **THEN** "Anggaran" shows the period "25 Des – 24 Jan"

### Requirement: A short month starts on its last day
When the start day is not in a month, the period SHALL start on the last day of this month (TGL-5). The next month SHALL use the selected day again.

#### Scenario: Start day 31
- **GIVEN** the start day is 31 since December 2026, and expenses of Rp 10.000, Rp 20.000 and Rp 30.000 are on 27 February, 28 February and 31 March 2027
- **WHEN** the app calculates the periods
- **THEN** Rp 10.000 is in 31 January to 27 February, Rp 20.000 in 28 February to 30 March, and Rp 30.000 in 31 March to 29 April 2027

#### Scenario: Start day 30
- **GIVEN** the start day is 30 since December 2026
- **WHEN** the app calculates the periods of 2027
- **THEN** they are 30 January to 27 February, 28 February to 29 March, and 30 March to 29 April

#### Scenario: Start day 29 in a normal year and a leap year
- **GIVEN** the start day is 29 since December 2026
- **WHEN** the app calculates the periods
- **THEN** in 2027 a period starts on 28 February and ends on 28 March
- **AND** in 2028 a period starts on 29 February and ends on 28 March

#### Scenario: A year of records
- **GIVEN** the start day is each value from 1 to 31, and each day from 1 January 2027 to 31 December 2028 has one expense of Rp 1.000
- **WHEN** the app adds the use of all periods
- **THEN** the sum is Rp 731.000 for each start day, and no expense is in two periods

### Requirement: The app shows the transition period before the save
When the user selects a new start day, the app SHALL show the dates and the number of days of the transition period and of the next period, before the user saves (R-2.3). Without "Simpan", nothing SHALL change.

#### Scenario: From day 1 to day 25
- **GIVEN** the start day is 1, and today is 21 December 2026
- **WHEN** the user selects 25
- **THEN** the page shows "Periode peralihan" "1–24 Des 2026", "Peralihan" "1–24 Des" "24 hari", "Berikutnya" "25 Des – 24 Jan" "31 hari" and "Periode yang lalu tetap sama."

#### Scenario: Leave without a save
- **GIVEN** the page shows this transition period
- **WHEN** the user goes back without "Simpan"
- **THEN** the start day is still 1, and the period is still 1 to 31 December 2026

#### Scenario: Select the same day
- **GIVEN** the start day is 25
- **WHEN** the user selects 25 and saves
- **THEN** the periods do not change, and the page shows no transition period

### Requirement: A new start day changes only the current and the later periods
The current period SHALL end on the day before the first new start day after its first day. From that day, the new start day SHALL apply (R-2.3). The app SHALL NOT change a period that ended before the current period, its limits or its totals (R-2.2). When the new start day is already past, the current period SHALL become two periods.

#### Scenario: The records of the transition period
- **GIVEN** the start day is 1, "Makan & Minum" has a limit of Rp 2.500.000, and it is used for Rp 1.000.000 from 1 to 21 December 2026
- **WHEN** the user saves the start day 25 on 21 December, and then saves an expense of Rp 200.000 on 24 December and one of Rp 100.000 on 25 December
- **THEN** 1 to 24 December has a used amount of Rp 1.200.000, 48% and "Sisa Rp 1.300.000"
- **AND** 25 December to 24 January has a used amount of Rp 100.000

#### Scenario: Past periods stay the same
- **GIVEN** the start day is 1, and November 2026 has a limit of Rp 1.000.000 with Rp 400.000 used, of which Rp 150.000 is on 26 November
- **WHEN** the user saves the start day 25 on 21 December 2026
- **THEN** the period 1 to 30 November still exists, with Rp 400.000 used and "Sisa Rp 600.000"

#### Scenario: The new start day is already past
- **GIVEN** the start day is 1, "Makan & Minum" has a limit of Rp 2.500.000, and it is used for Rp 2.000.000 from 1 to 24 December and Rp 150.000 on 25 and 26 December 2026
- **WHEN** the user saves the start day 25 on 26 December
- **THEN** 1 to 24 December has Rp 2.000.000 used and 80%
- **AND** the current period is 25 December to 24 January, with a limit of Rp 2.500.000, Rp 150.000 used, 6% and "Sisa Rp 2.350.000"

#### Scenario: From day 25 back to day 1
- **GIVEN** the start day is 25, and today is 21 December 2026
- **WHEN** the user selects 1
- **THEN** the page shows the transition period 25 to 30 November with "6 hari" and the next period 1 to 31 December with "31 hari"

#### Scenario: Change two times before the new day
- **GIVEN** the user changed the start day from 1 to 25 on 21 December 2026
- **WHEN** the user changes it back to 1 on 22 December
- **THEN** the current period is 1 to 31 December again, and the next one is 1 to 31 January

#### Scenario: Each day is in one period
- **GIVEN** the start day changed from 1 to 25 on 21 December 2026, from 25 to 31 on 10 January 2027 and from 31 to 5 on 15 February 2027, and each day from 1 November 2026 to 30 April 2027 has one expense of Rp 1.000
- **WHEN** the app adds the use of all periods
- **THEN** the sum is Rp 181.000, each period starts on the day after the end of the period before, and no day is in two periods

### Requirement: The limits stay for the current period after a new start day
A change of the start day SHALL NOT remove a limit or make it smaller because the period is shorter. When the current period becomes two periods, the two SHALL have the limits from before a move, and the first one SHALL also keep its moves. A limit of the next period SHALL stay in the period after the current one. The change SHALL give no warning (R-2.2, ANG-7).

#### Scenario: A shorter period keeps the full limit
- **GIVEN** "Transportasi" has a limit of Rp 1.200.000 with Rp 860.000 used, and the start day changes from 1 to 25 on 21 December 2026
- **WHEN** the user opens "Anggaran"
- **THEN** 1 to 24 December has the limit Rp 1.200.000, 72% and "Sisa Rp 340.000", and the app showed no warning

#### Scenario: The next period starts empty
- **GIVEN** the start day changed from 1 to 25 on 21 December 2026
- **WHEN** the user opens "Anggaran" on 25 December
- **THEN** the page shows "Belum ada batas", and "Salin dari bulan lalu" copies the limits of 1 to 24 December

#### Scenario: The next period already has a limit
- **GIVEN** the start day is 1, and the user prepared a limit of Rp 1.500.000 for "Makan & Minum" for 1 to 31 January 2027
- **WHEN** the user changes the start day to 25 on 21 December 2026
- **THEN** the limit of Rp 1.500.000 is in the next period, 25 December to 24 January

### Requirement: All pages use the same month
"Masuk" and "Keluar" on Beranda and on the page of a wallet, the filter of the month on "Transaksi" and the budgets SHALL use the same period (UMUM-1, TGL-5, R-2.2). With the start day 1, the pages SHALL show the name of the month as before. With a different start day or in a transition period, they SHALL show the dates of the period.

#### Scenario: Beranda and "Transaksi"
- **GIVEN** the start day is 25 since October 2026, today is 21 December, and the user has expenses of Rp 70.000 on 24 November, Rp 40.000 on 26 November and Rp 60.000 on 20 December
- **WHEN** the user opens Beranda and then "Transaksi"
- **THEN** "Keluar" is Rp 100.000, and the filter shows "25 Nov – 24 Des" with two records and −Rp 100.000

#### Scenario: Beranda shows the dates of the period
- **GIVEN** the start day is 25 since October 2026, and today is 21 December
- **WHEN** the user opens Beranda
- **THEN** the totals have the dates "25 Nov – 24 Des"

#### Scenario: Start day 1
- **GIVEN** the user did not change the start day
- **WHEN** the user opens Beranda, "Transaksi" and a wallet after the update of the app
- **THEN** the names of the months and all totals are the same as before the update
