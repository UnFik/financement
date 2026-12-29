# Spec Delta

## Purpose

Tells the user one time when a category comes near its limit or reaches it, and keeps the category visible on Beranda.

## ADDED Requirements

### Requirement: Each threshold gives one warning in a period
The app SHALL give a warning in the app when the used amount becomes equal to or more than 80% and 100% of the limit (ANG-2). Each threshold SHALL give one warning at most for a category in a period. The warning SHALL show the category, the percentage and the amount that is left or over.

#### Scenario: Reach 80%
- **GIVEN** "Hiburan" has a limit of Rp 1.000.000 and is used for Rp 750.000
- **WHEN** the user saves an expense of Rp 50.000 in "Hiburan"
- **THEN** the app shows one warning for "Hiburan" with 80% and "Sisa Rp 200.000"

#### Scenario: More expenses after 80%
- **GIVEN** "Hiburan" gave its 80% warning at Rp 800.000 of Rp 1.000.000
- **WHEN** the user saves expenses of Rp 30.000 and Rp 40.000 in "Hiburan"
- **THEN** the app shows no new warning

#### Scenario: Reach 100% later
- **GIVEN** "Hiburan" gave its 80% warning and is used for Rp 870.000 of Rp 1.000.000
- **WHEN** the user saves an expense of Rp 130.000 in "Hiburan"
- **THEN** the app shows one warning with 100% and "Sisa Rp 0"

#### Scenario: Go below 80% and reach it again
- **GIVEN** "Hiburan" gave its 80% warning at Rp 800.000 of Rp 1.000.000
- **WHEN** the user deletes an expense of Rp 100.000 and then saves an expense of Rp 100.000
- **THEN** the app shows no second 80% warning in this period

#### Scenario: A new period
- **GIVEN** "Hiburan" gave the two warnings in the period that ends on 24 December 2026, and the next period has a limit of Rp 1.000.000
- **WHEN** the use in the next period reaches Rp 800.000
- **THEN** the app shows the 80% warning of the new period

#### Scenario: Two categories in one split expense
- **GIVEN** "Makan & Minum" is used for Rp 750.000 of Rp 1.000.000, and "Rumah" for Rp 220.000 of Rp 300.000
- **WHEN** the user saves a split expense of Rp 100.000 with Rp 70.000 in "Makan & Minum" and Rp 30.000 in "Rumah"
- **THEN** the app tells about the two categories: 82% for "Makan & Minum" and 83% for "Rumah"

### Requirement: One record that passes two thresholds gives one warning
When one change passes 80% and 100% at the same time, the app SHALL give only the 100% warning (ANG-3). The 80% warning SHALL NOT come later in this period.

#### Scenario: Jump over the two thresholds
- **GIVEN** "Makan & Minum" has a limit of Rp 1.000.000 and is used for Rp 700.000
- **WHEN** the user saves an expense of Rp 350.000 in "Makan & Minum"
- **THEN** the app shows one warning with 105% and "Lebih Rp 50.000", and no 80% warning
- **AND** the page of the warning shows "Mencapai 80%" with "Terlewati transaksi yang sama" and "Tidak ditampilkan"

#### Scenario: Back between the two thresholds
- **GIVEN** the same category gave only the 100% warning
- **WHEN** the user deletes an expense of Rp 200.000, so that the use is Rp 850.000, and then saves an expense of Rp 10.000
- **THEN** the app shows no warning

### Requirement: A lower limit gives no 80% warning
When the use passes 80% only because the user moved, lowered, added or copied a limit, the app SHALL NOT give the 80% warning (ANG-11). Later records of the category in this period SHALL NOT give it. The category SHALL stay in "Perlu ditindak". The 100% warning SHALL still apply.

#### Scenario: Move a limit
- **GIVEN** "Transportasi" is used for Rp 860.000 of Rp 1.200.000
- **WHEN** a move lowers its limit to Rp 1.020.000
- **THEN** the use goes from 72% to 84%, and the app shows no warning
- **AND** Beranda shows "Transportasi" in "Perlu ditindak" with "84% terpakai"
- **AND** the page of the warning shows "Mencapai 80%" with "Batasnya dipindah" and "Tidak ditampilkan", and "Mencapai 100%" with "Menunggu"

#### Scenario: A later record
- **GIVEN** "Transportasi" is at Rp 860.000 of Rp 1.020.000 after the move
- **WHEN** the user saves an expense of Rp 40.000 in "Transportasi"
- **THEN** the card shows 88%, and the app shows no 80% warning

#### Scenario: Reach 100% after the move
- **GIVEN** "Transportasi" is at Rp 900.000 of Rp 1.020.000 after the move
- **WHEN** the user saves an expense of Rp 120.000 in "Transportasi"
- **THEN** the app shows the 100% warning one time

#### Scenario: Lower the limit below the use
- **GIVEN** "Transportasi" is used for Rp 860.000 of Rp 1.200.000
- **WHEN** the user changes its limit to Rp 800.000
- **THEN** the app gives one 100% warning with 108% and "Lebih Rp 60.000", and no 80% warning

#### Scenario: Lower the limit and raise it again
- **GIVEN** the user lowered the limit of "Transportasi" to Rp 1.020.000 with Rp 860.000 used, and then raised it to Rp 1.200.000
- **WHEN** the user saves an expense of Rp 100.000 in "Transportasi"
- **THEN** the card shows 80%, and the app shows no 80% warning in this period

### Requirement: A changed record can give a warning
A change of the amount, category or date of an expense, a restore from the trash and a deleted refund SHALL obey the same rule as a new expense (ANG-2, ANG-6). A record in a past period SHALL give no warning.

#### Scenario: Move an expense to another category
- **GIVEN** "Hiburan" is used for Rp 780.000 of Rp 1.000.000
- **WHEN** the user moves an expense of Rp 50.000 from "Makan & Minum" to "Hiburan"
- **THEN** the app shows the 80% warning of "Hiburan" with 83%

#### Scenario: An expense in a past period
- **GIVEN** the current period is 25 November to 24 December 2026, and "Hiburan" was at Rp 780.000 of Rp 1.000.000 in the period before
- **WHEN** the user saves an expense of Rp 50.000 with the date 20 November 2026
- **THEN** the past period shows 83%, and the app shows no warning

### Requirement: A warning stays in the app
The warnings SHALL show only in the app (PRD section 3, stage 3). The app SHALL NOT ask for the permission for notifications and SHALL NOT send a notification of the phone. A warning SHALL NOT stop the user from saving the next record (ANG-4).

#### Scenario: The first warning
- **GIVEN** a new app without the permission for notifications
- **WHEN** an expense gives the 80% warning
- **THEN** the app shows the warning after the save, without a question about a permission, and the record is saved
- **AND** the user can close the warning with "Tutup" or open the category with "Lihat kategori"

### Requirement: "Perlu ditindak" shows the budgets that need attention
Beranda SHALL show each category at 80% or more of its limit in "Perlu ditindak" (UMUM-1, ANG-11). Categories at 100% or more SHALL come first, and a higher percentage SHALL come before a lower one. The number SHALL be the number of rows. Without a row, Beranda SHALL NOT show the section (UMUM-3).

#### Scenario: Two categories
- **GIVEN** the four categories have the use 107%, 86%, 72% and 42%
- **WHEN** the user opens Beranda
- **THEN** "Perlu ditindak" shows the number 2, "Makan & Minum" with "Lebih Rp 180.000" and "! 107% terpakai", and then "Belanja Harian" with "Sisa Rp 252.000" and "86% terpakai"

#### Scenario: After the move from "Transportasi"
- **GIVEN** the user covered the excess of Rp 180.000 from "Transportasi"
- **WHEN** the user opens Beranda
- **THEN** the section shows the number 3: "Makan & Minum" with "100% terpakai", "Belanja Harian" with "86% terpakai" and "Transportasi" with "84% terpakai"

#### Scenario: Open a row
- **GIVEN** the section shows "Makan & Minum" at 107% and "Belanja Harian" at 86%
- **WHEN** the user taps "Makan & Minum", goes back and taps "Belanja Harian"
- **THEN** the page of the category "Makan & Minum" opens, and then "Anggaran" opens

#### Scenario: No category needs attention
- **GIVEN** each limit is used for less than 80%, or there is no limit
- **WHEN** the user opens Beranda
- **THEN** Beranda does not show "Perlu ditindak"
