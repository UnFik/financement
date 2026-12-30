# Spec Delta

## Purpose

Records the payment of one due date one time, and takes the payment back without a wrong balance.

## ADDED Requirements

### Requirement: A payment makes one record for one due date
"Sudah dibayar" SHALL ask "Catat pembayaran Listrik?" with the name of the bill, the amount and "Dari dompet". "Catat pembayaran" SHALL make one expense with the date of today and close only this due date (TAG-2). "Batal" SHALL change nothing. The app SHALL NOT send money.

#### Scenario: Pay "Listrik"
- **GIVEN** today is 21 December 2026, "Rekening Utama" has Rp 5.000.000, and "Listrik" Rp 485.000 is due on 19 December
- **WHEN** the user taps "Sudah dibayar", keeps "Rekening Utama" and taps "Catat pembayaran"
- **THEN** "Rekening Utama" has Rp 4.515.000, and "Transaksi" has one expense of Rp 485.000 on 21 December in the category "Listrik"
- **AND** the bill shows "Lunas · dibayar 21 Des"

#### Scenario: Two fast taps
- **WHEN** the user taps "Catat pembayaran" two times quickly
- **THEN** there is one record of Rp 485.000, and 19 January 2027 is not paid

#### Scenario: Cancel
- **WHEN** the user taps "Batal"
- **THEN** there is no record, and "Listrik" is still late

#### Scenario: The app stops during the payment
- **GIVEN** a test stops the app at each step of the save
- **WHEN** the app opens again
- **THEN** the bill is paid and has its record, or it is not paid and has no record

### Requirement: A payment of a changing bill asks for the amount
For a bill with "Berubah", the app SHALL let the user type the amount of this due date before the record (TAG-18). It SHALL show the last amount or the estimate as a start value. The typed amount SHALL be the amount of this due date and the last amount for the next one.

#### Scenario: A higher amount
- **GIVEN** the last amount of "Listrik" is Rp 485.000
- **WHEN** the user pays 19 December with Rp 512.000
- **THEN** the record is Rp 512.000, the bill is paid in full, and 19 January 2027 shows an estimate of Rp 512.000

#### Scenario: The first amount
- **GIVEN** "Air" has "Berubah" and no estimate
- **WHEN** the user pays it with Rp 96.000
- **THEN** the record is Rp 96.000, and the next date shows an estimate of Rp 96.000

#### Scenario: No amount
- **WHEN** the user leaves Rp 0 and taps "Catat pembayaran"
- **THEN** the app saves nothing and shows "Isi nominal yang dibayar."

### Requirement: A partial payment shows the amount that is left
A user SHALL be able to pay a part of a due date with "Bayar sebagian" on the page of the bill. The app SHALL show the amount that is left, and the bill SHALL NOT be paid until the sum of its payments is equal to its amount (TAG-8). Each part SHALL be one record. A part SHALL NOT be more than the amount that is left.

#### Scenario: Pay Rp 300.000 of Rp 620.000
- **GIVEN** installment 4 of "Cicilan motor" is Rp 620.000
- **WHEN** the user types Rp 300.000 in "Bayar sebagian"
- **THEN** the page shows "Sisa, belum lunas" Rp 320.000, and after "Catat sebagian" the bill shows "Bayar sisa Rp 320.000" and "3 lunas, 1 sebagian, 8 belum"

#### Scenario: Pay the rest
- **GIVEN** Rp 300.000 of installment 4 is paid
- **WHEN** the user pays Rp 320.000 with "Lunasi cicilan ke-4"
- **THEN** installment 4 is "Lunas 21 Des", "Transaksi" has two records of Rp 300.000 and Rp 320.000, and the history shows "21 Des, dua kali bayar" with Rp 620.000

#### Scenario: A late bill with a part
- **GIVEN** Rp 300.000 of the bill of 31 December 2026 is paid
- **WHEN** the user opens the bill on 2 January 2027
- **THEN** it is late for 2 days with Rp 320.000 left

#### Scenario: More than the rest
- **GIVEN** Rp 320.000 is left
- **WHEN** the user types Rp 320.001
- **THEN** the app does not save the payment, keeps the input and shows "Isi paling banyak Rp 320.000."

### Requirement: A user can take a payment back
"Batalkan tanda bayar" SHALL ask for a confirmation. It SHALL give the bill its state from before the payment and SHALL move the record of the payment to the trash, so that the balance, the budget and the totals go back (TAG-3). When one due date has more than one payment, the app SHALL take back only the payment that the user selected.

#### Scenario: Take "Listrik" back
- **GIVEN** the user paid "Listrik" of 19 December from "Rekening Utama", which now has Rp 4.515.000
- **WHEN** the user taps "Batalkan tanda bayar" and confirms on 21 December 2026
- **THEN** the panel showed "Listrik kembali belum dibayar. Pengeluaran Rp 485.000 ikut dibatalkan."
- **AND** "Rekening Utama" has Rp 5.000.000, "Listrik" is late for 2 days, and its budget shows "Terpakai Rp 0"

#### Scenario: One of two parts
- **GIVEN** installment 4 has payments of Rp 300.000 and Rp 320.000
- **WHEN** the user takes back the payment of Rp 320.000
- **THEN** installment 4 has Rp 320.000 left, and the record of Rp 300.000 stays

#### Scenario: Keep the payment
- **WHEN** the user taps "Kembali"
- **THEN** the bill, the record and the balance do not change

### Requirement: A payment in "Transaksi" and the bill stay equal
A deletion of the record of a payment in "Transaksi" SHALL have the same result as "Batalkan tanda bayar" (TAG-3). A restore from the trash SHALL make the payment valid again. When the due date is already paid by a different record, the app SHALL refuse the restore and tell the reason. A changed amount or date SHALL update the bill.

#### Scenario: Delete and restore
- **GIVEN** "Listrik" of 19 December is paid with Rp 485.000
- **WHEN** the user deletes the record and then restores it
- **THEN** the bill is late, and then it shows "Lunas · dibayar 21 Des", and the balance is the same as before the deletion

#### Scenario: The due date is paid again
- **GIVEN** the user deleted the payment and paid "Listrik" of 19 December again
- **WHEN** the user restores the first record
- **THEN** the app refuses, "Listrik" has one payment, the record stays in the trash, and the app shows "Belum dipulihkan. Listrik 19 Des sudah dibayar dengan catatan lain."

#### Scenario: A lower amount
- **GIVEN** installment 4 is paid with Rp 620.000
- **WHEN** the user changes the record to Rp 600.000
- **THEN** installment 4 is not paid and has Rp 20.000 left

#### Scenario: The user paid one day before
- **GIVEN** the user recorded the payment of "Listrik" on 21 December 2026
- **WHEN** the user changes the date of the record to 20 December
- **THEN** the bill shows "Lunas · dibayar 20 Des"

### Requirement: The payment of a credit card bill is a transfer
A bill with "Kartu kredit, tanpa pos" SHALL have a schedule and a reminder but no budget (TAG-15). Its payment SHALL make one transfer from the selected wallet to a credit card wallet, and no expense (CAT-10). The user SHALL select the card with "Ke kartu kredit". Without a card wallet, the app SHALL show "Belum ada kartu" and the way to add one.

#### Scenario: Pay the card
- **GIVEN** "Rekening Utama" has Rp 5.000.000, "Kartu pribadi" has an owed amount of Rp 500.000, and "Keluar" is Rp 500.000
- **WHEN** the user pays the card bill with Rp 500.000
- **THEN** "Rekening Utama" has Rp 4.500.000, "Kartu pribadi" has an owed amount of Rp 0, and "Keluar" is still Rp 500.000

#### Scenario: No budget
- **WHEN** the user adds a card bill
- **THEN** "Anggaran" and "Kategori" do not change, and the form showed "Belanjanya sudah dihitung saat terjadi."

### Requirement: The history shows the payments of a bill
The page of a bill SHALL show "Riwayat pembayaran" from the newest to the oldest, with the date of the payment and the amount. Without a payment it SHALL show "Belum ada pembayaran", "Catat setelah kamu membayar." and "Catat pembayaran" (UMUM-3).

#### Scenario: Three payments
- **GIVEN** "Cicilan motor" has payments of Rp 620.000 on 30 September, 31 October and 30 November 2026
- **WHEN** the user opens the page
- **THEN** the history shows "Cicilan ke-3", "Cicilan ke-2" and "Cicilan ke-1" with "30 Nov", "31 Okt" and "30 Sep"

#### Scenario: No payment
- **GIVEN** a new bill
- **WHEN** the user opens its history
- **THEN** it shows "Belum ada pembayaran" and "Catat pembayaran"
