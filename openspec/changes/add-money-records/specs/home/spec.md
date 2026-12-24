# Spec Delta

## Purpose

Shows a user the most important numbers on the first page: the personal balance, the money in and out of the month, and the records of the current day.

## ADDED Requirements

### Requirement: Beranda shows the balance and the totals of the month
Beranda SHALL show "Saldo pribadi", and "Masuk" and "Keluar" of the current month (UMUM-1). In stage 1 the month SHALL be the calendar month. "Masuk" SHALL count only income. "Keluar" SHALL count only expenses. A transfer (CAT-3) and an adjustment (PRD 4.4) SHALL NOT be in these totals.

#### Scenario: Totals of one month
- **GIVEN** "Rekening Utama" and "Tunai" have opening balances of Rp 1.000.000 and Rp 100.000
- **WHEN** in December the user saves an income of Rp 5.000.000, expenses of Rp 18.000 and Rp 32.000, and a transfer of Rp 50.000 without a fee
- **THEN** Beranda shows "Saldo pribadi" Rp 6.050.000, "Masuk" Rp 5.000.000 and "Keluar" Rp 50.000

#### Scenario: A new month starts
- **GIVEN** "Saldo pribadi" is Rp 6.050.000 on 31 December 2026
- **WHEN** the user opens Beranda on 1 January 2027
- **THEN** "Masuk" and "Keluar" are Rp 0, and "Saldo pribadi" is still Rp 6.050.000

#### Scenario: A credit card does not change the total
- **GIVEN** "Tunai" has Rp 1.000.000, "Kartu pribadi" has an owed amount of Rp 500.000, and "Keluar" of December is Rp 0
- **WHEN** the user saves an expense of Rp 100.000 from "Kartu pribadi" and opens Beranda
- **THEN** "Saldo pribadi" is Rp 1.000.000, and "Keluar" is Rp 100.000

### Requirement: Beranda shows the records of the current day
Beranda SHALL show the records of the current day below "Hari ini" with the total "Keluar" of the day. This total SHALL use the same rule as the total of a day on "Transaksi". Each amount SHALL have the same sign as on "Transaksi" (AKSES-1). The heading and the rows SHALL open "Transaksi" (UMUM-7).

#### Scenario: Two expenses today
- **GIVEN** the current day has "Kopi" of Rp 18.000 from "Tunai" and "Makan siang" of Rp 32.000 from "Dompet digital"
- **WHEN** the user opens Beranda
- **THEN** "Hari ini" shows "Keluar Rp 50.000" and the two records with their wallets
- **AND** a tap on "Hari ini" opens "Transaksi"

#### Scenario: An income today
- **GIVEN** the current day has expenses of Rp 50.000 and the income "Gaji" of Rp 5.000.000
- **WHEN** the user opens Beranda
- **THEN** "Hari ini" shows "Keluar Rp 50.000", and the row "Gaji" shows +Rp 5.000.000

#### Scenario: No records today
- **GIVEN** the user has records on earlier days and no record on the current day
- **WHEN** the user opens Beranda
- **THEN** the heading "Hari ini" stays visible with "Belum ada catatan hari ini" and "Ketuk + untuk mencatat."
- **AND** a tap on the heading opens "Transaksi"

### Requirement: Beranda without records explains the next step
When the user has no records, Beranda SHALL show the wallets, one explanation and one hint near the add button (UMUM-3). Beranda SHALL NOT show sample data.

#### Scenario: After the first wallet
- **GIVEN** the user made the wallet "Uang harian" with Rp 500.000 and has no records
- **WHEN** Beranda opens
- **THEN** the page shows "Saldo pribadi" Rp 500.000, a card with "Uang harian", "Tunai" and Rp 500.000, "Belum ada catatan" and "Catatan pertamamu akan muncul di sini."
- **AND** the hint near the add button is "Ketuk + untuk catatan pertama"

#### Scenario: After the first record
- **GIVEN** Beranda shows the hint
- **WHEN** the user saves the first record and goes back to Beranda
- **THEN** the hint and "Belum ada catatan" are not visible, and "Hari ini" shows the record

### Requirement: A user who skipped the introduction gets the warning about data
After "Lewati" in the introduction, Beranda SHALL show a warning that the app can lose data without an account (PRD 5.1). The warning SHALL stay until the user saves the first record. A user who completed the introduction has seen this warning and SHALL NOT get it again.

#### Scenario: The user skipped the introduction
- **WHEN** the user taps "Lewati" on step 1, 2 or 3
- **THEN** Beranda shows "Tanpa akun, data bisa hilang bila HP rusak atau app dihapus. Buat akun kapan saja untuk cadangan."

#### Scenario: The user completed the introduction
- **WHEN** the user taps "Mulai mencatat" on step 3
- **THEN** Beranda opens without the warning

### Requirement: Beranda does not show the parts of later stages
In stage 1, Beranda SHALL NOT show the row of the week, "Perlu ditindak", "Akan datang", a budget or a bill (UMUM-1, UMUM-3).

#### Scenario: Beranda with records
- **GIVEN** the user has records in the current month
- **WHEN** the user opens Beranda
- **THEN** the page has only the balance, the month totals, the records of the current day and the menu
