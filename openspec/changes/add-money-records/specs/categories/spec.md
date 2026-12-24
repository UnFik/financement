# Spec Delta

## Purpose

Lets a user put expenses and income into groups. The built-in list works at the first start, so that a user can record immediately. A user can add a category and can change a name. A category that the user does not need any more can go to the archive, and old records still show its name.

## ADDED Requirements

### Requirement: The app has built-in categories for expenses and income
At the first start, the app SHALL have 13 categories in two lists (PRD section 3, CAT-13, owner decision 56). The expense list SHALL be "Makan & Minum", "Belanja Harian", "Transportasi", "Hiburan", "Rumah", "Kesehatan", "Pendidikan", "Biaya admin" and "Lainnya". The income list SHALL be "Gaji", "Bonus", "Hadiah" and "Lainnya".

#### Scenario: Categories for an expense
- **GIVEN** the app is new and the form "Pengeluaran" is open
- **WHEN** the user taps "Pilih kategori"
- **THEN** the panel shows "Pilih kategori", "Dipakai untuk anggaran dan laporan." and the nine expense categories in the order of the list
- **AND** the last row is "Bagi ke beberapa kategori" with "Untuk satu belanja campuran"

#### Scenario: Categories for an income
- **GIVEN** the app is new and the form "Pemasukan" is open
- **WHEN** the user taps "Pilih kategori"
- **THEN** the panel shows "Kategori pemasukan", "Dipakai untuk laporan pemasukan.", "Gaji", "Bonus", "Hadiah" and "Lainnya"
- **AND** the panel shows no expense category and no row "Bagi ke beberapa kategori"

### Requirement: A selection fills in only the category
After a selection, the app SHALL go back to the same form with the category filled in (CAT-13, PRD 2.1). All other input SHALL stay the same. The panel SHALL mark the current category, and the mark SHALL NOT be only a colour (AKSES-1).

#### Scenario: Select a category
- **GIVEN** the form has Rp 18.000, "Kopi" and the wallet "Tunai"
- **WHEN** the user opens the panel and taps "Makan & Minum"
- **THEN** the form shows "Makan & Minum", and Rp 18.000, "Kopi" and "Tunai" stay the same

#### Scenario: Close the panel without a selection
- **GIVEN** the form has the category "Transportasi"
- **WHEN** the user opens the panel and closes it
- **THEN** the category stays "Transportasi"

#### Scenario: See the current category
- **GIVEN** the form has the category "Transportasi"
- **WHEN** the user opens the panel
- **THEN** "Transportasi" has a selected radio button and a border, and the screen reader says that it is selected

### Requirement: The page "Kategori" shows all categories
The page "Kategori" SHALL show the active categories in the groups "Pengeluaran" and "Pemasukan", with the number of active categories of each group (PRD 2.1, UMUM-7). The row "Diarsipkan" SHALL show the number of archived categories.

#### Scenario: Numbers of categories
- **GIVEN** the app is new, and the user archived "Hiburan"
- **WHEN** the user opens "Pengaturan" and taps "Kategori"
- **THEN** "Pengeluaran" shows "8 aktif", "Pemasukan" shows "4 aktif" and "Diarsipkan" shows "1 kategori"

#### Scenario: Search with a result
- **WHEN** the user searches for "hib" on the page "Kategori"
- **THEN** the page shows "Hasil", "1 kategori" and "Hiburan"

#### Scenario: Search without a result
- **GIVEN** the user has no category "Olahraga"
- **WHEN** the user searches for "Olahraga" on the page "Kategori"
- **THEN** the page shows "Tidak ada hasil", "Coba nama kategori lain." and the buttons "Hapus pencarian" and "Tambah Olahraga" (UMUM-3)

### Requirement: A user can add a category
The app SHALL let a user add a category with a name and an icon to the expense list or to the income list (CAT-4). The icon SHALL come from the set of the app, and the user SHALL NOT be able to use an image of the phone. The category SHALL be in the category panel of its list immediately. The app SHALL refuse an empty name, a name with only spaces and a name of more than 50 characters, and SHALL keep the other input (CAT-2). The app SHALL NOT count or save spaces at the edges of the name.

#### Scenario: Add an expense category
- **GIVEN** the page "Kategori" shows "9 aktif" for "Pengeluaran"
- **WHEN** the user adds the category "Olahraga" to "Pengeluaran" and saves it
- **THEN** "Pengeluaran" shows "10 aktif", and the category panel of an expense has "Olahraga"
- **AND** the category panel of an income does not have "Olahraga"
- **AND** the page shows "Olahraga ditambahkan" and "Bisa dipilih untuk pengeluaran baru."

#### Scenario: Select an icon
- **GIVEN** the user entered the name "Olahraga" on "Tambah kategori"
- **WHEN** the user opens "Pilih ikon", sees "Warnanya mengikuti ikon." and selects an icon
- **THEN** the form shows this icon, and the name stays "Olahraga"

#### Scenario: The name is empty
- **WHEN** the user saves a new category without a name
- **THEN** the app shows "Isi nama kategori dulu, misalnya Olahraga" next to the name and adds no category

#### Scenario: A name of 50 characters
- **WHEN** the user adds the category "Belanja bulanan keluarga di Pasar Minggu dan Depok" (50 characters)
- **THEN** the app saves the category with the full name

#### Scenario: A name of 51 characters
- **WHEN** the user adds the category "Belanja bulanan keluarga di Pasar Minggu dan Blok M" (51 characters)
- **THEN** the app shows a message next to the name (text in work), adds no category and keeps the full text in the field

### Requirement: Two categories of one list cannot have the same name
The app SHALL refuse a category name that a different category of the same list has, also when that category is archived. The app SHALL compare the names without spaces at the edges and without a difference between capital and small letters. For a built-in category, the app SHALL compare the name that the app shows. This rule SHALL apply when the user adds a category and when the user changes a name.

#### Scenario: The name exists
- **GIVEN** the expense list has "Hiburan"
- **WHEN** the user adds the category " hiburan " to the expense list
- **THEN** the app shows "Kategori Hiburan sudah ada. Pakai nama lain." and adds no category

#### Scenario: The name is in the archive
- **GIVEN** the expense category "Belanja Harian" is archived
- **WHEN** the user adds the category "Belanja Harian" to the expense list
- **THEN** the app shows "Kategori Belanja Harian sudah ada. Pakai nama lain." and adds no category

#### Scenario: The name is in the other list
- **GIVEN** the expense list has "Hiburan", and the income list does not have it
- **WHEN** the user adds the category "Hiburan" to the income list
- **THEN** the app saves the category, and each list has its own "Hiburan"

#### Scenario: Change only the capital letters
- **GIVEN** the category "olahraga" exists
- **WHEN** the user changes its name to "Olahraga" and saves it
- **THEN** the app saves the name "Olahraga"

### Requirement: A user can change the name and the icon of a category
The app SHALL let a user change the name and the icon of a built-in category and of an added category (CAT-13). The records SHALL keep their category, their amounts and their dates. All records of this category SHALL show the new name, also the old records.

#### Scenario: Change a name
- **GIVEN** the category "Hiburan" is active
- **WHEN** the user changes its name to "Hobi" and saves it
- **THEN** the page "Kategori" and the category panel show "Hobi" and do not show "Hiburan"
- **AND** the number of active categories stays the same

#### Scenario: Old records show the new name
- **GIVEN** the record "Bioskop" of 19 December 2026 has Rp 50.000 and the category "Hiburan"
- **WHEN** the user opens "Ubah kategori", sees "Catatan lama ikut memakai nama baru.", changes the name to "Hobi" and saves it
- **THEN** the detail of "Bioskop" shows the category "Hobi", Rp 50.000 and 19 December 2026

#### Scenario: The new name is empty
- **GIVEN** the user opened "Hiburan" to change its name
- **WHEN** the user deletes the name and saves
- **THEN** the app shows "Isi nama kategori dulu, misalnya Olahraga" next to the name, and the category keeps the name "Hiburan"

### Requirement: A user can archive a category
The app SHALL ask for a confirmation before it archives a category (CAT-7, AKSES-6). An archived category SHALL NOT be in the category panel. Records that use this category SHALL still show it. The app SHALL let a user archive "Biaya admin", and the fee of a transfer SHALL still get this category.

#### Scenario: Archive a category that has a record
- **GIVEN** the record "Belanja dapur" has the category "Belanja Harian"
- **WHEN** the user taps the archive button of "Belanja Harian"
- **THEN** the app shows "Arsipkan Belanja Harian?" and "Tidak muncul lagi di pilihan. Catatan lama tetap memakai namanya."
- **AND** after a tap on "Arsipkan", the category panel does not have "Belanja Harian", and the detail of "Belanja dapur" still shows "Belanja Harian"

#### Scenario: Cancel
- **GIVEN** the app shows "Arsipkan Belanja Harian?"
- **WHEN** the user taps "Batal"
- **THEN** "Belanja Harian" stays active

#### Scenario: Change a record that has an archived category
- **GIVEN** the record "Belanja dapur" has the archived category "Belanja Harian"
- **WHEN** the user changes only the amount and taps "Simpan perubahan"
- **THEN** the app saves the change, and the record keeps the category "Belanja Harian"

#### Scenario: Archive "Biaya admin"
- **GIVEN** the user archived "Biaya admin"
- **WHEN** the user saves a transfer of Rp 50.000 with a fee of Rp 2.500
- **THEN** the fee has the category "Biaya admin", and the category panel of an expense does not have "Biaya admin"

### Requirement: Each list keeps one active category
The app SHALL refuse to archive the last active category of the expense list or of the income list, because a record needs a category.

#### Scenario: The last active income category
- **GIVEN** "Bonus", "Hadiah" and "Lainnya" of the income list are archived, and only "Gaji" is active
- **WHEN** the user taps the archive button of "Gaji"
- **THEN** the app explains that one category must stay active (text in work), and "Gaji" stays active

#### Scenario: The lists are separate
- **GIVEN** only "Gaji" is active in the income list, and the expense list has 9 active categories
- **WHEN** the user archives "Hiburan"
- **THEN** the app archives it, and "Pengeluaran" shows "8 aktif"

#### Scenario: Two archives, one after the other
- **GIVEN** only "Gaji" and "Bonus" are active in the income list
- **WHEN** the user archives "Bonus" and then tries to archive "Gaji"
- **THEN** the app archives "Bonus" and refuses "Gaji"

### Requirement: A user can activate an archived category
The page "Diarsipkan" SHALL show each archived category with a button to activate it (CAT-7). After the activation, the app SHALL show a message, and the category SHALL be in the category panel again.

#### Scenario: Activate a category
- **GIVEN** "Belanja Harian" is on the page "Diarsipkan"
- **WHEN** the user taps "Aktifkan Belanja Harian lagi"
- **THEN** the page "Kategori" shows "Belanja Harian aktif lagi" and "Bisa dipilih untuk catatan baru."
- **AND** the category panel has "Belanja Harian"

#### Scenario: No archived category
- **GIVEN** all categories are active
- **WHEN** the user opens "Diarsipkan"
- **THEN** the page shows "Belum ada kategori diarsipkan", "Kategori yang kamu arsipkan muncul di sini." and the button "Kembali ke Kategori"
