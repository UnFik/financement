# Spec Delta

## Purpose

Lets a user record money that came back for an expense, so that the budget goes down in the same category and the money is not income.

## ADDED Requirements

### Requirement: A user can record a refund from an expense
"Detail transaksi" of an expense SHALL have "Catat pengembalian dana" with an amount and a date (ANG-8, owner decision 131). The refund SHALL go to the wallet of the expense and SHALL have the category of the expense. A transfer, its fee, an income and an adjustment SHALL NOT have this entrance.

#### Scenario: A full example
- **GIVEN** "Tunai" has Rp 400.000 after the expense "Sepatu" of Rp 300.000 in "Belanja Harian", and "Belanja Harian" is used for Rp 1.548.000 of Rp 1.800.000
- **WHEN** the user opens "Sepatu", taps "Catat pengembalian dana", types Rp 100.000 with the date of today and saves
- **THEN** "Tunai" has Rp 500.000, and "Belanja Harian" is used for Rp 1.448.000, with 80% and "Sisa Rp 352.000"
- **AND** the expense "Sepatu" still shows −Rp 300.000, and its detail shows the refund of Rp 100.000 with its date

#### Scenario: The entrance is only on an expense
- **WHEN** the user opens the detail of a transfer with a fee, an income and an adjustment
- **THEN** no page shows "Catat pengembalian dana"

#### Scenario: A credit card
- **GIVEN** "Kartu pribadi" has an owed amount of Rp 500.000, which includes an expense of Rp 200.000 in "Hiburan"
- **WHEN** the user records a refund of Rp 200.000 for this expense
- **THEN** the owed amount is Rp 300.000, and the used amount of "Hiburan" goes down by Rp 200.000

#### Scenario: An archived wallet or category
- **GIVEN** the wallet or the category of the expense is archived
- **WHEN** the user records a refund of Rp 50.000
- **THEN** the app saves it with the same wallet and category
- **AND** an archived wallet that gets a balance becomes active and the app tells this, as for a restore

### Requirement: A refund is not income
A refund SHALL NOT be in "Masuk" (ANG-8). "Keluar" of its period SHALL go down by the refund. The balance of the wallet SHALL go up. "Transaksi" SHALL show the refund as its own row with a plus sign and a text that is not "Pemasukan". The total of a day SHALL still count only expenses (owner decision 64).

#### Scenario: The totals of the month
- **GIVEN** December has an income of Rp 5.000.000 and expenses of Rp 800.000
- **WHEN** the user records a refund of Rp 100.000 for an expense of December
- **THEN** Beranda shows "Masuk" Rp 5.000.000 and "Keluar" Rp 700.000

#### Scenario: The row and the total of the day
- **GIVEN** 21 December has an expense of Rp 50.000 and a refund of Rp 100.000
- **WHEN** the user opens "Transaksi"
- **THEN** the day shows the row of the refund with +Rp 100.000 and the total −Rp 50.000

#### Scenario: The total of a filter
- **GIVEN** the current month has one expense of Rp 800.000 in "Hiburan" and one refund of Rp 100.000 for it
- **WHEN** the user opens "Transaksi" and selects "Hiburan"
- **THEN** the page shows "2 transaksi" with −Rp 700.000, the same amount as "Keluar" on Beranda

### Requirement: A refund counts in the period of its own date
A refund SHALL reduce the budget of the period of the refund date, and not of the date of the expense (ANG-8, LAP-7). The date SHALL NOT be before the date of the expense and SHALL NOT be after today (TGL-1, owner decision 57).

#### Scenario: A refund in the next month
- **GIVEN** the start day is 1, "Belanja Harian" has a limit of Rp 1.000.000 in the two months, and is used for Rp 600.000 in November and Rp 500.000 in December 2026
- **WHEN** the user records on 5 December a refund of Rp 200.000 for an expense of 20 November
- **THEN** December has Rp 300.000 used, 30% and "Sisa Rp 700.000"
- **AND** November still has Rp 600.000 used, 60% and "Sisa Rp 400.000"

#### Scenario: A wrong date
- **GIVEN** the expense is on 20 November 2026, and today is 5 December 2026
- **WHEN** the user opens the selection of the date
- **THEN** 19 November and 6 December cannot be selected

### Requirement: The refunds are not more than the expense
The sum of all refunds of one expense SHALL NOT be more than the amount of the expense (ANG-8). The form SHALL show how much can still come back. A refund SHALL be more than Rp 0.

#### Scenario: Two refunds
- **GIVEN** an expense of Rp 300.000 has a refund of Rp 100.000
- **WHEN** the user types Rp 200.001 and then Rp 200.000
- **THEN** the app refuses Rp 200.001 and shows "Paling banyak Rp 200.000. Rp 100.000 sudah kembali.", and it saves Rp 200.000

#### Scenario: Nothing is left
- **GIVEN** the refunds of an expense of Rp 300.000 have a sum of Rp 300.000
- **WHEN** the user opens the detail of the expense
- **THEN** the page shows "Semua dana belanja ini sudah kembali." and does not offer a new refund

#### Scenario: Make the expense smaller
- **GIVEN** an expense of Rp 300.000 has a refund of Rp 100.000
- **WHEN** the user changes the amount of the expense to Rp 90.000
- **THEN** the app does not save the change and shows "Rp 100.000 sudah kembali. Isi paling sedikit Rp 100.000."

### Requirement: A refund follows its expense
When the user changes the category or the wallet of an expense, its refunds SHALL get the same category or wallet (ANG-6, ANG-8). The app SHALL NOT let the date of the expense go after the date of a refund.

#### Scenario: Another category
- **GIVEN** an expense of Rp 300.000 in "Belanja Harian" has a refund of Rp 100.000 in the same period, "Belanja Harian" is used for Rp 500.000, and "Hiburan" for Rp 50.000
- **WHEN** the user moves the expense to "Hiburan"
- **THEN** "Belanja Harian" is used for Rp 300.000, and "Hiburan" for Rp 250.000

#### Scenario: A later date
- **GIVEN** an expense of 10 December has a refund of 12 December 2026
- **WHEN** the user changes the date of the expense to 13 December
- **THEN** the app does not save the change and shows "Dana kembali 12 Des. Pilih paling lambat 12 Des."

### Requirement: A user can change and delete a refund
A user SHALL be able to change the amount and the date of a refund, to delete it and to restore it (CAT-6). When the user deletes an expense, its refunds SHALL go to the trash with it, and the confirmation SHALL tell this. A restore SHALL bring them back together (as owner decision 61 for a fee).

#### Scenario: Delete a refund
- **GIVEN** "Belanja Harian" is used for Rp 1.448.000 after a refund of Rp 100.000, and "Tunai" has Rp 500.000
- **WHEN** the user deletes the refund and then restores it
- **THEN** the used amount is Rp 1.548.000 and "Tunai" has Rp 400.000, and then they are Rp 1.448.000 and Rp 500.000 again

#### Scenario: Delete the expense
- **GIVEN** an expense of Rp 300.000 has a refund of Rp 100.000, and "Tunai" has Rp 500.000
- **WHEN** the user deletes the expense and then restores it
- **THEN** "Tunai" has Rp 700.000 after the deletion and Rp 500.000 after the restore, and the refund is there one time

#### Scenario: A restore that is too much
- **GIVEN** an expense of Rp 300.000 has a refund of Rp 200.000 in the trash and an active refund of Rp 150.000
- **WHEN** the user restores the refund of Rp 200.000
- **THEN** the app does not restore it and shows that "hanya Rp 150.000 yang masih bisa kembali" for this expense

### Requirement: The user selects the category of a refund for a split expense
For a split expense, the user SHALL select the part that the refund is for (ANG-8, R-4.1). The refund SHALL reduce only the budget of this part. The sum of the refunds of a part SHALL NOT be more than the part.

#### Scenario: A refund for one part
- **GIVEN** a split expense of Rp 100.000 has Rp 70.000 in "Makan & Minum" and Rp 30.000 in "Rumah", and the two categories have no other expense
- **WHEN** the user records a refund of Rp 20.000 and selects "Rumah"
- **THEN** "Rumah" is used for Rp 10.000, "Makan & Minum" for Rp 70.000, and the balance goes up by Rp 20.000

#### Scenario: More than the part
- **GIVEN** the same expense without a refund
- **WHEN** the user selects "Rumah" and types Rp 40.000
- **THEN** the app refuses it and shows "Paling banyak Rp 30.000 untuk Rumah."

#### Scenario: Change the parts after a refund
- **GIVEN** the part "Rumah" of Rp 30.000 has a refund of Rp 20.000
- **WHEN** the user makes this part Rp 10.000
- **THEN** the app does not save the change and shows "Rp 20.000 sudah kembali untuk Rumah. Isi paling sedikit Rp 20.000."
- **AND** when the user removes this part, the app does not save the change and shows "Rumah tidak bisa dihapus. Rp 20.000 sudah kembali untuk Rumah."

#### Scenario: Split an expense that has a refund
- **GIVEN** an expense of Rp 100.000 in "Belanja Harian" without parts has a refund of Rp 40.000
- **WHEN** the user divides the expense into "Belanja Harian" Rp 30.000 and "Rumah" Rp 70.000
- **THEN** the app does not save the change, because the part "Belanja Harian" is smaller than its refund, and shows "Rp 40.000 sudah kembali untuk Belanja Harian. Isi paling sedikit Rp 40.000."
- **AND** the app saves "Belanja Harian" Rp 40.000 and "Rumah" Rp 60.000, and the refund is for the part "Belanja Harian"

#### Scenario: Change the category of a part that has a refund
- **GIVEN** the part "Rumah" of Rp 30.000 has a refund of Rp 20.000
- **WHEN** the user changes the category of this part to "Hiburan"
- **THEN** the app does not save the change and shows "Kategori Rumah tidak bisa diganti. Rp 20.000 sudah kembali untuk Rumah."

### Requirement: A refund can be more than the use of the period
When the refunds of a category in a period are more than its expenses, the app SHALL keep the real sum (ANG-8). The app SHALL show 0% and an empty bar, SHALL show the amount that came back in text, and SHALL show the limit minus the real sum as the left amount.

#### Scenario: Only a refund in the period
- **GIVEN** "Belanja Harian" has a limit of Rp 500.000 in December and no expense in December
- **WHEN** the user records in December a refund of Rp 200.000 for an expense of November
- **THEN** the card shows 0%, "Rp 200.000 kembali" and "Sisa Rp 700.000"

#### Scenario: An expense after it
- **GIVEN** the same card
- **WHEN** the user saves an expense of Rp 300.000 in "Belanja Harian" in December
- **THEN** the used amount is Rp 100.000, with 20% and "Sisa Rp 400.000"
