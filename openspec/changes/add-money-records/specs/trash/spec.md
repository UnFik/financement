# Spec Delta

## Purpose

Lets a user delete a record safely. A deleted record stays in the trash for 30 days, and a restore gives the same numbers as before the deletion.

## ADDED Requirements

### Requirement: The app asks before it deletes a record
Before a deletion, the app SHALL show the name of the record, the effect on the balance and the time to restore it (AKSES-6). For an adjustment, the app SHALL show "penyesuaian saldo" in place of a name. The text SHALL tell the effect in the correct direction.

#### Scenario: Question for an expense
- **GIVEN** the detail shows "Kopi" of Rp 18.000 from "Tunai"
- **WHEN** the user taps the delete button
- **THEN** the app shows "Hapus Kopi?" and "Rp 18.000 kembali ke saldo Tunai. Bisa dipulihkan selama 30 hari."
- **AND** the buttons are "Hapus" and "Batal"

#### Scenario: Question for an income
- **GIVEN** the detail shows "Gaji" of Rp 5.000.000 to "Rekening Utama"
- **WHEN** the user taps the delete button
- **THEN** the app shows "Hapus Gaji?" and "Rp 5.000.000 dikurangi dari saldo Rekening Utama. Bisa dipulihkan selama 30 hari."

#### Scenario: Question for a transfer with a fee
- **GIVEN** the detail shows the transfer "Tarik tunai" of Rp 50.000 from "Rekening Utama" to "Tunai" with a fee of Rp 2.500
- **WHEN** the user taps the delete button
- **THEN** the app shows "Hapus transfer Tarik tunai?" and "Rp 50.000 kembali dari Tunai ke Rekening Utama, dan biaya Rp 2.500 ikut kembali. Bisa dipulihkan selama 30 hari."

#### Scenario: Question for a split expense
- **GIVEN** the detail shows "Belanja" of Rp 100.000 from "Tunai" with two categories
- **WHEN** the user taps the delete button
- **THEN** the app shows "Hapus Belanja?" and "Rp 100.000 kembali ke saldo Tunai. Bisa dipulihkan selama 30 hari."

#### Scenario: Question for an adjustment
- **GIVEN** the detail shows an adjustment of −Rp 10.000 of "Tunai"
- **WHEN** the user taps the delete button
- **THEN** the app shows "Hapus penyesuaian saldo?" and "Rp 10.000 kembali ke saldo Tunai. Bisa dipulihkan selama 30 hari."

#### Scenario: Cancel
- **GIVEN** the app shows "Hapus Kopi?"
- **WHEN** the user taps "Batal"
- **THEN** the detail shows "Kopi", and all balances stay the same

### Requirement: A deleted record goes to the trash
The app SHALL move a deleted record to the trash and SHALL remove its effect from all balances and totals (CAT-6, PRD 4.4). The record SHALL NOT be on "Transaksi", on Beranda or on the page of the wallet. After the deletion, the page "Tempat sampah" SHALL open.

#### Scenario: Delete an expense
- **GIVEN** "Tunai" has Rp 82.000 after "Kopi" of Rp 18.000, and "Keluar" of December is Rp 50.000
- **WHEN** the user taps "Hapus" for "Kopi" on 21 December 2026
- **THEN** "Tempat sampah" shows "Kopi", "−Rp 18.000 · 21 Des", "Sisa 30 hari" and "Pulihkan"
- **AND** "Tunai" has Rp 100.000, "Keluar" is Rp 32.000, and "Transaksi" does not have "Kopi"

### Requirement: The trash shows the days that are left
Each row of the trash SHALL show the name, the amount, the day of the deletion and the days that are left (CAT-6). The number SHALL be 30 minus the local days since the deletion. The newest deletion SHALL come first. An income SHALL have a plus sign. A transfer SHALL be one row with its fee, and a split expense SHALL be one row with the number of its categories.

#### Scenario: Rows of the other types
- **GIVEN** the user deleted, on 21 December 2026, the income "Gaji" of Rp 5.000.000, a transfer of Rp 50.000 with a fee of Rp 2.500 and a split expense of Rp 100.000 with two categories
- **WHEN** the user opens "Tempat sampah"
- **THEN** the rows show "+Rp 5.000.000 · 21 Des", "Rp 50.000 · biaya Rp 2.500" and "−Rp 100.000 · 2 kategori", each with "Sisa 30 hari"

#### Scenario: Three records in the trash
- **GIVEN** the current day is 21 December 2026
- **AND** the user deleted "Bensin" on 14 December, "Parkir" on 18 December and "Kopi" on 21 December
- **WHEN** the user opens "Tempat sampah"
- **THEN** the rows are "Kopi" with "Sisa 30 hari", "Parkir" with "Sisa 27 hari" and "Bensin" with "Sisa 23 hari"

#### Scenario: The last day
- **GIVEN** the user deleted "Kopi" 29 days ago
- **WHEN** the user opens "Tempat sampah"
- **THEN** "Kopi" shows "Sisa 1 hari" and "Pulihkan"

### Requirement: A restore gives the same numbers as before
The button "Pulihkan" SHALL put the record back with the same data. All balances and totals SHALL be the same as before the deletion (CAT-6). After the restore, the page "Transaksi" SHALL open. The spec `wallets` gives the rule for a deletion or a restore that gives an archived wallet a balance other than Rp 0.

#### Scenario: Restore an expense
- **GIVEN** "Tunai" had Rp 82.000 and "Keluar" of December was Rp 50.000 before the user deleted "Kopi" of Rp 18.000
- **WHEN** the user taps "Pulihkan" for "Kopi"
- **THEN** "Tunai" has Rp 82.000 and "Keluar" is Rp 50.000
- **AND** "Transaksi" has "Kopi" with the same amount, date, wallet and category, and the trash does not have it

#### Scenario: The category went to the archive
- **GIVEN** the user deleted a record with the category "Hiburan", and then archived "Hiburan"
- **WHEN** the user restores the record
- **THEN** the detail of the record still shows "Hiburan"

#### Scenario: Restore a transfer with its fee
- **GIVEN** the user deleted a transfer of Rp 50.000 with a fee of Rp 2.500 from "Rekening Utama" to "Tunai", and now "Rekening Utama" has Rp 1.000.000 and "Tunai" has Rp 200.000
- **WHEN** the user taps "Pulihkan"
- **THEN** "Rekening Utama" has Rp 947.500 and "Tunai" has Rp 250.000
- **AND** "Transaksi" has the transfer and the row "Biaya transfer" with −Rp 2.500

### Requirement: A restore can move the balance date back
When the balance date of a wallet is after the date of the record, the restore SHALL move the balance date back to the date of the record. The amount of the opening balance SHALL stay the same.

#### Scenario: The balance date moved after the deletion
- **GIVEN** a wallet with an opening balance of Rp 100.000 on 1 December 2026 and one expense of Rp 25.500 on 19 December 2026
- **AND** the user deleted the expense and changed the balance date to 21 December 2026
- **WHEN** the user restores the expense
- **THEN** the opening balance is Rp 100.000 on 19 December 2026, and the balance is Rp 74.500

### Requirement: A restore can activate an archived wallet
A restore that gives an archived wallet a balance other than Rp 0 SHALL activate the wallet, as the spec `wallets` tells.

#### Scenario: Restore a record of an archived wallet
- **GIVEN** the user deleted the income "Uang saku" of Rp 50.000 of "Uang harian", made its balance Rp 0 and archived it
- **WHEN** the user restores "Uang saku"
- **THEN** "Uang harian" is active again with Rp 50.000, and the app tells the user about the wallet

### Requirement: The app removes a record after 30 days
Thirty local days after the deletion, the app SHALL remove the record and its history permanently (CAT-6, PRD 4.4). The app SHALL do this at the start of the app and at the start of a new day. The balances SHALL stay the same.

#### Scenario: Day 30
- **GIVEN** the user deleted "Kopi" 30 days ago
- **WHEN** the user opens the app
- **THEN** the trash does not have "Kopi", nobody can restore it, and all balances stay the same

#### Scenario: The app was closed for a long time
- **GIVEN** the user deleted "Kopi" and did not open the app for 40 days
- **WHEN** the user opens the app
- **THEN** the trash does not have "Kopi", and all balances stay the same

### Requirement: The page explains the trash
The page "Tempat sampah" SHALL explain that the app deletes records permanently after 30 days, and that a restore changes the balance and the budget (CAT-6, decision 156). An empty trash SHALL explain itself and give one next step (UMUM-3).

#### Scenario: The trash has a record
- **GIVEN** the trash has "Kopi"
- **WHEN** the user opens "Tempat sampah"
- **THEN** the page shows "Terhapus permanen setelah 30 hari. Memulihkan mengembalikan saldo dan anggaran."

#### Scenario: The trash is empty
- **GIVEN** the trash has no record
- **WHEN** the user opens "Tempat sampah"
- **THEN** the page shows "Tidak ada yang dihapus", "Transaksi yang dihapus akan muncul di sini." and the button "Lihat transaksi"
- **AND** the button opens "Transaksi"
