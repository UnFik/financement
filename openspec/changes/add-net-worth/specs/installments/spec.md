# Spec Delta

## MODIFIED Requirements

### Requirement: An installment uses its budget with the full amount
A payment of an installment SHALL use its budget with the full amount (TAG-13). Without a debt, "Keluar" SHALL also count the full amount (PRD 2.4). The page SHALL then show "Cicilan dihitung penuh: Rp 620.000 masuk anggaran dan Keluar.", with the amount of the installment, and SHALL offer the connection to a debt. With a debt, the spec `debt-payments` SHALL apply. The app SHALL NOT show an interest or a principal that the user did not give.

#### Scenario: The full amount in the budget
- **GIVEN** the budget "Cicilan motor" has a limit of Rp 620.000 for its due period
- **WHEN** the user pays the installment of Rp 620.000
- **THEN** the budget shows "Terpakai Rp 620.000" and "Sisa Rp 0", with and without a debt

#### Scenario: "Keluar" in stage 4
- **GIVEN** "Keluar" is Rp 5.508.000 without installments in 25 November to 24 December 2026, and "Cicilan motor" has no debt
- **WHEN** the user has a payment of an installment of Rp 620.000 on 30 November
- **THEN** "Keluar" is Rp 6.128.000, and the page shows no principal and no interest

#### Scenario: "Keluar" with a debt
- **GIVEN** the same period, and "Cicilan motor" has the debt "Motor" with a principal of Rp 500.000 and an interest of Rp 120.000 since before 30 November
- **WHEN** the user has the payment of Rp 620.000 on 30 November
- **THEN** "Keluar" is Rp 5.628.000, the budget uses Rp 620.000, and the page tells that only the interest of Rp 120.000 is in "Keluar" (text in work)
