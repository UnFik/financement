# Spec Delta

## Purpose

Prepares a salary or a regular transfer on its day, and changes a balance only after the user confirms it.

## ADDED Requirements

### Requirement: A user can make a schedule for a regular record
"Transaksi rutin" SHALL let the user save a schedule with "Nominal", "Jenis", "Nama", "Jadwal" and "Dompet" for an income or a transfer (R-1). An income SHALL also have a category, and a transfer SHALL have two different wallets, as in stage 1. The labels SHALL be "Kategori", "Dari dompet" and "Ke dompet". A schedule SHALL be monthly.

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

### Requirement: A user can change the amount at the confirmation
The confirmation SHALL show the amount of the period, and the user SHALL be able to change it before the record is made (decision 151). The page SHALL tell "Perubahan nominal hanya untuk periode ini." The new amount SHALL apply only to this record. The schedule and the other periods SHALL keep their amount. The amount SHALL be more than Rp 0 and SHALL follow the limits of an amount in stage 1.

#### Scenario: A lower salary
- **GIVEN** "Gaji" Rp 5.000.000 waits for 25 October and 25 November 2026, and "Rekening Utama" has Rp 1.000.000
- **WHEN** the user changes the amount of 25 October to Rp 4.750.000 and confirms
- **THEN** one income of Rp 4.750.000 has the date 25 October, and "Rekening Utama" has Rp 5.750.000
- **AND** 25 November still waits with Rp 5.000.000, and the schedule stays Rp 5.000.000

#### Scenario: Close without a confirmation
- **WHEN** the user changes the amount and closes the panel
- **THEN** the period waits with Rp 5.000.000, and no balance changes

#### Scenario: An amount of zero
- **WHEN** the user types Rp 0
- **THEN** the app makes no record and shows what is wrong next to the amount

### Requirement: A user can skip one period
"Lewati periode ini" SHALL close only the selected period without a record (decision 151). One tap SHALL be sufficient, and the app SHALL show the result: "Gaji 25 Okt dilewati" and "Tidak ada catatan. Saldo tetap." No balance, total or budget SHALL change. The period SHALL NOT wait again. The other periods and the schedule SHALL NOT change.

#### Scenario: The salary did not come
- **GIVEN** "Gaji" Rp 5.000.000 waits for 25 October and 25 November 2026
- **WHEN** the user skips 25 October
- **THEN** only 25 November waits, "Belum masuk saldo" is Rp 5.000.000, and "Transaksi" has no new record

#### Scenario: The next period comes
- **GIVEN** the user skipped 25 November
- **WHEN** 25 December 2026 comes
- **THEN** 25 December waits with Rp 5.000.000, and 25 November does not wait

### Requirement: A user can take the skip of a period back
The page of a schedule SHALL show its skipped periods, and each one SHALL have the button "Batal lewati" (decision 157). After one tap, the period SHALL wait for a confirmation again with the amount of the schedule for this period, with a notice such as "Gaji 25 Okt batal dilewati" and "Menunggu lagi. Saldo tetap." No balance, total, budget or record SHALL change before the confirmation. A stop of the schedule SHALL NOT remove this button from a period before the stop.

#### Scenario: The salary came late
- **GIVEN** the user skipped "Gaji" Rp 5.000.000 of 25 October 2026, and 25 November waits
- **WHEN** the user takes the skip of 25 October back
- **THEN** 25 October and 25 November wait, "Belum masuk saldo" is Rp 10.000.000, and no balance changes

#### Scenario: Confirm after the skip was taken back
- **GIVEN** 25 October waits again
- **WHEN** the user confirms it with Rp 5.000.000
- **THEN** there is one income of Rp 5.000.000 for 25 October, and only 25 November waits

#### Scenario: Restore the record of a skipped period
- **GIVEN** the user confirmed "Gaji" of 25 October, deleted its record and then skipped 25 October
- **WHEN** the user restores the record from the trash
- **THEN** the record counts, 25 October is not skipped and does not wait, and the app does not ask

### Requirement: A user can stop a schedule
"Hentikan jadwal" SHALL ask for a confirmation (decision 151), and the confirmation SHALL name the periods that still wait: "Tidak ada periode baru. 25 Nov tetap menunggu, dan catatan lama tetap ada." After the confirmation, no new period SHALL come. A period that already waits SHALL stay until the user confirms or skips it. The confirmed records SHALL stay.

#### Scenario: Stop "Gaji"
- **GIVEN** today is 21 December 2026, 25 October is confirmed, and 25 November waits
- **WHEN** the user stops "Gaji" and confirms
- **THEN** 25 November still waits, 25 October stays in "Transaksi", and no "Berikutnya" is on the page for "Gaji"
- **AND** no period waits on 25 December

#### Scenario: Keep the schedule
- **WHEN** the user taps "Kembali" in the panel
- **THEN** the schedule does not change

### Requirement: A stopped schedule stays on the page
"Transaksi rutin" SHALL show each stopped schedule in the group "Dihentikan", after all other groups. A tap SHALL open its page, with its skipped periods. This group SHALL NOT change "Belum masuk saldo" or the number of waiting periods. Without a stopped schedule, the page SHALL NOT show this group.

#### Scenario: Open a stopped schedule
- **GIVEN** the user skipped "Gaji" of 25 October 2026, and then stopped the schedule
- **WHEN** the user opens "Transaksi rutin" and taps "Gaji" in "Dihentikan"
- **THEN** the page shows 25 October with "Batal lewati"

#### Scenario: Nothing is stopped
- **GIVEN** no schedule is stopped
- **WHEN** the user opens "Transaksi rutin"
- **THEN** the page has no group "Dihentikan"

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
