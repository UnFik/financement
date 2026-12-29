# Spec Delta

## Purpose

Lets a user cover the excess of one category with a part of the limit of another category, for one period only.

## ADDED Requirements

### Requirement: A user can cover an excess from another category
When a category is over its limit, "Anggaran" SHALL have a button that moves exactly the excess from the limit of another category (ANG-10). The app SHALL ask for a confirmation. The move SHALL change only the two limits of the current period. The total limit, the balances and the records SHALL stay the same.

#### Scenario: Move from "Hiburan"
- **GIVEN** "Makan & Minum" has a limit of Rp 2.500.000 with Rp 2.680.000 used, and "Hiburan" has a limit of Rp 1.000.000 with Rp 420.000 used
- **WHEN** the user taps "Tutup Rp 180.000 dari Hiburan" and then "Pindahkan Rp 180.000"
- **THEN** "Makan & Minum" has a limit of Rp 2.680.000, 100% and "Sisa Rp 0", without "Lebih"
- **AND** "Hiburan" has a limit of Rp 820.000, 51% and "Sisa Rp 400.000"
- **AND** the total limit is still Rp 6.500.000, and "Saldo pribadi" and all records are the same

#### Scenario: Cancel
- **GIVEN** the panel "Pindah batas" is open
- **WHEN** the user taps "Batal", the area above the panel or the back button
- **THEN** no limit changes

#### Scenario: Two fast taps
- **WHEN** the user taps "Pindahkan Rp 180.000" two times quickly
- **THEN** the app moves Rp 180.000 one time

#### Scenario: The storage fails
- **GIVEN** a test makes the second of the two limit changes fail
- **WHEN** the user confirms the move
- **THEN** the two limits are the same as before, and the app shows an error

### Requirement: The panel shows the result before the confirmation
The panel SHALL show the amount, the period and the text that the total limit and the balances do not change (ANG-10). For the two categories it SHALL show the limit before and after, and the new percentage. For the source it SHALL also show the amount that will be left.

#### Scenario: The source "Transportasi"
- **GIVEN** "Transportasi" has a limit of Rp 1.200.000 with Rp 860.000 used, and the panel of the excess of Rp 180.000 is open
- **WHEN** the user selects "Transportasi"
- **THEN** the panel shows "Rp 180.000, hanya periode 25 Nov – 24 Des" and "Total batas dan saldo dompet tidak berubah."
- **AND** it shows "Makan & Minum" from Rp 2.500.000 to Rp 2.680.000 with "Jadi 100%"
- **AND** it shows "Transportasi" from Rp 1.200.000 to Rp 1.020.000 with "Terpakai 84% · Sisa Rp 160.000"

#### Scenario: The source "Belanja Harian"
- **GIVEN** "Belanja Harian" has a limit of Rp 1.800.000 with Rp 1.548.000 used, and the same panel is open
- **WHEN** the user selects "Belanja Harian"
- **THEN** the panel shows Rp 1.620.000 as its new limit, with 96% and Rp 72.000 left

### Requirement: Only a category with sufficient money left can be the source
The user SHALL be able to select a different source. The app SHALL offer only a category whose left amount and whose limit are each equal to or more than the excess (ANG-10). Thus no limit goes below Rp 0. The app SHALL first select the category with the largest left amount. When more than one category is over its limit, the button SHALL cover the largest excess that has a source. When no excess has a source, the app SHALL NOT show the button.

#### Scenario: The list of sources
- **GIVEN** the excess is Rp 180.000, and the left amounts are Rp 580.000 for "Hiburan", Rp 340.000 for "Transportasi", Rp 252.000 for "Belanja Harian" and Rp 179.999 for "Rumah"
- **WHEN** the user opens the panel
- **THEN** "Hiburan" is selected, "Transportasi" and "Belanja Harian" can be selected, and "Rumah" cannot be selected

#### Scenario: Exactly sufficient
- **GIVEN** the excess is Rp 180.000, and "Rumah" has a limit of Rp 300.000 with Rp 120.000 used
- **WHEN** the user selects "Rumah" and confirms
- **THEN** "Rumah" has a limit of Rp 120.000, 100% and "Sisa Rp 0"

#### Scenario: A source without use
- **GIVEN** the excess is Rp 180.000, and "Hadiah keluarga" has a limit of Rp 180.000 and no expense
- **WHEN** the user moves the limit of "Hadiah keluarga"
- **THEN** its limit is Rp 0, and the card shows 0% and "Sisa Rp 0", without an error
- **AND** a later expense of Rp 10.000 shows "Lebih Rp 10.000", the exclamation mark and no percentage

#### Scenario: No category has sufficient money left
- **GIVEN** the excess is Rp 180.000, and the largest left amount is Rp 100.000
- **WHEN** the user opens "Anggaran"
- **THEN** the page shows "Lebih Rp 180.000" and no button to cover it

#### Scenario: Two categories are over the limit
- **GIVEN** "Makan & Minum" is over by Rp 180.000, "Belanja Harian" is over by Rp 50.000, and "Hiburan" has Rp 580.000 left
- **WHEN** the user covers the excess of "Makan & Minum" from "Hiburan"
- **THEN** the button covered the largest excess first, and the page now offers to cover Rp 50.000 of "Belanja Harian" from "Hiburan", which has Rp 400.000 left

#### Scenario: A refund makes the left amount larger than the limit
- **GIVEN** the excess is Rp 180.000, and "Belanja Harian" has a limit of Rp 100.000, no expense and a refund of Rp 200.000, so that Rp 300.000 is left
- **WHEN** the user opens the panel
- **THEN** "Belanja Harian" cannot be selected, because its limit would be less than Rp 0

#### Scenario: Only the smaller excess has a source
- **GIVEN** "Makan & Minum" is over by Rp 180.000, "Belanja Harian" is over by Rp 50.000, and only "Hiburan" has money left, Rp 100.000 of its limit of Rp 1.000.000
- **WHEN** the user opens "Anggaran"
- **THEN** the button covers Rp 50.000 of "Belanja Harian" from "Hiburan", and "Makan & Minum" still shows "Lebih Rp 180.000"

### Requirement: The page tells the source of a move
After a move, "Anggaran", the page of the category and "Ubah batas" SHALL use the new limits. "Anggaran" SHALL show one line for each move of the period, with the amount, the source and "hanya periode ini" (ANG-10).

#### Scenario: After the move
- **WHEN** the user moved Rp 180.000 from "Hiburan" to "Makan & Minum"
- **THEN** "Anggaran" shows "Rp 180.000 dari Hiburan, hanya periode ini."
- **AND** "Ubah batas" of "Makan & Minum" shows Rp 2.680.000, "Sudah terpakai 100%" and "Sisa Rp 0"

#### Scenario: A new expense after the move
- **GIVEN** "Makan & Minum" is at Rp 2.680.000 of Rp 2.680.000, and "Hiburan" has Rp 400.000 left
- **WHEN** the user saves an expense of Rp 20.000 in "Makan & Minum"
- **THEN** the page shows "Lebih Rp 20.000", and the user can cover it from "Hiburan"
- **AND** after this second move the limits are Rp 2.700.000 and Rp 800.000
- **AND** "Anggaran" shows two lines, "Rp 180.000 dari Hiburan, hanya periode ini." and "Rp 20.000 dari Hiburan, hanya periode ini."

### Requirement: A limit from before a move stays known
The app SHALL keep the limit that the user typed apart from the moved amounts, so that a copy can use it (ANG-10). When the user types a new limit after a move, this new limit SHALL be the one for the copy.

#### Scenario: Type a limit after the move
- **GIVEN** a move changed "Makan & Minum" from Rp 2.500.000 to Rp 2.680.000 and "Hiburan" from Rp 1.000.000 to Rp 820.000
- **WHEN** the user changes "Makan & Minum" to Rp 3.000.000, and copies the limits in the next period
- **THEN** in the current period "Makan & Minum" has Rp 3.000.000 and "Hiburan" still has Rp 820.000
- **AND** the next period has Rp 3.000.000 for "Makan & Minum" and Rp 1.000.000 for "Hiburan"
