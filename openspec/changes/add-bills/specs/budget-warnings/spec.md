# Spec Delta

## MODIFIED Requirements

### Requirement: Each threshold gives one warning in a period
The app SHALL give a warning in the app when the used amount becomes equal to or more than 80% and 100% of the limit (ANG-2). Each threshold SHALL give one warning at most for a category in a period. The warning SHALL show the category, the percentage and the amount that is left or over. A category whose limit and use come only from bills SHALL give no warning while the use is not more than the limit.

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

#### Scenario: A paid bill in its own budget
- **GIVEN** the budget "Listrik" has only the bill of Rp 485.000
- **WHEN** the user pays Rp 485.000
- **THEN** the budget shows 100% and "Sisa Rp 0", and the app shows no warning

#### Scenario: A bill in a budget with a limit of the user
- **GIVEN** "Rumah" has a limit of Rp 1.000.000 with "Tetap", and is used for Rp 395.000
- **WHEN** the user pays "Listrik" with Rp 485.000
- **THEN** the app shows one warning for "Rumah" with 88% and "Sisa Rp 120.000"

### Requirement: "Perlu ditindak" shows the budgets that need attention
In "Perlu ditindak", Beranda SHALL show each late bill first, the oldest due date first (UMUM-1, TAG-4), and then each category at 80% or more of its limit (ANG-11). Categories at 100% or more SHALL come first, and a higher percentage SHALL come before a lower one. A budget with only bills SHALL be there only over its limit. The number SHALL be the number of rows. Without a row, Beranda SHALL NOT show the section (UMUM-3).

#### Scenario: Two categories
- **GIVEN** the four categories have the use 107%, 86%, 72% and 42%, and no bill is late
- **WHEN** the user opens Beranda
- **THEN** "Perlu ditindak" shows the number 2, "Makan & Minum" with "Lebih Rp 180.000" and "! 107% terpakai", and then "Belanja Harian" with "Sisa Rp 252.000" and "86% terpakai"

#### Scenario: After the move from "Transportasi"
- **GIVEN** the user covered the excess of Rp 180.000 from "Transportasi", and no bill is late
- **WHEN** the user opens Beranda
- **THEN** the section shows the number 3: "Makan & Minum" with "100% terpakai", "Belanja Harian" with "86% terpakai" and "Transportasi" with "84% terpakai"

#### Scenario: Open a row
- **GIVEN** the section shows "Makan & Minum" at 107% and "Belanja Harian" at 86%
- **WHEN** the user taps "Makan & Minum", goes back and taps "Belanja Harian"
- **THEN** the page of the category "Makan & Minum" opens, and then "Anggaran" opens

#### Scenario: No category needs attention
- **GIVEN** each limit is used for less than 80%, or there is no limit, and no bill is late
- **WHEN** the user opens Beranda
- **THEN** Beranda does not show "Perlu ditindak"

#### Scenario: A late bill comes first
- **GIVEN** the four categories have the use 107%, 86%, 72% and 42%, and "Listrik" Rp 485.000 of 19 December 2026 is not paid
- **WHEN** the user opens Beranda on 21 December and taps "Listrik"
- **THEN** the section showed the number 3 with "Listrik", "! Terlambat 2 hari · 19 Des" and Rp 485.000 first, and the page of the bill opens

#### Scenario: A paid bill
- **GIVEN** the budget "Cicilan motor" has only its bill and is used for Rp 620.000 of Rp 620.000
- **WHEN** the user opens Beranda
- **THEN** "Perlu ditindak" does not show "Cicilan motor"
