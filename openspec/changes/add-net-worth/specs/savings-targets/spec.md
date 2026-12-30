# Spec Delta

## Purpose

Lets a user mark a part of the money in a wallet for a target. The money does not move.

## ADDED Requirements

### Requirement: A user can make a target
A user SHALL be able to make a target with an amount above Rp 0 and a name of at most 50 characters (PRD 2.4, decision 71). The app SHALL show "Uang tidak pindah. Kamu hanya menandai bagian saldo untuk tujuan ini." The app SHALL NOT ask for a target date. The user SHALL be able to change the name and the amount later.

#### Scenario: Make "Laptop"
- **WHEN** the user enters Rp 5.000.000 and "Laptop" and taps "Simpan"
- **THEN** "Target tabungan" shows "Laptop" with 0%, "Terkumpul" Rp 0 and "Kurang" Rp 5.000.000, and no balance changes

#### Scenario: No amount or no name
- **WHEN** the user taps "Simpan" with Rp 0 or without a name
- **THEN** the app saves nothing, keeps the input and shows an error next to the field

### Requirement: Money that is set aside stays in the wallet
"Sisihkan uang" SHALL mark an amount of one wallet for the target (KAY-2). It SHALL NOT change the balance, "Saldo pribadi", "Keluar", a budget or "Transaksi". A credit card SHALL NOT be a source. The page SHALL show the money of the wallet as "Untuk target" and "Bebas dipakai".

#### Scenario: Set money aside
- **GIVEN** "Rekening Utama" has Rp 5.000.000, and "Laptop" has Rp 0 of Rp 5.000.000
- **WHEN** the user sets Rp 1.000.000 aside
- **THEN** "Laptop" shows 20%, "Terkumpul" Rp 1.000.000 and "Kurang" Rp 4.000.000
- **AND** "Rekening Utama" and "Saldo pribadi" have Rp 5.000.000, with "Untuk target" Rp 1.000.000 and "Bebas dipakai" Rp 4.000.000

#### Scenario: Select the wallet
- **GIVEN** the user has "Rekening Utama", "Tunai" and the card "Kartu pribadi"
- **WHEN** the user opens "Dari"
- **THEN** the list has "Rekening Utama" and "Tunai", and not the card

### Requirement: The app refuses more than the free money of the wallet
The amount SHALL NOT be more than the balance of the wallet minus the money that is already set aside for all targets (KAY-3, T-4). The app SHALL then save nothing, SHALL keep the input and SHALL show a clear warning with the balance of the wallet and "Ubah jumlah".

#### Scenario: More than the balance
- **GIVEN** "Tunai" has Rp 1.450.000, and nothing is set aside
- **WHEN** the user enters Rp 1.500.000
- **THEN** the page shows "! Melebihi saldo Tunai Rp 50.000", "Akan disisihkan" Rp 1.500.000, "Saldo Tunai" Rp 1.450.000 and "Ubah jumlah", and nothing is saved

#### Scenario: Two targets in one wallet
- **GIVEN** "Rekening Utama" has Rp 5.000.000, and Rp 4.500.000 is set aside for "Laptop"
- **WHEN** the user sets Rp 600.000 aside for "Liburan"
- **THEN** the app refuses it, because only Rp 500.000 is free

#### Scenario: All the free money
- **GIVEN** the same data
- **WHEN** the user sets Rp 500.000 aside for "Liburan"
- **THEN** the app saves it, and "Bebas dipakai" is Rp 0

### Requirement: A balance below the money that is set aside gives a warning
When a record makes the balance lower than the money that is set aside, the app SHALL save the record and SHALL NOT change the target. "Target tabungan" and the page of the target SHALL then show a clear warning with the missing amount (KAY-3).

#### Scenario: Spend the money of a target
- **GIVEN** "Rekening Utama" has Rp 5.000.000, and Rp 1.000.000 is set aside for "Laptop"
- **WHEN** the user saves an expense of Rp 4.200.000
- **THEN** the balance is Rp 800.000, "Laptop" still shows Rp 1.000.000, and the page tells that Rp 200.000 is missing in "Rekening Utama"

#### Scenario: The balance is sufficient again
- **WHEN** an income of Rp 200.000 comes to "Rekening Utama"
- **THEN** the warning goes away

### Requirement: The target shows its history
The page of a target SHALL show "Riwayat disisihkan" with the wallet, the date and the amount of each entry, from the newest to the oldest. The user SHALL be able to change or delete an entry (CAT-5). At or above the target amount, the page SHALL show that the target is reached, and the missing amount SHALL be Rp 0.

#### Scenario: Two entries
- **GIVEN** the user set Rp 600.000 aside on 25 November and Rp 400.000 on 15 December 2026
- **WHEN** the user opens "Laptop"
- **THEN** the history shows Rp 400.000 with "15 Des" and Rp 600.000 with "25 Nov", and "Terkumpul" is Rp 1.000.000

#### Scenario: A wrong entry
- **WHEN** the user deletes the entry of Rp 400.000
- **THEN** "Terkumpul" is Rp 600.000, and the balance does not change

#### Scenario: The target is reached
- **GIVEN** "Laptop" has Rp 4.000.000 of Rp 5.000.000
- **WHEN** the user sets Rp 1.000.000 aside
- **THEN** the page shows 100% and that the target is reached, and "Kurang" is Rp 0

### Requirement: A wallet with money for a target cannot go to the archive
The app SHALL refuse the archive of a wallet while money of it is set aside. It SHALL tell the user to change or delete the entries first.

#### Scenario: Archive "Tunai"
- **GIVEN** "Tunai" has Rp 0, and an entry of Rp 100.000 for "Laptop" is from "Tunai"
- **WHEN** the user taps "Arsipkan dompet"
- **THEN** the wallet stays active, and the app names "Laptop" and Rp 100.000 (text in work)
