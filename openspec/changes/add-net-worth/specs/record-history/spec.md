# Spec Delta

## MODIFIED Requirements

### Requirement: The total of a day counts its expenses
The total of a day SHALL be the sum of the expenses in the rows below it, and the fee of a transfer is one of them (CAT-4). A debt payment SHALL count only with its interest and a confirmed excess (KAY-4). The total SHALL NOT count an income, a transfer (CAT-3), an adjustment (PRD 4.4), a purchase of an investment (KAY-7) or a returned receivable. A day without an expense SHALL show no total.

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

#### Scenario: A day with a debt payment and a purchase
- **GIVEN** 21 December has an expense of Rp 50.000, a payment of Rp 620.000 with an interest of Rp 120.000 and a purchase of an investment of Rp 5.000.000
- **WHEN** the user opens "Transaksi"
- **THEN** the total of the day is −Rp 170.000
- **AND** the row of the payment shows −Rp 620.000 and tells that Rp 500.000 of it decreases the debt
