# Spec Delta

## Purpose

Counts the payments of an installment, stops after the last one and explains how the full amount is counted.

## ADDED Requirements

### Requirement: An installment stops after its last payment
A monthly bill with "Jumlah pembayaran" SHALL have exactly this number of due dates (TAG-7). The page SHALL show the current number, the total number and the number of paid, partly paid and open installments. After the last payment there SHALL be no new due date, no reminder and no new limit.

#### Scenario: Installment 4 of 12
- **GIVEN** "Cicilan motor" has 12 payments of Rp 620.000 on day 31, and three are paid
- **WHEN** the user opens it on 21 December 2026
- **THEN** the page shows "Cicilan ke-4 dari 12", "3 lunas, 9 belum", "Rp 620.000" and "31 Des 2026"

#### Scenario: Pay installment 4
- **WHEN** the user pays installment 4 on 21 December 2026
- **THEN** the page shows "Cicilan ke-5 dari 12", "4 lunas, 8 belum", "Lunas 21 Des" and the due date "31 Jan 2027"

#### Scenario: The last payment
- **GIVEN** 11 of the 12 installments are paid, and the first one was due on 30 September 2026
- **WHEN** the user pays the installment of 31 August 2027
- **THEN** 12 are paid and 0 are open, and "Akan jatuh tempo" has no "Cicilan motor" for September 2027

#### Scenario: Take the last payment back
- **GIVEN** the 12 installments are paid
- **WHEN** the user takes the last payment back
- **THEN** 11 are paid, 1 is open, and the due date is 31 August 2027 again

### Requirement: An installment uses its budget with the full amount
A payment of an installment SHALL use its budget with the full amount (TAG-13). In stage 4 the app has no debts, thus "Keluar" SHALL also count the full amount, as the PRD tells for an installment without its debt (PRD 2.4). The page SHALL explain this with "Cicilan dihitung penuh: Rp 620.000 masuk anggaran dan Keluar.", with the amount of the installment. The app SHALL NOT show an interest or a principal that the user did not give.

#### Scenario: The full amount in the budget
- **GIVEN** the budget "Cicilan motor" has a limit of Rp 620.000 for its due period
- **WHEN** the user pays the installment of Rp 620.000
- **THEN** the budget shows "Terpakai Rp 620.000" and "Sisa Rp 0"

#### Scenario: "Keluar" in stage 4
- **GIVEN** "Keluar" is Rp 5.508.000 without installments in 25 November to 24 December 2026
- **WHEN** the user has a payment of an installment of Rp 620.000 on 30 November
- **THEN** "Keluar" is Rp 6.128.000, and the page does not show "Laporan hanya menghitung bunga. Pokok Rp 500.000 mengurangi utang."
