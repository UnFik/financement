# Spec Delta

## Purpose

Lets a user set one limit for each expense category in a period, and shows how much of the limit is used and how much is left.

## ADDED Requirements

### Requirement: A limit shows the used part and the amount that is left
For each category with a limit, the app SHALL show the used amount, the used percentage and the amount that is left (ANG-1). The used amount SHALL be the sum of the expenses of the category in the period minus its refunds. The left amount SHALL be the limit minus the used amount.

#### Scenario: The example of the PRD
- **GIVEN** "Makan & Minum" has a limit of Rp 1.000.000 in the current period and no expense
- **WHEN** the user saves an expense of Rp 250.000 in "Makan & Minum"
- **THEN** "Anggaran" shows "Makan & Minum" with 25% and "Sisa Rp 750.000"

#### Scenario: Another category does not count
- **GIVEN** "Makan & Minum" has a limit of Rp 1.000.000 and is used for Rp 250.000
- **WHEN** the user saves an expense of Rp 40.000 in "Transportasi" and an income of Rp 5.000.000 in "Gaji"
- **THEN** "Makan & Minum" still shows 25% and "Sisa Rp 750.000"

#### Scenario: A purchase with a credit card
- **GIVEN** "Belanja Harian" has a limit of Rp 1.800.000 and no expense
- **WHEN** the user saves an expense of Rp 300.000 from "Kartu pribadi" in "Belanja Harian", and then a transfer of Rp 300.000 from "Rekening Utama" to "Kartu pribadi"
- **THEN** "Belanja Harian" shows a used amount of Rp 300.000 and "Sisa Rp 1.500.000", because the payment of the card is a transfer

#### Scenario: An expense in the trash
- **GIVEN** "Makan & Minum" has a limit of Rp 1.000.000 and one expense of Rp 250.000
- **WHEN** the user deletes this expense, and then restores it from the trash
- **THEN** "Makan & Minum" shows 0% and "Sisa Rp 1.000.000", and then again 25% and "Sisa Rp 750.000"

### Requirement: A percentage is only for display
The app SHALL round the percentage to a whole number at the end of the calculation, and a value in the middle SHALL go away from zero (UANG-5). The app SHALL use the real amounts, and not the rounded percentage, to decide about 80%, 100% and the excess (UANG-7).

#### Scenario: Rounded percentages
- **GIVEN** "Makan & Minum" is used for Rp 2.680.000 of Rp 2.500.000, "Belanja Harian" for Rp 1.548.000 of Rp 1.800.000, "Transportasi" for Rp 860.000 of Rp 1.200.000 and "Hiburan" for Rp 420.000 of Rp 1.000.000
- **WHEN** the user opens "Anggaran"
- **THEN** the cards show 107%, 86%, 72% and 42%

#### Scenario: Almost 80%
- **GIVEN** "Hiburan" has a limit of Rp 1.000.000 and is used for Rp 799.999
- **WHEN** the user opens "Anggaran"
- **THEN** the card shows 80% and "Sisa Rp 200.001", and the app gives no 80% warning

#### Scenario: Almost 100%
- **GIVEN** "Hiburan" has a limit of Rp 1.000.000 and is used for Rp 999.999
- **WHEN** the user opens "Anggaran"
- **THEN** the card shows 100% and "Sisa Rp 1", without "Lebih", and the app gives no 100% warning

### Requirement: The summary shows all limits of the period
"Anggaran" SHALL show the period, "Sisa keseluruhan", the total used percentage and the total limit. The totals SHALL include only the categories that have a limit in this period (ANG-1). The page SHALL show one card for each of these categories.

#### Scenario: Four categories
- **GIVEN** the four categories of the scenario "Rounded percentages" have the only limits of the period 25 November to 24 December 2026
- **WHEN** the user opens "Anggaran"
- **THEN** the page shows "25 Nov – 24 Des", "Sisa keseluruhan" Rp 992.000, "Terpakai 85%" and the total limit Rp 6.500.000

#### Scenario: A category without a limit
- **GIVEN** the same limits, and an expense of Rp 200.000 in "Kesehatan", which has no limit
- **WHEN** the user opens "Anggaran"
- **THEN** "Sisa keseluruhan" is still Rp 992.000, and the page has no card for "Kesehatan"

#### Scenario: The total is over the limit
- **GIVEN** the only limits are Rp 500.000 for "Makan & Minum" with Rp 700.000 used, and Rp 100.000 for "Hiburan" with Rp 50.000 used
- **WHEN** the user opens "Anggaran"
- **THEN** the summary shows an excess of Rp 150.000 and 125%, with a sign in text and not a negative "Sisa"

### Requirement: An excess is clear and does not stop a record
The app SHALL save an expense that goes over a limit (ANG-4). The app SHALL show the excess with "Lebih", the amount, the real percentage and an exclamation mark, and not only with a colour (AKSES-1). The bar SHALL stop at its full width.

#### Scenario: Save an expense over the limit
- **GIVEN** "Makan & Minum" has a limit of Rp 2.500.000 and is used for Rp 2.480.000
- **WHEN** the user saves an expense of Rp 200.000 in "Makan & Minum"
- **THEN** the app saves the record without a question about the limit
- **AND** "Anggaran" shows "Makan & Minum" with "! 107%" and "Lebih Rp 180.000"

#### Scenario: Exactly at the limit
- **GIVEN** "Hiburan" has a limit of Rp 500.000 and is used for Rp 450.000
- **WHEN** the user saves an expense of Rp 50.000 in "Hiburan"
- **THEN** the card shows 100% and "Sisa Rp 0", and does not show "Lebih"

#### Scenario: The screen reader
- **GIVEN** the screen reader is active, and "Makan & Minum" is over the limit
- **WHEN** the user moves to the card of "Makan & Minum"
- **THEN** the screen reader says the category, 107%, "Lebih" and Rp 180.000 (AKSES-4)

### Requirement: A transfer and an adjustment do not use a budget
A transfer between wallets SHALL NOT change a used amount (ANG-5). Its fee is an expense in "Biaya admin" and SHALL count only there (CAT-4). An adjustment is not an expense and SHALL NOT change a used amount (PRD 4.4).

#### Scenario: A transfer with a fee
- **GIVEN** "Biaya admin" has a limit of Rp 50.000 and no expense, and "Makan & Minum" has a limit of Rp 1.000.000 and is used for Rp 250.000
- **WHEN** the user saves a transfer of Rp 500.000 with a fee of Rp 2.500
- **THEN** "Biaya admin" shows 5% and "Sisa Rp 47.500", and "Makan & Minum" still shows 25%

#### Scenario: A correction of a balance
- **GIVEN** the summary shows a used amount of Rp 5.508.000, and "Tunai" has Rp 1.450.000
- **WHEN** the user corrects "Tunai" to Rp 1.440.000
- **THEN** the used amount is still Rp 5.508.000

### Requirement: Each part of a split expense uses its own budget
The app SHALL add each part of a split expense to the budget of its category only (R-4.1). The balance of the wallet SHALL go down one time.

#### Scenario: The example of the PRD
- **GIVEN** "Tunai" has Rp 500.000, "Makan & Minum" has a limit of Rp 1.000.000, "Rumah" has a limit of Rp 300.000, and the two have no expense
- **WHEN** the user saves an expense of Rp 100.000 from "Tunai", with Rp 70.000 in "Makan & Minum" and Rp 30.000 in "Rumah"
- **THEN** "Makan & Minum" shows 7% and "Sisa Rp 930.000", and "Rumah" shows 10% and "Sisa Rp 270.000"
- **AND** "Tunai" has Rp 400.000

#### Scenario: Only one part has a limit
- **GIVEN** only "Makan & Minum" has a limit, of Rp 1.000.000, and it has no expense
- **WHEN** the user saves the same split expense
- **THEN** the summary shows a used amount of Rp 70.000

#### Scenario: Change the parts
- **GIVEN** the split expense of the first scenario is stored
- **WHEN** the user changes the parts to Rp 60.000 and Rp 40.000
- **THEN** "Makan & Minum" shows 6%, and "Rumah" shows 13% and "Sisa Rp 260.000"

### Requirement: A changed record updates the two budgets
When a change moves an expense to another category or to a date in another period, the app SHALL update the budget that the expense leaves and the budget that it goes to (ANG-6).

#### Scenario: Another category
- **GIVEN** "Makan & Minum" has a limit of Rp 1.000.000 with Rp 250.000 used, and "Hiburan" has a limit of Rp 500.000 with Rp 100.000 used
- **WHEN** the user moves an expense of Rp 50.000 from "Makan & Minum" to "Hiburan"
- **THEN** "Makan & Minum" shows 20% and "Sisa Rp 800.000", and "Hiburan" shows 30% and "Sisa Rp 350.000"

#### Scenario: Another period
- **GIVEN** the start day is 1, "Makan & Minum" has a limit of Rp 1.000.000 in November and in December, and is used for Rp 400.000 in November and Rp 250.000 in December
- **WHEN** the user changes the date of an expense of Rp 50.000 from 2 December to 30 November 2026
- **THEN** November shows 45% and "Sisa Rp 550.000", and December shows 20% and "Sisa Rp 800.000"

### Requirement: A user can add a limit
A user SHALL be able to add a limit with an active expense category and an amount above zero (ANG-1). The user SHALL be able to select the current period or the next one. The app SHALL NOT offer an income category. A saved limit SHALL NOT change a record or a balance.

#### Scenario: Add a limit
- **GIVEN** "Hiburan" has no limit in the current period and is used for Rp 420.000
- **WHEN** the user opens "Tambah batas", selects "Hiburan", types Rp 1.000.000 and taps "Simpan batas"
- **THEN** "Anggaran" shows "Hiburan" with 42% and "Sisa Rp 580.000", and "Saldo pribadi" does not change

#### Scenario: No amount or no category
- **WHEN** the user taps "Simpan batas" with an amount of Rp 0 or without a category
- **THEN** the app saves no limit and shows at the field "! Isi batas dengan angka lebih dari 0." or "! Pilih kategori."

#### Scenario: Prepare the next period
- **GIVEN** today is 21 December 2026, and the current period is 25 November to 24 December
- **WHEN** the user opens the period "25 Des – 24 Jan" and adds a limit of Rp 1.500.000 for "Makan & Minum"
- **THEN** this period shows "Sisa keseluruhan" Rp 1.500.000 and "Terpakai 0%"
- **AND** the limit of "Makan & Minum" in the current period does not change

#### Scenario: Two fast taps
- **WHEN** the user taps "Simpan batas" two times quickly
- **THEN** the category has one limit

### Requirement: A category has one limit in one period
The app SHALL keep one limit at most for a category in one period (ANG-9). When the user selects a category that already has a limit in the period, the app SHALL open "Ubah batas" with its limit and its use.

#### Scenario: Add a second limit
- **GIVEN** "Makan & Minum" has a limit of Rp 2.500.000 and is used for Rp 2.680.000
- **WHEN** the user opens "Tambah batas" and selects "Makan & Minum"
- **THEN** "Ubah batas" opens with Rp 2.500.000, "! Sudah terpakai 107%", "Rp 2.680.000 periode ini", "Lebih Rp 180.000" and "Makan & Minum sudah punya batas. Kamu mengubah batas itu."
- **AND** the category still has one limit

### Requirement: A user can delete a limit
"Ubah batas" SHALL have "Hapus batas" for the current and the next period, with a confirmation (ANG-12, owner decision 147). The deletion SHALL change no record, no balance and no other limit. A past period SHALL NOT offer it. The app SHALL keep the deletion in the history of the limit.

#### Scenario: Delete a wrong limit
- **GIVEN** the current period has limits of Rp 1.000.000 for "Hiburan" with Rp 420.000 used and Rp 500.000 for "Rumah" with Rp 100.000 used
- **WHEN** the user opens "Ubah batas" of "Hiburan", taps "Hapus batas" and confirms
- **THEN** "Anggaran" shows only "Rumah", with a total limit of Rp 500.000 and "Sisa keseluruhan" Rp 400.000
- **AND** the records of "Hiburan" and "Saldo pribadi" do not change

#### Scenario: Cancel the deletion
- **WHEN** the user taps "Hapus batas" and then "Batal"
- **THEN** the limit does not change

#### Scenario: Delete the only limit
- **GIVEN** "Hiburan" has the only limit of the current period
- **WHEN** the user deletes it
- **THEN** "Anggaran" shows "Belum ada batas", and Beranda does not show "Hiburan" in "Perlu ditindak"

#### Scenario: Delete a limit after a move
- **GIVEN** a move changed "Makan & Minum" from Rp 2.500.000 to Rp 2.680.000 and "Hiburan" from Rp 1.000.000 to Rp 820.000
- **WHEN** the user deletes the limit of "Hiburan"
- **THEN** "Makan & Minum" still has Rp 2.680.000, and a copy to the next period has Rp 2.500.000 for "Makan & Minum" and no limit for "Hiburan"

#### Scenario: Add the limit again
- **GIVEN** "Hiburan" gave its 80% warning in this period, and the user deleted its limit
- **WHEN** the user adds a limit of Rp 1.000.000 for "Hiburan" again with Rp 850.000 used
- **THEN** "Hiburan" has one limit with 85%, and the app shows no second 80% warning

#### Scenario: A past period
- **WHEN** the user opens a category of a past period
- **THEN** the page does not show "Hapus batas"

### Requirement: A changed limit does not change a past period
A user SHALL be able to change a limit of the current period and of the next one. The app SHALL NOT change the limit of another period (ANG-7). A past period SHALL show its own limit, and the app SHALL NOT let the user change it.

#### Scenario: Change the limit of this month
- **GIVEN** the start day is 1, and "Makan & Minum" has a limit of Rp 2.000.000 with Rp 1.500.000 used in November, and a limit of Rp 2.000.000 with Rp 1.000.000 used in December
- **WHEN** in December the user changes the limit to Rp 2.500.000
- **THEN** December shows 40% and "Sisa Rp 1.500.000", and November still shows 75% and "Sisa Rp 500.000"

#### Scenario: Look at a past period
- **GIVEN** the current period is 25 November to 24 December 2026
- **WHEN** the user taps the arrow to the period before
- **THEN** the page shows "25 Okt – 24 Nov" with the limits and the use of that period, and without a button to add, change, copy or move a limit
- **AND** the arrows go to one period after the current period at most

### Requirement: A new period starts without the money that was left
The app SHALL NOT add the amount that was left to the next period (PRD 2.2, initial rule). A new period SHALL have no limit until the user copies or adds one (PRD 2.2, main flow 4).

#### Scenario: The next period
- **GIVEN** "Hiburan" had a limit of Rp 1.000.000 with "Sisa Rp 580.000" in the period that ends on 24 December 2026
- **WHEN** the user opens "Anggaran" on 25 December 2026 and copies the limits
- **THEN** "Hiburan" has a limit of Rp 1.000.000 and "Sisa Rp 1.000.000", and not Rp 1.580.000

### Requirement: A user can copy the limits of the period before
For the current or the next period, "Salin dari bulan lalu" SHALL show the limits of the period directly before, the two periods and a confirmation (ANG-7, PRD 2.2). The copy SHALL use the limits from before a move (ANG-10). It SHALL NOT change a limit that the new period already has, and SHALL leave out an archived category.

#### Scenario: Copy four limits
- **GIVEN** the period 25 October to 24 November 2026 has Rp 2.500.000 for "Makan & Minum", Rp 1.800.000 for "Belanja Harian", Rp 1.200.000 for "Transportasi" and Rp 1.000.000 for "Hiburan", and the current period has no limit
- **WHEN** the user taps "Salin dari bulan lalu"
- **THEN** the panel shows "Salin batas dari bulan lalu?", "Riwayat bulan lalu tetap sama.", "Dari" "25 Okt – 24 Nov", "Ke" "25 Nov – 24 Des" and the four limits
- **AND** after "Salin batas", the total limit of the current period is Rp 6.500.000, and the period before did not change

#### Scenario: Copy after a move
- **GIVEN** in the current period, a move changed "Makan & Minum" from Rp 2.500.000 to Rp 2.680.000 and "Hiburan" from Rp 1.000.000 to Rp 820.000
- **WHEN** the user copies the limits to the next period
- **THEN** the next period has Rp 2.500.000 for "Makan & Minum" and Rp 1.000.000 for "Hiburan"

#### Scenario: One limit is already there
- **GIVEN** the current period has a limit of Rp 3.000.000 for "Makan & Minum", and the period before has the four limits
- **WHEN** the user opens the panel and taps "Salin batas"
- **THEN** the panel lists only the three other categories, and "Makan & Minum" keeps Rp 3.000.000

#### Scenario: Cancel
- **WHEN** the user taps "Batal"
- **THEN** no limit changes

#### Scenario: Nothing to copy
- **GIVEN** the period before has no limit
- **WHEN** the user opens "Tambah batas"
- **THEN** the page does not show "Salin dari bulan lalu"

### Requirement: An empty page explains one next step
Without a limit in the current period, "Anggaran" SHALL show "Belum ada batas", "Pilih kategori untuk bulan ini." and "Atur batas" (UMUM-3). It SHALL show no sample data. The user SHALL be able to record without a limit (UMUM-2).

#### Scenario: Open the page the first time
- **GIVEN** the user has records and no limit
- **WHEN** the user opens "Anggaran" and taps "Atur batas"
- **THEN** "Tambah batas" opens without an amount and without a category
- **AND** "Anggaran" showed no percentage, no amount and no card

#### Scenario: The page of stage 3 has no bill
- **GIVEN** the user has limits
- **WHEN** the user opens "Anggaran" and scrolls to its end
- **THEN** the page does not show "Dari tagihan", a due date, "Belum dibayar" or an installment

### Requirement: The page of a category shows the records that use its budget
A tap on a card SHALL open the page of the category with its limit, its use and its records of the period by day. The sum of these records SHALL be the used amount. A split expense SHALL show only the part of this category (ANG-1, R-4.1).

#### Scenario: A category over its limit
- **GIVEN** "Makan & Minum" is used for Rp 2.680.000 of Rp 2.500.000
- **WHEN** the user taps its card
- **THEN** the page shows "! Melebihi batas · 107%", "Lebih Rp 180.000", "Terpakai Rp 2.680.000 dari Rp 2.500.000", "Ubah batas" and records with a sum of Rp 2.680.000

#### Scenario: Split, refund and transfer
- **GIVEN** the period has an expense of Rp 200.000 in "Rumah", a split expense of Rp 100.000 with Rp 30.000 in "Rumah", a refund of Rp 50.000 in "Rumah" and a transfer of Rp 500.000
- **WHEN** the user opens the page of "Rumah"
- **THEN** the rows show −Rp 200.000, −Rp 30.000 and +Rp 50.000, and the used amount is Rp 180.000
- **AND** the page does not show the transfer

### Requirement: An archived category keeps its limit in the period
When the user archives a category that has a limit, the limit and the use of this category SHALL stay in the current period and in past periods (CAT-7). The app SHALL NOT offer the category in "Tambah batas".

#### Scenario: Archive a category with a limit
- **GIVEN** "Hiburan" has a limit of Rp 1.000.000 and is used for Rp 420.000
- **WHEN** the user archives "Hiburan"
- **THEN** "Anggaran" still shows "Hiburan" with 42% and a text that it is archived (text in work), and the total limit does not change
- **AND** in the next period, "Salin dari bulan lalu" does not list "Hiburan"

### Requirement: The budget pages obey the rules for access
The pages of the budget SHALL stay complete with text of 200% (AKSES-3), and each bar SHALL have its percentage and amounts in text (AKSES-1). A saved, copied or moved limit SHALL be spoken by the screen reader (AKSES-4).

#### Scenario: Large text
- **GIVEN** the phone uses text of 200%
- **WHEN** the user opens "Anggaran", a category, "Tambah batas", the copy panel and the move panel
- **THEN** each name, amount, percentage and button is complete and can be used

#### Scenario: Save with the screen reader
- **GIVEN** the screen reader is active
- **WHEN** the user saves a limit of Rp 1.000.000 for "Hiburan"
- **THEN** the screen reader says that the limit is saved
