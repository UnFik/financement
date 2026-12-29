# Spec Delta

## Purpose

Prepares a salary or a regular transfer on its day, and changes a balance only after the user confirms it.

## ADDED Requirements

### Requirement: A user can make a schedule for a regular record
"Transaksi rutin" SHALL let the user save a schedule with "Nominal", "Jenis", "Nama", "Jadwal" and "Dompet" for an income or a transfer (R-1). An income SHALL also have a category, and a transfer SHALL have two different wallets, as in stage 1. The design does not show these two fields (screen in work). A schedule SHALL be monthly.

#### Scenario: A salary
- **WHEN** the user saves "Gaji" with "Pemasukan", Rp 5.000.000, "Setiap tanggal 25" and "Rekening Utama"
- **THEN** the page shows "Berikutnya" with the next date, and no balance changes

#### Scenario: A regular transfer
- **WHEN** the user saves a transfer of Rp 500.000 from "Rekening Utama" to "Tabungan" on day 26
- **THEN** the schedule is saved with the two wallets, and no balance changes

#### Scenario: No schedule
- **GIVEN** the user has no schedule
- **WHEN** the user opens "Transaksi rutin"
- **THEN** the page shows "Belum ada jadwal", "Mulai dari pemasukan rutin." and "Atur jadwal"

### Requirement: A regular record waits for a confirmation
On its day, a schedule SHALL give one period with the state "Menunggu". A balance, a total and a budget SHALL change only after the confirmation (R-1.1). The confirmation SHALL make one record with the date of the schedule. Each period SHALL make one record at most.

#### Scenario: The salary comes
- **GIVEN** "Rekening Utama" has Rp 1.000.000, and "Gaji" Rp 5.000.000 has the day 25
- **WHEN** the user opens the app on 25 December 2026
- **THEN** "Gaji" waits with "25 Des", and "Rekening Utama" still has Rp 1.000.000

#### Scenario: Confirm the salary
- **WHEN** the user confirms the period of 25 December
- **THEN** "Rekening Utama" has Rp 6.000.000, "Transaksi" has one income of Rp 5.000.000 on 25 December, and the period does not wait

#### Scenario: Two fast taps
- **WHEN** the user taps the confirmation two times quickly
- **THEN** there is one income of Rp 5.000.000

#### Scenario: Confirm a transfer
- **GIVEN** "Rekening Utama" has Rp 6.000.000 and "Tabungan" has Rp 0
- **WHEN** the user confirms the transfer of Rp 500.000
- **THEN** they have Rp 5.500.000 and Rp 500.000, and "Masuk" and "Keluar" do not change

#### Scenario: Delete the confirmed record
- **GIVEN** the user confirmed 25 December
- **WHEN** the user deletes the record
- **THEN** the balance goes back, and 25 December waits again and can make one record

### Requirement: All periods wait after a long time
When the app was not opened for more than one period, each period SHALL wait separately (R-1.2). The oldest one SHALL be first. The days 29 to 31 SHALL use the rule of a monthly bill (TAG-1).

#### Scenario: Two periods
- **GIVEN** "Gaji" Rp 5.000.000 has the day 25, and the user confirmed nothing since 24 October 2026
- **WHEN** the user opens "Transaksi rutin" on 21 December 2026
- **THEN** the page shows "2 periode menunggu konfirmasimu", "Belum masuk saldo" Rp 10.000.000, "25 Okt" and "25 Nov", and "Berikutnya" with "25 Des, 4 hari lagi"

#### Scenario: Confirm one of the two
- **WHEN** the user taps "Konfirmasi 25 Okt"
- **THEN** one income of Rp 5.000.000 has the date 25 October 2026, "25 Nov" still waits, and "Belum masuk saldo" is Rp 5.000.000

#### Scenario: Day 31
- **GIVEN** a schedule has the day 31
- **WHEN** the user does not open the app from 1 February to 1 April 2027
- **THEN** 28 February and 31 March wait

### Requirement: A changed schedule does not change the past
A change of a schedule SHALL apply to the periods that did not come yet. Confirmed records and waiting periods SHALL keep their amount, wallet and date.

#### Scenario: A higher salary
- **GIVEN** 25 October is confirmed, and 25 November waits with Rp 5.000.000
- **WHEN** the user changes "Gaji" to Rp 5.500.000 on 21 December 2026
- **THEN** 25 October and 25 November stay Rp 5.000.000, and 25 December waits with Rp 5.500.000 when it comes
