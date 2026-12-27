# Spec Delta

## Purpose

Lets a user divide one expense into two or more categories, so that each category gets its correct part. The balance of the wallet changes one time only.

## ADDED Requirements

### Requirement: A split opens from the category panel of an expense
The row "Bagi ke beberapa kategori" in the category panel of an expense SHALL open the page "Bagi kategori" (R-4.1). The user SHALL enter the amount of the expense first. The page SHALL show this amount. An income and a transfer SHALL NOT have a split. The category that the form has already SHALL be the first part, with no amount. If the form has no category, the page SHALL open without a part.

#### Scenario: Open the split
- **GIVEN** the form "Pengeluaran" has Rp 100.000 and "Belanja dapur"
- **WHEN** the user opens the category panel and taps "Bagi ke beberapa kategori"
- **THEN** the page "Bagi kategori" shows "Belanja" with Rp 100.000

#### Scenario: The form has a category
- **GIVEN** the form "Pengeluaran" has Rp 100.000 and the category "Makan & Minum"
- **WHEN** the user opens "Bagi kategori"
- **THEN** the page shows one part, "Makan & Minum", with "Isi nominal", and "Sisa Rp 100.000 belum dibagi"

#### Scenario: The form has no category
- **GIVEN** the form "Pengeluaran" has Rp 100.000 and "Pilih kategori"
- **WHEN** the user opens "Bagi kategori"
- **THEN** the page shows no part and "Sisa Rp 100.000 belum dibagi"

#### Scenario: The amount is Rp 0
- **GIVEN** the form "Pengeluaran" has the name "Belanja dapur" and the amount Rp 0
- **WHEN** the user opens the category panel and taps "Bagi ke beberapa kategori"
- **THEN** the page "Bagi kategori" does not open, and the form shows "Isi nominal di atas nol"
- **AND** the name stays "Belanja dapur"

#### Scenario: Go back without a split
- **GIVEN** the form has Rp 100.000, "Belanja dapur" and the category "Belanja Harian"
- **WHEN** the user opens "Bagi kategori" and goes back
- **THEN** the form still has Rp 100.000, "Belanja dapur" and "Belanja Harian"

### Requirement: The page shows each part and the amount that is left
The page SHALL show the category, the amount and the percentage of each part, and the amount that is not divided yet (R-4.2).

#### Scenario: A part of the amount is left
- **GIVEN** an expense of Rp 100.000
- **WHEN** the user enters Rp 60.000 for "Makan & Minum" and Rp 30.000 for "Belanja Harian"
- **THEN** the page shows 60%, 30% and "Sisa Rp 10.000 belum dibagi"

#### Scenario: The full amount is divided
- **GIVEN** an expense of Rp 100.000
- **WHEN** the user enters Rp 70.000 for "Makan & Minum" and Rp 30.000 for "Belanja Harian"
- **THEN** the page shows 70%, 30% and "Semua sudah dibagi"

### Requirement: Each part has its own category and amount
The app SHALL let a user add, change and delete a part. A category SHALL be in only one part. The amount of a part SHALL be more than Rp 0. The user SHALL be able to delete each part at any time, also when two parts or one part are left. After the user selects the category of a new part, the app SHALL open the amount of this part.

#### Scenario: Add a part
- **GIVEN** an expense of Rp 100.000 with the part "Makan & Minum" of Rp 60.000 and the part "Belanja Harian" of Rp 30.000
- **WHEN** the user taps "Tambah kategori", selects "Rumah" and sees "Tersedia Rp 10.000 untuk bagian ini."
- **THEN** after the user enters Rp 10.000, the page shows three parts and "Semua sudah dibagi"

#### Scenario: A category that is in a different part
- **GIVEN** one part has the category "Makan & Minum"
- **WHEN** the user adds a part
- **THEN** the panel shows "Satu kategori dipakai sekali dalam satu belanja."
- **AND** "Makan & Minum" has the text "Sudah dipakai di bagian lain", and the user cannot select it

#### Scenario: Change the category of a part
- **GIVEN** the part "Belanja Harian" has Rp 30.000
- **WHEN** the user opens the part, taps "Ganti kategori" and selects "Rumah"
- **THEN** the part has the category "Rumah" and Rp 30.000

#### Scenario: Delete a part
- **GIVEN** the parts are Rp 60.000, Rp 30.000 and Rp 10.000 of an expense of Rp 100.000
- **WHEN** the user deletes the part of Rp 10.000
- **THEN** the page shows two parts and "Sisa Rp 10.000 belum dibagi"

#### Scenario: Delete one of two parts
- **GIVEN** an expense of Rp 100.000 has the parts "Makan & Minum" Rp 70.000 and "Rumah" Rp 30.000
- **WHEN** the user deletes "Rumah" and taps "Simpan"
- **THEN** the page shows one part and "Pilih minimal dua kategori", and the page stays open

### Requirement: An incomplete split cannot be saved
The app SHALL refuse a split when it has fewer than two categories, or when the sum of the parts is not equal to the amount (R-4.2). The app SHALL compare the amounts, not the percentages (UANG-7). All parts SHALL stay on the page.

#### Scenario: Only one category
- **GIVEN** an expense of Rp 100.000 with one part, "Makan & Minum" of Rp 100.000
- **WHEN** the user taps "Simpan" on "Bagi kategori"
- **THEN** the app shows "Pilih minimal dua kategori", and the page stays open with the part

#### Scenario: Rp 10.000 is left
- **GIVEN** an expense of Rp 100.000 with the parts Rp 60.000 and Rp 30.000
- **WHEN** the user taps "Simpan"
- **THEN** the app saves nothing, and the page still shows the two parts and "Sisa Rp 10.000 belum dibagi"

#### Scenario: Rp 1 is left
- **GIVEN** an expense of Rp 100.000 with the parts Rp 60.000 and Rp 39.999
- **WHEN** the user taps "Simpan"
- **THEN** the page shows 60%, 40% and "Sisa Rp 1 belum dibagi", and the app saves nothing

#### Scenario: The parts are more than the amount
- **GIVEN** an expense of Rp 100.000 with the parts Rp 70.000 and Rp 40.000
- **WHEN** the user taps "Simpan"
- **THEN** the page shows "Lebih Rp 10.000 dari belanja", and the app saves nothing

#### Scenario: The amount changes after the split
- **GIVEN** the form has Rp 100.000 with the parts Rp 70.000 and Rp 30.000
- **WHEN** the user changes the amount to Rp 120.000 and taps "Simpan"
- **THEN** the app makes no record and shows "Pembagian belum sesuai. Periksa lagi." next to the category
- **AND** the page "Bagi kategori" shows 58%, 25% and "Sisa Rp 20.000 belum dibagi", and the two amounts stay the same

### Requirement: "Simpan" on "Bagi kategori" goes back to the form
"Simpan" on "Bagi kategori" SHALL keep the parts and go back to the form. It SHALL NOT save the expense. The user SHALL save the expense with "Simpan" on the form (R-4.2).

#### Scenario: Complete the split and then save
- **GIVEN** the form has Rp 100.000 and "Belanja dapur", and the parts are Rp 70.000 and Rp 30.000
- **WHEN** the user taps "Simpan" on "Bagi kategori"
- **THEN** the form shows "2 kategori", Rp 100.000 and "Belanja dapur", and all balances stay the same
- **AND** after a tap on "Simpan" on the form, "Transaksi" has one new record

### Requirement: A split expense changes the balance one time
The app SHALL save a split expense as one record with its parts (R-4.1). The balance and "Keluar" SHALL change one time, by the full amount. The app SHALL store the amount of each part exactly, because the budgets of stage 3 use the parts.

#### Scenario: Save the example of the PRD
- **GIVEN** "Tunai" has Rp 500.000, and "Keluar" of December is Rp 0
- **WHEN** the user saves the expense "Belanja dapur" of Rp 100.000 with the parts "Makan & Minum" Rp 70.000 and "Rumah" Rp 30.000
- **THEN** "Tunai" has Rp 400.000, "Keluar" is Rp 100.000, and "Transaksi" has one new row with −Rp 100.000
- **AND** the detail shows "Pengeluaran, dibagi 2 kategori" and the two categories with Rp 70.000 and Rp 30.000

#### Scenario: Change the amount of a saved split
- **GIVEN** a saved expense of Rp 100.000 has the parts Rp 70.000 and Rp 30.000
- **WHEN** the user changes the amount to Rp 120.000 on "Ubah transaksi" and taps "Simpan perubahan"
- **THEN** the app saves nothing and shows "Pembagian belum sesuai. Periksa lagi."
- **AND** after the user changes the parts to Rp 70.000 and Rp 50.000, the app saves the change, and the balance of the wallet is Rp 20.000 less

### Requirement: The category filter counts only the part of a split
When a user filters "Transaksi" by a category, the app SHALL show and count only the part of a split expense that has this category (R-4.1). The split expense SHALL stay one record.

#### Scenario: Filter one category of a split
- **GIVEN** December has only the expense "Belanja dapur" of Rp 100.000 with the parts "Makan & Minum" Rp 70.000 and "Rumah" Rp 30.000
- **WHEN** the user selects the category "Makan & Minum" in the filter
- **THEN** the page shows "Belanja dapur" with −Rp 70.000, and the total of the day is −Rp 70.000
- **AND** with the filter "Rumah" the row and the total are −Rp 30.000, and without a filter they are −Rp 100.000

### Requirement: A change of the type removes the split
The app SHALL remove the parts when the user changes the form from "Pengeluaran" to a different type, because only an expense has a split (R-4.1). The amount, the name and the date SHALL stay (CAT-12).

#### Scenario: From a split expense to an income
- **GIVEN** the form "Pengeluaran" has Rp 100.000, "Belanja dapur" and two parts
- **WHEN** the user selects "Pemasukan"
- **THEN** the form has Rp 100.000 and "Belanja dapur", and the category shows "Pilih kategori"
