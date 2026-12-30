# Spec Delta

## Purpose

Records the value of investments that the user enters. The app does not know a market price and gives no advice.

## ADDED Requirements

### Requirement: A user can record an investment
A user SHALL be able to record an investment with a name of at most 50 characters, its value and the date of this value (PRD 2.4). The date SHALL NOT be after the current day. "Investasi" SHALL show "Nilai tercatat" as the sum and the share of each investment in text. The app SHALL NOT get a price from the internet.

#### Scenario: Two investments
- **GIVEN** the user recorded "Reksa dana" Rp 80.000.000 and "Emas" Rp 40.000.000
- **WHEN** the user opens "Investasi"
- **THEN** the page shows "Nilai tercatat" Rp 120.000.000, 67% and 33%

#### Scenario: A date in the future
- **GIVEN** today is 21 December 2026
- **WHEN** the user selects the date of the value
- **THEN** the user cannot select 22 December 2026

### Requirement: Each value has its date, and an old value has a mark
Each investment SHALL show the date of its last value (KAY-6). A value that is more than 30 local days old SHALL have the mark "! Nilai lama" (T-6). The app SHALL NOT call a value the current price. An old value SHALL stay in the net worth.

#### Scenario: One old value
- **GIVEN** today is 21 December 2026, "Reksa dana" has a value of 20 December and "Emas" one of 1 July 2026
- **WHEN** the user opens "Investasi"
- **THEN** "Reksa dana" shows "Dicatat 20 Des 2026", "Emas" shows "! Nilai lama · 1 Jul 2026", and no text has "harga terkini"

#### Scenario: Day 30 and day 31
- **GIVEN** the last value is of 21 November 2026
- **WHEN** the user opens the page on 21 December and on 22 December
- **THEN** there is no mark on 21 December, and there is a mark on 22 December

### Requirement: A new value is not income
The user SHALL be able to enter a new value with its date. The page SHALL show the old value, the difference and the new net worth before the save. The difference SHALL change the net worth, but not a wallet, "Masuk" or "Keluar" (KAY-7). The app SHALL keep the values from before.

#### Scenario: A higher value
- **GIVEN** "Emas" has Rp 40.000.000, "Kekayaan bersih" is Rp 148.750.000, and "Masuk" is Rp 5.000.000
- **WHEN** the user enters Rp 41.000.000 on 21 December 2026
- **THEN** the page showed "Perubahan" +Rp 1.000.000 and "Kekayaan menjadi" Rp 149.750.000
- **AND** after the save, "Kekayaan bersih" is Rp 149.750.000, and "Masuk" is still Rp 5.000.000

#### Scenario: A lower value
- **WHEN** the user enters Rp 39.000.000 for "Emas" of Rp 40.000.000
- **THEN** "Kekayaan bersih" is Rp 1.000.000 lower, and "Keluar" does not change

#### Scenario: A value of an earlier date
- **GIVEN** the last value of "Emas" is Rp 41.000.000 of 21 December 2026
- **WHEN** the user adds Rp 40.500.000 with the date 1 December 2026
- **THEN** the history has the value, and "Emas" still counts with Rp 41.000.000

### Requirement: Buying an investment moves assets
The user SHALL be able to buy a new investment, or more of an existing one, from a wallet (KAY-7). The wallet SHALL go down and the value SHALL go up by the same amount. The purchase SHALL be in "Transaksi", but not in "Keluar" and not in a budget. For an existing investment, the purchase SHALL NOT change the date of the last value.

#### Scenario: Buy a new investment
- **GIVEN** "Rekening Utama" has Rp 24.800.000, "Kekayaan bersih" is Rp 148.750.000, and "Keluar" is Rp 5.508.000
- **WHEN** the user buys "Obligasi" for Rp 5.000.000
- **THEN** "Rekening Utama" has Rp 19.800.000, "Obligasi" has Rp 5.000.000, and "Kekayaan bersih" and "Keluar" are the same as before

#### Scenario: Buy more
- **GIVEN** "Emas" has Rp 40.000.000 with an old value of 1 July 2026
- **WHEN** the user buys Rp 2.000.000 more on 21 December 2026
- **THEN** "Emas" has Rp 42.000.000 and still shows "! Nilai lama · 1 Jul 2026"

#### Scenario: Delete the purchase
- **WHEN** the user deletes the record of this purchase and then restores it
- **THEN** "Emas" has Rp 40.000.000 and the wallet gets Rp 2.000.000 back, and then the two have the values from before the deletion
