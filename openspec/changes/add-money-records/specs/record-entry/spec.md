# Spec Delta

## Purpose

Lets a user save an expense or an income in a few taps. The form keeps all input until it is correct, and one save makes one record. A record is an expense, an income, a transfer or an adjustment.

## ADDED Requirements

### Requirement: The add button opens a form that is almost ready
The app SHALL open the entry form from the add button of the bottom menu. The form SHALL start with the type "Pengeluaran", the current day and a selected wallet (PRD 2.1). For each record type, this wallet SHALL be the wallet of the last record that the user saved with that type. When there is no such record, or when that wallet is archived, the app SHALL select the first wallet of the list.

#### Scenario: Open the form
- **GIVEN** the user saved the last expense from "Tunai"
- **WHEN** the user taps the add button on Beranda
- **THEN** the form shows "Pengeluaran", "Pribadi · Hari ini", "Rp 0", "Tulis nama", "Pilih kategori" and the wallet "Tunai"

#### Scenario: Each type has its own last wallet
- **GIVEN** the user saved the last expense from "Tunai" and the last income to "Rekening Utama"
- **WHEN** the user opens the form and then selects "Pemasukan"
- **THEN** the wallet is "Tunai" for "Pengeluaran" and "Rekening Utama" for "Pemasukan"

#### Scenario: The type has no record yet
- **GIVEN** the first wallet of the list is "Rekening Utama", and the user has no income
- **WHEN** the user opens the form "Pemasukan"
- **THEN** the wallet is "Rekening Utama"

#### Scenario: The last wallet is archived
- **GIVEN** the last expense is from "Uang harian", this wallet is archived, and the first wallet of the list is "Rekening Utama"
- **WHEN** the user opens the form
- **THEN** the wallet is "Rekening Utama"

### Requirement: The page of a wallet gives its wallet to the form
When the user opens the form from the page of a wallet, the app SHALL select that wallet for each record type (owner decision 96).

#### Scenario: Open the form from a wallet
- **GIVEN** the last expense is from "Rekening Utama", and "Dompet digital" has no records
- **WHEN** the user opens "Dompet digital" and taps "Catat transaksi"
- **THEN** the wallet is "Dompet digital" for "Pengeluaran", for "Pemasukan" and for "Dari" of "Transfer"
- **AND** "Ke" of "Transfer" is a different wallet

### Requirement: The app asks before it loses an input
The app SHALL ask "Buang isian ini?" before it closes an entry form that has an input, or "Ubah transaksi" with a change (owner decision 94, AKSES-6). The question SHALL come for the close button, the back button of the page and the back button of the phone. A form without an input or a change SHALL close immediately. A different record type alone is not an input. The question SHALL NOT come when the user opens a different page from the form or saves the record.

#### Scenario: Close a form with an input
- **GIVEN** the form has the amount Rp 18.000 and the name "Kopi"
- **WHEN** the user taps the close button or the back button of the phone
- **THEN** the app asks "Buang isian ini?" with "Catatan ini belum disimpan.", "Buang" and "Lanjut mengisi"
- **AND** after a tap on "Lanjut mengisi" the form still has Rp 18.000 and "Kopi"

#### Scenario: Discard the input
- **GIVEN** the app asks "Buang isian ini?"
- **WHEN** the user taps "Buang"
- **THEN** the form closes, the app makes no record, and all balances stay the same

#### Scenario: Close an empty form
- **GIVEN** the user opened the form and only looked at "Pemasukan"
- **WHEN** the user taps the close button
- **THEN** the form closes without a question

### Requirement: Recording needs no other part of the app
The app SHALL let a user save a record without a budget, a bill, an investment or an account (UMUM-2).

#### Scenario: First expense after the first start
- **GIVEN** the user made the first wallet with Rp 100.000
- **WHEN** the user saves the expense "Makan" of Rp 25.500 in the category "Makan & Minum"
- **THEN** the balance is Rp 74.500, and the app asked for nothing else

### Requirement: The keypad enters the amount
The keypad SHALL have the digits 0 to 9, "000" and a delete key. The user SHALL enter only whole rupiah, and the keypad SHALL NOT have a comma. The app SHALL show the amount with a period for each thousand (CAT-2, UANG-4). The largest amount SHALL be Rp 999.999.999.999.

#### Scenario: Enter an amount
- **GIVEN** the amount is "Rp 0"
- **WHEN** the user taps "1", "8" and "000"
- **THEN** the amount is "Rp 18.000"

#### Scenario: Delete a digit
- **GIVEN** the amount is "Rp 18.000"
- **WHEN** the user taps the delete key
- **THEN** the amount is "Rp 1.800"

#### Scenario: A zero before the first digit
- **GIVEN** the amount is "Rp 0"
- **WHEN** the user taps "0" and "000"
- **THEN** the amount stays "Rp 0"

#### Scenario: A digit above the limit
- **GIVEN** the amount is "Rp 999.999.999.999"
- **WHEN** the user taps "9"
- **THEN** the amount stays "Rp 999.999.999.999" and stays on one line

### Requirement: Each record has a name
The app SHALL require a name for an expense, an income and a transfer. The user SHALL type free text or select a favorite (CAT-11). The app SHALL refuse an empty name, a name with only spaces and a name of more than 50 characters. The app SHALL NOT count or save spaces at the edges of the name. Two records can have the same name.

#### Scenario: Type a free name
- **GIVEN** the form has the amount Rp 18.000
- **WHEN** the user types the name "Kopi susu"
- **THEN** the form shows "Kopi susu", and the amount, the category, the wallet and the date stay the same

#### Scenario: A name with only spaces
- **GIVEN** the form has the amount Rp 18.000 and the category "Makan & Minum"
- **WHEN** the user types three spaces as the name and taps "Simpan"
- **THEN** the app shows "Isi nama dulu, misalnya Kopi" and makes no record

#### Scenario: A name of 50 characters
- **GIVEN** the rest of the form is complete
- **WHEN** the user enters "Belanja bulanan keluarga di Pasar Minggu dan Depok" (50 characters) and taps "Simpan"
- **THEN** the app saves the record with the full name

#### Scenario: A name of 51 characters
- **GIVEN** the rest of the form is complete
- **WHEN** the user enters "Belanja bulanan keluarga di Pasar Minggu dan Blok M" (51 characters) and taps "Simpan"
- **THEN** the app shows a message next to the name (text in work) and makes no record
- **AND** the full name stays in the field, and the app does not cut it

### Requirement: An expense and an income have a category
The app SHALL refuse an expense and an income without a category (CAT-13). The message SHALL be next to the category.

#### Scenario: The category is missing
- **GIVEN** the form "Pemasukan" has the amount Rp 5.000.000 and the name "Gaji"
- **WHEN** the user taps "Simpan" without a category
- **THEN** the app shows "Kategori" with "Wajib dipilih" and makes no record
- **AND** the amount and the name stay in the form

### Requirement: The title changes the record type
A tap on the title of the form SHALL open the choices "Pengeluaran", "Pemasukan" and "Transfer", each with an icon. The switch icon SHALL be on the right of the title. The current type SHALL have a mark (CAT-12).

#### Scenario: Open the choices
- **GIVEN** the form shows "Pengeluaran"
- **WHEN** the user taps the title
- **THEN** the app shows "Pengeluaran", "Pemasukan" and "Transfer", and "Pengeluaran" has the mark

#### Scenario: Close the choices
- **WHEN** the user closes the choices without a selection
- **THEN** the type and all input stay the same

### Requirement: A change of the type keeps the input
The app SHALL keep the amount, the name and the date when the user changes the record type (CAT-12). The app SHALL clear the category, because an expense and an income have different lists.

#### Scenario: From an expense to an income
- **GIVEN** the form "Pengeluaran" has Rp 18.000, "Kopi", 19 December 2026 and the category "Makan & Minum"
- **WHEN** the user selects "Pemasukan"
- **THEN** the form has Rp 18.000, "Kopi" and 19 December 2026, and the category shows "Pilih kategori"

#### Scenario: From an expense to a transfer
- **GIVEN** the form "Pengeluaran" has Rp 50.000 and "Tarik tunai"
- **WHEN** the user selects "Transfer"
- **THEN** the form has Rp 50.000 and "Tarik tunai", and it shows "Biaya transfer", "Dari" and "Ke" in place of the category

### Requirement: The app refuses incomplete input and keeps the rest
The app SHALL keep "Simpan" active. When the input is incomplete, the app SHALL make no record and SHALL show all messages at the same time, each next to its field (CAT-2). All other input SHALL stay in the form.

#### Scenario: Nothing is filled in
- **GIVEN** the form "Pengeluaran" is new
- **WHEN** the user taps "Simpan"
- **THEN** the form shows "Isi nominal di atas nol", "Isi nama dulu, misalnya Kopi" and "Kategori" with "Wajib dipilih"

#### Scenario: Only the amount is missing
- **GIVEN** the form has the name "Kopi", the category "Makan & Minum" and the amount Rp 0
- **WHEN** the user taps "Simpan"
- **THEN** the form shows only "Isi nominal di atas nol", and the name, the category, the wallet and the date stay the same

#### Scenario: The user corrects a field
- **GIVEN** the form shows "Isi nominal di atas nol"
- **WHEN** the user enters Rp 18.000
- **THEN** the message goes away, and "Simpan" saves the record

### Requirement: Two fast taps make one record
The app SHALL make only one record when a user taps "Simpan" two times quickly (CAT-8).

#### Scenario: Two fast taps
- **GIVEN** "Tunai" has Rp 100.000 and the form has a complete expense of Rp 18.000
- **WHEN** the user taps "Simpan" two times quickly
- **THEN** "Transaksi" has one new record, and the balance is Rp 82.000

### Requirement: A saved record shows its result
After the app saves an expense, an income or a transfer, it SHALL show the same page "Catatan tersimpan", so that the user can check the record (PRD 2.1, AKSES-6). The page SHALL show the amount, the name, the type and the date. For an expense and an income it SHALL also show the wallet and the category. For a transfer it SHALL show "Dari", "Ke" and the fee. The design has this page only for an expense, so the page for an income and for a transfer is not drawn (screen in work).

#### Scenario: Save an expense
- **GIVEN** the form has Rp 18.000, "Kopi", "Makan & Minum", "Tunai" and 21 December 2026
- **WHEN** the user taps "Simpan"
- **THEN** the page shows "Catatan tersimpan", "Tersimpan satu kali", "Kopi · Rp 18.000", "Senin, 21 Des 2026", "Tunai" and "Makan & Minum"

#### Scenario: Save an income and see the result
- **GIVEN** the form "Pemasukan" has Rp 5.000.000, "Gaji", the category "Gaji", "Rekening Utama" and 21 December 2026
- **WHEN** the user taps "Simpan"
- **THEN** the page shows "Catatan tersimpan", "Pemasukan", "Gaji", Rp 5.000.000, "Senin, 21 Des 2026", "Rekening Utama" and the category "Gaji"

#### Scenario: Save a transfer and see the result
- **GIVEN** the form "Transfer" has Rp 50.000, "Tarik tunai", a fee of Rp 2.500, "Dari" "Rekening Utama" and "Ke" "Tunai"
- **WHEN** the user taps "Simpan"
- **THEN** the page shows "Catatan tersimpan", "Transfer", "Tarik tunai", Rp 50.000, "Biaya transfer" Rp 2.500, "Dari" "Rekening Utama" and "Ke" "Tunai", and no category

#### Scenario: Save a split expense and see the result
- **GIVEN** the user split an expense of Rp 100.000 over "Makan & Minum" and "Rumah"
- **WHEN** the user taps "Simpan" on the form
- **THEN** the page shows "Catatan tersimpan", Rp 100.000 and "Dibagi 2 kategori"

#### Scenario: Leave the result
- **WHEN** the user taps "Selesai" or the back button of the phone
- **THEN** Beranda opens with the new balance and the new "Keluar", and the saved form does not come back (CAT-8)

#### Scenario: Open the record from the result
- **WHEN** the user taps the record on the result page
- **THEN** "Detail transaksi" opens with this record

### Requirement: An income increases the balance and the month total
The app SHALL add a saved income to its wallet and to "Masuk" of its month (PRD 2.1).

#### Scenario: Save an income
- **GIVEN** "Rekening Utama" has Rp 1.000.000 and "Masuk" of December is Rp 0
- **WHEN** the user saves the income "Gaji" of Rp 5.000.000 with the category "Gaji" to "Rekening Utama"
- **THEN** the balance is Rp 6.000.000, "Masuk" is Rp 5.000.000 and "Keluar" stays the same

### Requirement: A user can select a different date
The form SHALL let a user select the date of a record (TGL-1). The user SHALL NOT be able to select a day after the current day. The other input SHALL stay the same.

#### Scenario: Select an earlier day
- **GIVEN** the current day is 21 December 2026 and the form has Rp 22.000 and "Kopi"
- **WHEN** the user selects 19 December 2026 and saves the complete record
- **THEN** "Transaksi" shows the record below "Sab, 19 Des"

#### Scenario: The calendar shows which days are possible
- **GIVEN** the current day is 21 December 2026
- **WHEN** the user opens "Tanggal"
- **THEN** the app shows "Pilih hari ini atau hari sebelumnya."
- **AND** the user can select 21 December 2026, and cannot select 22 December 2026

#### Scenario: Confirm the day
- **GIVEN** the calendar is open
- **WHEN** the user selects 19 December and taps "Pakai 19 Desember"
- **THEN** the form shows 19 December, and the amount and the name stay the same

### Requirement: The app asks before it saves a record from before the opening balance
When the date of a record is before the balance date of its wallet, the app SHALL ask what to do and SHALL save nothing before the answer. The choices SHALL be a move of the opening balance and a different date (PRD 4.4). The app SHALL NOT ask when the two dates are equal.

#### Scenario: The app asks
- **GIVEN** "Uang harian" has an opening balance of Rp 100.000 on 21 December 2026
- **WHEN** the user saves an expense of Rp 25.500 on 19 December 2026 from "Uang harian"
- **THEN** the app shows "Sebelum saldo awal", "Saldo awal Uang harian dicatat 21 Des. Kalau dimajukan ke 19 Des, saldo sekarang tetap sama.", "Majukan saldo awal ke 19 Des" and "Ganti tanggal catatan"
- **AND** the app made no record

#### Scenario: Move the opening balance
- **GIVEN** the app asks about the expense of Rp 25.500
- **WHEN** the user taps "Majukan saldo awal ke 19 Des"
- **THEN** the app saves the expense, and the opening balance is Rp 125.500 on 19 December 2026
- **AND** the balance of "Uang harian" stays Rp 100.000, and "Keluar" of December is Rp 25.500 more

#### Scenario: Select a different date
- **GIVEN** the app asks about the expense of Rp 25.500
- **WHEN** the user taps "Ganti tanggal catatan"
- **THEN** the calendar opens, the app made no record, and all other input stays the same
- **AND** the opening balance stays Rp 100.000 on 21 December 2026

#### Scenario: The date is the balance date
- **GIVEN** "Uang harian" has an opening balance of Rp 100.000 on 21 December 2026
- **WHEN** the user saves an expense of Rp 25.500 on 21 December 2026
- **THEN** the app does not ask, and the balance is Rp 74.500

#### Scenario: The save of the two changes fails
- **GIVEN** the user tapped "Majukan saldo awal ke 19 Des"
- **WHEN** the save fails
- **THEN** the app makes no record, and the opening balance stays Rp 100.000 on 21 December 2026

### Requirement: A user can select a different wallet
The form SHALL let a user select one of the active wallets on "Pilih dompet" (PRD 2.1). Each choice SHALL show the balance of the wallet. "Tambah dompet" SHALL make a new wallet and select it. The other input SHALL stay the same.

#### Scenario: Select a wallet
- **GIVEN** the form has Rp 32.000, "Makan siang", "Makan & Minum" and the wallet "Tunai"
- **WHEN** the user selects "Dompet digital"
- **THEN** the form shows "Dompet digital", and the amount, the name, the category and the date stay the same
- **AND** after "Simpan" only the balance of "Dompet digital" is Rp 32.000 less

#### Scenario: Make a wallet from the choices
- **GIVEN** the form has Rp 32.000 and "Makan siang"
- **WHEN** the user taps "Tambah dompet" on "Pilih dompet" and saves the wallet "Uang harian"
- **THEN** the form opens again with "Uang harian", Rp 32.000 and "Makan siang"

#### Scenario: An archived wallet
- **GIVEN** the wallet "Uang harian" is archived
- **WHEN** the user opens "Pilih dompet"
- **THEN** "Uang harian" is not in the choices
