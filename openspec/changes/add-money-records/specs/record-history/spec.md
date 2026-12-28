# Spec Delta

## Purpose

Lets a user find, check and correct each record. All balances and totals follow a change immediately, and the app keeps the old values of each change.

## ADDED Requirements

### Requirement: A date of a different year shows its year
Each date of a record, of a deletion and of an opening balance SHALL show the year when it is not the current year (owner decision 97). A date of the current year SHALL NOT need the year.

#### Scenario: Records of two years
- **GIVEN** the current day is 2 January 2027, and the records are from 1 January 2027 and from 31 December 2026
- **WHEN** the user selects "Semua bulan" on "Transaksi"
- **THEN** the headings are "Jum, 1 Jan" and "Kam, 31 Des 2026"

### Requirement: "Transaksi" shows the records by day
The page "Transaksi" SHALL show the records in groups by day (PRD 2.1). The newest day SHALL come first, and the newest record of a day SHALL come first. Each row SHALL show the name, the wallet and the amount. An expense SHALL have a minus sign and an income a plus sign. A transfer SHALL have no sign and SHALL show its two wallets (CAT-3). A split expense SHALL show the number of its categories. An adjustment SHALL have the name "Penyesuaian saldo" and the sign of its effect on the balance.

#### Scenario: Records of two days
- **GIVEN** the current day is 21 December 2026
- **AND** 21 December has "Kopi" of Rp 18.000 and "Makan siang" of Rp 32.000
- **AND** 17 December has "Bensin" of Rp 50.000 and the transfer "Isi dompet digital" of Rp 500.000 from "Rekening Utama" to "Dompet digital"
- **WHEN** the user opens "Transaksi"
- **THEN** "Hari ini" comes before "Kam, 17 Des"
- **AND** the rows show "Kopi" −Rp 18.000, "Makan siang" −Rp 32.000, "Bensin" −Rp 50.000 and "Isi dompet digital" Rp 500.000 with "Rekening Utama ke Dompet digital"

#### Scenario: Rows of the other types
- **GIVEN** 21 December has the income "Gaji" of Rp 5.000.000 to "Rekening Utama", the split expense "Belanja" of Rp 100.000 from "Tunai" with two categories, and an adjustment of −Rp 10.000 of "Tunai"
- **WHEN** the user opens "Transaksi"
- **THEN** the rows show "Gaji" +Rp 5.000.000, "Belanja" −Rp 100.000 with "Tunai · 2 kategori", and "Penyesuaian saldo" −Rp 10.000

### Requirement: The total of a day counts its expenses
The total of a day SHALL be the sum of the expenses in the rows below it, and the fee of a transfer is one of them (CAT-4). The total SHALL NOT count an income, a transfer (CAT-3) or an adjustment (PRD 4.4). A day without an expense SHALL show no total.

#### Scenario: A day with a transfer
- **GIVEN** 17 December has an expense of Rp 50.000 and a transfer of Rp 500.000 without a fee
- **WHEN** the user opens "Transaksi"
- **THEN** the total of "Kam, 17 Des" is −Rp 50.000

#### Scenario: A day with a transfer that has a fee
- **GIVEN** 17 December has an expense of Rp 50.000 and a transfer of Rp 500.000 with a fee of Rp 2.500
- **WHEN** the user opens "Transaksi"
- **THEN** the total of "Kam, 17 Des" is −Rp 52.500

#### Scenario: A day with an income
- **GIVEN** the current day has expenses of Rp 50.000 and the income "Gaji" of Rp 5.000.000
- **WHEN** the user opens "Transaksi"
- **THEN** the total of "Hari ini" is −Rp 50.000, and the row "Gaji" shows +Rp 5.000.000

#### Scenario: A day with only an income
- **GIVEN** 20 December has only the income "Bonus" of Rp 500.000
- **WHEN** the user opens "Transaksi"
- **THEN** 20 December shows the row "Bonus" with +Rp 500.000 and no total

### Requirement: A user can search for a name
The page "Transaksi" SHALL have the search field "Cari nama transaksi" (PRD 2.1). The app SHALL find each record that has the text in its name, with no difference between small and capital letters. During a search, the page SHALL show the number of records that it found and their total. This total SHALL use the same rule as the total of a day.

#### Scenario: Search for a name
- **GIVEN** December has "Kopi" of Rp 18.000, "Kopi susu" of Rp 22.000 and "Parkir" of Rp 5.000
- **WHEN** the user types "kopi"
- **THEN** the page shows "2 transaksi" with −Rp 40.000, and the rows are "Kopi" and "Kopi susu"

### Requirement: A user can filter by month, wallet and category
The page "Transaksi" SHALL have a filter for the month, the wallet and the category (PRD 2.1). Each filter SHALL have a choice for all values: "Semua bulan", "Semua dompet" and "Semua kategori". The filters and the search SHALL work together. At first, the page SHALL show the current month. An active filter SHALL show its value and a mark that is not only a colour (AKSES-1).

#### Scenario: Select a month
- **GIVEN** the current month is December 2026, and November 2026 has the record "Buku" of Rp 40.000
- **WHEN** the user opens "Transaksi" and selects November 2026
- **THEN** the page first shows only records of December, and then only records of November with "Buku"

#### Scenario: Select all months
- **GIVEN** November 2026 has the record "Buku", and December 2026 has the record "Kopi"
- **WHEN** the user opens the filter of the month, sees "Pilih satu bulan." and selects "Semua bulan" with "Sejak catatan pertama"
- **THEN** the page shows "Kopi" and "Buku"

#### Scenario: Use the search and a wallet together
- **GIVEN** December has "Kopi" of Rp 18.000 and "Kopi" of Rp 22.000 from "Tunai", and "Kopi" of Rp 25.000 from "Dompet digital"
- **WHEN** the user types "Kopi" and selects the wallet "Tunai"
- **THEN** the page shows "2 transaksi" with −Rp 40.000, and the filter shows "Tunai" with a check mark

#### Scenario: A transfer has two wallets
- **GIVEN** December has a transfer from "Rekening Utama" to "Tunai"
- **WHEN** the user selects the wallet "Tunai" and then the wallet "Rekening Utama"
- **THEN** the page shows the transfer for each of the two wallets

#### Scenario: Select a category
- **GIVEN** December has "Bensin" in "Transportasi" and "Kopi" in "Makan & Minum"
- **WHEN** the user selects the category "Transportasi"
- **THEN** the page shows "Bensin" and does not show "Kopi"

#### Scenario: An archived wallet or category in the filter
- **GIVEN** the wallet "Uang harian" and the category "Hiburan" are archived, and the two have old records
- **WHEN** the user selects "Semua dompet" and "Semua kategori"
- **THEN** the page shows these old records with "Uang harian" and "Hiburan"
- **AND** the filters do not have "Uang harian" and "Hiburan" as separate choices

### Requirement: "Hapus filter" goes back to the current month
The button "Hapus filter" SHALL clear the search, the wallet and the category, and SHALL select the current month (PRD 2.1).

#### Scenario: Clear the search and the filters
- **GIVEN** the page shows the search "Kopi", November 2026 and the wallet "Tunai"
- **WHEN** the user taps "Hapus filter"
- **THEN** the page shows all records of December 2026, and the search field is empty

### Requirement: An empty list explains one next step
The page SHALL explain an empty list and give one next step (UMUM-3). The text for the current month without records SHALL be different from the text for a search or a filter without a result. When the app has records in a different month, the page SHALL say that only this month is empty (owner decision 98).

#### Scenario: The app has no records
- **GIVEN** the app has no records, and the search, the wallet and the category are not set
- **WHEN** the user opens "Transaksi"
- **THEN** the page shows "Belum ada transaksi", "Catat pemasukan atau pengeluaran pertamamu." and the button "Catat transaksi"
- **AND** the button opens the entry form, and the user can still select a different month

#### Scenario: A new month has no records
- **GIVEN** December 2026 has records, and the current day is 1 January 2027
- **WHEN** the user opens "Transaksi"
- **THEN** the page shows "Belum ada transaksi bulan ini." and the button "Catat transaksi"
- **AND** the page does not show "Catat pemasukan atau pengeluaran pertamamu."

#### Scenario: The search has no result
- **GIVEN** December has no record "Parkir" from "Dompet digital"
- **WHEN** the user types "Parkir" and selects the wallet "Dompet digital"
- **THEN** the page shows "Tidak ada hasil", "Coba tanpa penyaring." and the button "Hapus filter"

### Requirement: The detail shows all data of a record
A tap on a row SHALL open "Detail transaksi" with the amount, the name, the type, the date, the wallet and the category (PRD 2.1). The detail SHALL have "Ubah transaksi" and a button to delete the record. In place of "Ubah transaksi", an adjustment SHALL have "Sesuaikan saldo lagi", which opens "Sesuaikan saldo" for the same wallet. The app SHALL NOT let a user change a saved adjustment (owner decision 74).

#### Scenario: Detail of an expense
- **GIVEN** the user saved "Kopi" of Rp 18.000 from "Tunai" in "Makan & Minum" on 21 December 2026
- **WHEN** the user taps the row "Kopi"
- **THEN** the page shows −Rp 18.000, "Kopi", "Pengeluaran", "Senin, 21 Des 2026", "Tunai" and "Makan & Minum"

#### Scenario: Detail of a transfer
- **GIVEN** the user saved the transfer "Tarik tunai" of Rp 50.000 from "Rekening Utama" to "Tunai" with a fee of Rp 2.500
- **WHEN** the user taps the row "Tarik tunai"
- **THEN** the page shows Rp 50.000 without a sign, "Transfer", the two wallets, the date and the fee of Rp 2.500
- **AND** the page shows "Total berkurang Rp 52.500 dari Rekening Utama. Hanya biayanya yang dihitung sebagai pengeluaran."

#### Scenario: Detail of a transfer without a fee
- **GIVEN** the user saved a transfer without a fee
- **WHEN** the user opens its detail
- **THEN** the page shows no row "Biaya transfer"
- **AND** the page shows "Tidak dihitung sebagai pemasukan atau pengeluaran."

#### Scenario: Tap the fee
- **WHEN** the user taps the row "Biaya transfer" of the transfer "Tarik tunai"
- **THEN** the detail of "Tarik tunai" opens (CAT-4)

#### Scenario: Detail of an income
- **GIVEN** the user saved the income "Gaji" of Rp 5.000.000 to "Rekening Utama" in the category "Gaji"
- **WHEN** the user taps the row "Gaji"
- **THEN** the page shows +Rp 5.000.000, "Pemasukan", the date, "Rekening Utama" and the category "Gaji"

#### Scenario: Detail of an adjustment
- **GIVEN** the user corrected "Tunai" from Rp 1.450.000 to Rp 1.440.000
- **WHEN** the user taps the row "Penyesuaian saldo"
- **THEN** the page shows −Rp 10.000, "Saldo turun", "Saldo tercatat" Rp 1.450.000 and "Saldo sebenarnya" Rp 1.440.000
- **AND** the page shows "Tidak dihitung sebagai pemasukan atau pengeluaran." and "Sesuaikan saldo lagi"
- **AND** the page has a button to delete the adjustment and does not have "Ubah transaksi"

#### Scenario: Go back to the list
- **GIVEN** the page "Transaksi" shows the search "Kopi" and the wallet "Tunai"
- **WHEN** the user opens a record and goes back
- **THEN** the page still shows the search "Kopi" and the wallet "Tunai"

### Requirement: A user can change a record
"Ubah transaksi" SHALL let a user change the amount, the name, the date, the wallet and the category (CAT-5). All balances and totals SHALL follow immediately. The app SHALL NOT let a user change the type of a saved record. To correct a wrong type, the user deletes the record and makes a new record. The spec `wallets` gives the rule for a change that gives an archived wallet a balance other than Rp 0.

#### Scenario: Change the amount
- **GIVEN** "Tunai" has Rp 82.000 after "Kopi" of Rp 18.000, and the total of the day is −Rp 50.000
- **WHEN** the user changes "Nominal" to Rp 20.000 and taps "Simpan perubahan"
- **THEN** the detail shows −Rp 20.000, "Tunai" has Rp 80.000, and the total of the day is −Rp 52.000

#### Scenario: The type is not a choice
- **GIVEN** the user opened "Ubah transaksi" for the expense "Kopi"
- **WHEN** the user looks for a way to change it to an income
- **THEN** the page has no control for the type, and "Kopi" stays an expense

#### Scenario: Change the wallet
- **GIVEN** "Tunai" has Rp 82.000 after "Kopi" of Rp 18.000, and "Dompet digital" has Rp 100.000
- **WHEN** the user changes the wallet of "Kopi" to "Dompet digital"
- **THEN** "Tunai" has Rp 100.000 and "Dompet digital" has Rp 82.000

#### Scenario: Change the date to a different month
- **GIVEN** "Keluar" of December is Rp 50.000, and "Kopi" of Rp 18.000 has the date 1 December 2026
- **WHEN** the user changes the date to 30 November 2026
- **THEN** "Keluar" of December is Rp 32.000, and the balance stays the same
- **AND** "Transaksi" shows "Kopi" in November and not in December

#### Scenario: Change the category
- **GIVEN** "Kopi" has the category "Makan & Minum"
- **WHEN** the user changes the category to "Hiburan"
- **THEN** the filter "Hiburan" shows "Kopi", and the filter "Makan & Minum" does not show it

#### Scenario: Change a record of an archived wallet
- **GIVEN** the archived wallet "Uang harian" has Rp 0 after an old expense "Kopi" of Rp 18.000
- **WHEN** the user changes "Nominal" to Rp 10.000 and taps "Simpan perubahan"
- **THEN** the detail shows −Rp 10.000, and "Uang harian" is active again with Rp 8.000
- **AND** the app tells the user about the wallet

### Requirement: A change has the same checks as a new record
"Ubah transaksi" SHALL refuse an amount that is empty, zero or not a number, an empty name, a name of more than 50 characters and an empty category (CAT-2, CAT-11, CAT-13). The app SHALL show the message next to the field and SHALL keep the other fields. The rules for a day after the current day and for a date before the balance date SHALL be the same as for a new record (TGL-1, PRD 4.4). The app SHALL check for a day after the current day only when the user changes the date (owner decision 95).

#### Scenario: The amount is not a number
- **GIVEN** the user opened "Ubah transaksi" for "Kopi" of Rp 18.000
- **WHEN** a test sends "abc" as the amount, because the keypad has only digits
- **THEN** the app refuses the amount, and the record stays Rp 18.000

#### Scenario: The name is empty
- **GIVEN** the user opened "Ubah transaksi" for "Kopi" and changed the amount to Rp 20.000
- **WHEN** the user deletes the name and taps "Simpan perubahan"
- **THEN** the app shows "Isi nama dulu, misalnya Kopi", the field "Nominal" still has Rp 20.000, and the record stays the same

#### Scenario: Move a record to a date before the opening balance
- **GIVEN** "Uang harian" has an opening balance of Rp 100.000 on 21 December 2026, and a balance of Rp 74.500 after an expense of Rp 25.500 on 21 December 2026
- **WHEN** the user changes the date of the expense to 19 December 2026, taps "Simpan perubahan" and taps "Majukan saldo awal ke 19 Des"
- **THEN** the opening balance is Rp 100.000 on 19 December 2026, and the balance stays Rp 74.500

#### Scenario: Leave without a save
- **GIVEN** the user changed the amount to Rp 20.000 on "Ubah transaksi"
- **WHEN** the user goes back without a save and taps "Buang" in the question "Buang isian ini?"
- **THEN** "Detail transaksi" shows −Rp 18.000, and all balances stay the same

### Requirement: The app keeps the history of each change
Each record SHALL have an id that never changes. For each change, deletion and restore, the app SHALL store the time, the values before and the values after (PRD 4.4, UMUM-5). Stage 1 has no screen for this history.

#### Scenario: Change an amount
- **GIVEN** a record of Rp 18.000
- **WHEN** the user changes the amount to Rp 20.000
- **THEN** the stored history has the time of the change, Rp 18.000 as the value before and Rp 20.000 as the value after
- **AND** the id of the record is the same as before
