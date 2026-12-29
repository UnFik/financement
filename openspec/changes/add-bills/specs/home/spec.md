# Spec Delta

## MODIFIED Requirements

### Requirement: Beranda does not show the parts of later stages
In stage 4, Beranda SHALL show the budgets and the late bills that need attention, the row of the week and "Akan datang", as in the specs `budget-warnings` and `bills`. It SHALL NOT show a part without data of the user (UMUM-1, UMUM-3). It SHALL NOT show the net worth, a report or a shared wallet of a later stage.

#### Scenario: Beranda with records
- **GIVEN** the user has records in the current month, no limit and no bill
- **WHEN** the user opens Beranda
- **THEN** the page has only the balance, the month totals, the records of the current day and the menu

#### Scenario: Beranda with a budget that needs attention
- **GIVEN** "Makan & Minum" is at 107% of its limit, and the user has no bill
- **WHEN** the user opens Beranda
- **THEN** the page also has "Perlu ditindak" with "Makan & Minum", and it has no bill, no row of the week and no "Akan datang"

#### Scenario: Beranda with bills
- **GIVEN** "Makan & Minum" is at 107% and "Belanja Harian" at 86%, "Listrik" of 19 December is late, and "Internet" and "Cicilan motor" are due on 25 and 31 December 2026
- **WHEN** the user opens Beranda on 21 December
- **THEN** "Perlu ditindak" shows the number 3, and "Akan datang" shows "Internet" and "Cicilan motor"
