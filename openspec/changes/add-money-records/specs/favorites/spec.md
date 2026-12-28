# Spec Delta

## Purpose

Lets a user fill in a name that they use frequently with one tap. A favorite is only a name. It does not change the amount, the category, the wallet or the date.

## ADDED Requirements

### Requirement: Each record type has its own favorites
The app SHALL keep three lists of favorites: one for expenses, one for income and one for transfers (R-3.3). The form and the page "Favorit" SHALL show only the list of the current record type. A new favorite SHALL go into this list.

#### Scenario: Three different lists
- **GIVEN** the user has the favorites "Kopi" for expenses, "Gaji" for income and "Tarik tunai" for transfers
- **WHEN** the user opens the forms "Pengeluaran", "Pemasukan" and "Transfer"
- **THEN** each form shows only its own favorite

#### Scenario: Add a favorite for an income
- **GIVEN** the form "Pemasukan" is open
- **WHEN** the user taps "Tambah", enters "Bonus" and taps "Simpan"
- **THEN** the form "Pemasukan" shows "Bonus", and the forms "Pengeluaran" and "Transfer" do not show it

#### Scenario: Change the type of the form
- **GIVEN** the form "Pengeluaran" has the name "Kopi" from a favorite
- **WHEN** the user selects "Pemasukan"
- **THEN** the form shows the favorites for income, and the name in the form stays "Kopi"

### Requirement: A favorite fills only the name
A tap on a favorite SHALL put its name into the form. The amount, the category, the wallet and the date SHALL stay the same (R-3.1). The user SHALL be able to change the name before the save.

#### Scenario: Use a favorite
- **GIVEN** the form has Rp 18.000, the category "Makan & Minum", the wallet "Tunai" and 19 December 2026
- **WHEN** the user taps the favorite "Kopi"
- **THEN** the name is "Kopi", and the amount, the category, the wallet and the date stay the same

#### Scenario: Change the name after the tap
- **GIVEN** the user tapped the favorite "Kopi"
- **WHEN** the user changes the name to "Kopi susu" and saves the complete record
- **THEN** the record has the name "Kopi susu", and the favorite is still "Kopi"

### Requirement: The form shows two rows of favorites at most
The forms "Pengeluaran" and "Pemasukan" SHALL show favorites in two rows at most, and the form "Transfer" in one row at most (R-3.3). The last button SHALL be "Tambah". A long name SHALL stay on one line and become shorter.

#### Scenario: More favorites than two rows can show
- **GIVEN** the user has ten favorites for expenses
- **WHEN** the user opens the form "Pengeluaran"
- **THEN** the form shows two rows of favorites at most, and the last button is "Tambah"

#### Scenario: Transfer
- **GIVEN** the user has ten favorites for transfers
- **WHEN** the user opens the form "Transfer"
- **THEN** the form shows one row of favorites at most, and the last button is "Tambah"

#### Scenario: No favorites
- **GIVEN** the user has no favorite for the type of the form
- **WHEN** the user opens the form
- **THEN** the form shows only the button "Tambah" in place of the favorites

### Requirement: The last used favorite comes first
The form and the page "Favorit" SHALL show the favorite with the latest time of use first (R-3.3). The app SHALL set this time when the user adds the favorite, and each time the user selects its name on the form or on the page "Favorit". A save of a record, a change of the favorite and a name that the user types SHALL NOT change this time.

#### Scenario: Select a favorite
- **GIVEN** the favorites for expenses are "Kopi", "Parkir" and "Bensin" in this order
- **WHEN** the user taps "Bensin" on the form, and later opens the form again
- **THEN** the order is "Bensin", "Kopi" and "Parkir", also when the user did not save the record

#### Scenario: Add a favorite
- **GIVEN** the order is "Bensin", "Kopi" and "Parkir"
- **WHEN** the user adds the favorite "Pulsa"
- **THEN** the order is "Pulsa", "Bensin", "Kopi" and "Parkir"

#### Scenario: Change the name of a favorite
- **GIVEN** the order is "Bensin", "Kopi" and "Parkir"
- **WHEN** the user changes "Parkir" to "Parkir motor"
- **THEN** the order is "Bensin", "Kopi" and "Parkir motor"

#### Scenario: Type the same name
- **GIVEN** the order is "Bensin", "Kopi" and "Parkir"
- **WHEN** the user types "Parkir" as the name and saves the record
- **THEN** the order does not change

#### Scenario: The order does not move under the finger
- **GIVEN** the form shows "Kopi", "Parkir" and "Bensin"
- **WHEN** the user taps "Bensin"
- **THEN** the buttons keep their positions while this form is open

### Requirement: The form marks the favorite of the current name
The form SHALL mark a favorite only when the name in the form is exactly the same. The screen reader SHALL say that this favorite is selected (AKSES-1, AKSES-5).

#### Scenario: The name is the same
- **WHEN** the user taps the favorite "Kopi"
- **THEN** the button "Kopi" has the mark

#### Scenario: The name is different
- **GIVEN** the button "Kopi" has the mark
- **WHEN** the user changes the name to "Kopi susu"
- **THEN** no favorite has the mark

### Requirement: A user can add a favorite
The button "Tambah" on the form SHALL open the page "Favorit" with the panel "Tambah favorit" (R-3.3). The page "Favorit" SHALL have the button "Tambah favorit". The app SHALL store only a name and the time of use. The app SHALL refuse an empty name, a name with only spaces and a name of more than 50 characters. The app SHALL NOT count or save spaces at the edges of the name.

#### Scenario: Add a favorite from the form
- **GIVEN** the form has Rp 18.000 and the category "Makan & Minum"
- **WHEN** the user taps "Tambah", enters "Kopi susu" in "Nama" and taps "Simpan"
- **THEN** the page "Favorit" shows "Kopi susu"
- **AND** after the user goes back, the form still has Rp 18.000 and "Makan & Minum"

#### Scenario: The name is empty
- **GIVEN** the panel "Tambah favorit" is open
- **WHEN** the user taps "Simpan" without a name
- **THEN** the panel stays open with a message next to "Nama" (text in work), and the app adds no favorite

#### Scenario: A name of 50 and of 51 characters
- **WHEN** the user adds "Belanja bulanan keluarga di Pasar Minggu dan Depok" (50 characters)
- **THEN** the app adds the favorite
- **AND** for "Belanja bulanan keluarga di Pasar Minggu dan Blok M" (51 characters) the panel stays open with the full text and a message next to "Nama" (text in work)

### Requirement: Two favorites of one list cannot have the same name
The app SHALL refuse a favorite name that a different favorite of the same record type has (R-3.3). The app SHALL compare the names without spaces at the edges and without a difference between capital and small letters. This rule SHALL apply when the user adds a favorite and when the user changes a name.

#### Scenario: The name exists
- **GIVEN** the favorites for expenses have "Kopi"
- **WHEN** the user adds " kopi " to the favorites for expenses
- **THEN** the panel stays open with a message next to "Nama" (text in work), and the list has one "Kopi"

#### Scenario: The name is in a different list
- **GIVEN** the favorites for income have "Bonus"
- **WHEN** the user adds "Bonus" to the favorites for expenses
- **THEN** each of the two lists has "Bonus"

#### Scenario: Change only the capital letters
- **GIVEN** the favorite "kopi" exists
- **WHEN** the user changes it to "Kopi" and taps "Simpan"
- **THEN** the page shows "Kopi"

### Requirement: A change or a deletion does not change old records
The app SHALL let a user change and delete a favorite on the panel "Ubah favorit". Old records SHALL keep their names (R-3.2). The app SHALL ask for a confirmation before it deletes a favorite (AKSES-6).

#### Scenario: Change a favorite
- **GIVEN** a record has the name "Kopi" from the favorite "Kopi"
- **WHEN** the user changes the favorite to "Kopi pagi" and taps "Simpan"
- **THEN** the page "Favorit" shows "Kopi pagi", and the record still has the name "Kopi"

#### Scenario: Delete a favorite
- **GIVEN** a record has the name "Kopi" from the favorite "Kopi"
- **WHEN** the user taps "Hapus favorit", sees "Hapus favorit Kopi?" with "Catatan lama tidak berubah." and confirms
- **THEN** the page "Favorit" and the form do not have "Kopi", and the record still has the name "Kopi"

#### Scenario: Cancel the deletion
- **WHEN** the user taps "Hapus favorit" and cancels
- **THEN** the favorite "Kopi" stays

### Requirement: The page "Favorit" shows the favorites of one type
The star button on the form SHALL open the page "Favorit" for the type of the form (UMUM-7, R-3.3). A tap on a name SHALL go back to the form and fill in only the name (R-3.1). An empty page SHALL explain one next step (UMUM-3).

#### Scenario: Use a favorite from the page
- **GIVEN** the form has Rp 18.000, and the page "Favorit" shows "Ketuk nama untuk memakainya saat mencatat."
- **WHEN** the user taps "Pulsa"
- **THEN** the form has Rp 18.000 and the name "Pulsa"

#### Scenario: No favorites
- **GIVEN** the user has no favorite for the type of the form
- **WHEN** the user opens "Favorit"
- **THEN** the page shows "Belum ada favorit", "Simpan nama yang sering kamu catat, misalnya Kopi." and the button "Tambah favorit"
- **AND** the example is "Gaji" for income and "Tarik tunai" for transfers
