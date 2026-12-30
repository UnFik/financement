# Spec Delta

## MODIFIED Requirements

### Requirement: Beranda shows the balance and the totals of the month
Beranda SHALL show "Saldo pribadi", and "Masuk" and "Keluar" of the current month (UMUM-1). The month SHALL be the period of the spec `budget-period`. "Masuk" SHALL count only income. "Keluar" SHALL count expenses minus refunds (ANG-8). For a debt payment, "Keluar" SHALL count only the interest and a confirmed excess (KAY-4, KAY-8). A transfer (CAT-3), an adjustment (PRD 4.4), a purchase of an investment (KAY-7) and a returned receivable SHALL NOT be in these totals.

#### Scenario: Totals of one month
- **GIVEN** "Rekening Utama" and "Tunai" have opening balances of Rp 1.000.000 and Rp 100.000
- **WHEN** in December the user saves an income of Rp 5.000.000, expenses of Rp 18.000 and Rp 32.000, and a transfer of Rp 50.000 without a fee
- **THEN** Beranda shows "Saldo pribadi" Rp 6.050.000, "Masuk" Rp 5.000.000 and "Keluar" Rp 50.000

#### Scenario: A new month starts
- **GIVEN** the start day is 1, and "Saldo pribadi" is Rp 6.050.000 on 31 December 2026
- **WHEN** the user opens Beranda on 1 January 2027
- **THEN** "Masuk" and "Keluar" are Rp 0, and "Saldo pribadi" is still Rp 6.050.000

#### Scenario: A credit card does not change the total
- **GIVEN** "Tunai" has Rp 1.000.000, "Kartu pribadi" has an owed amount of Rp 500.000, and "Keluar" of December is Rp 0
- **WHEN** the user saves an expense of Rp 100.000 from "Kartu pribadi" and opens Beranda
- **THEN** "Saldo pribadi" is Rp 1.000.000, and "Keluar" is Rp 100.000

#### Scenario: The month starts on day 25
- **GIVEN** the start day is 25 since October 2026, "Keluar" is Rp 5.508.000 on 24 December, and "Saldo pribadi" is Rp 6.050.000
- **WHEN** the user opens Beranda on 25 December 2026
- **THEN** "Masuk" and "Keluar" are Rp 0, and "Saldo pribadi" is still Rp 6.050.000

#### Scenario: Only a refund in the month
- **GIVEN** January has no expense
- **WHEN** the user records in January a refund of Rp 200.000 for an expense of December
- **THEN** "Masuk" is Rp 0, and "Keluar" shows "Rp 0" and "Rp 200.000 kembali"

#### Scenario: Moves of assets
- **GIVEN** "Masuk" is Rp 5.000.000 and "Keluar" is Rp 5.508.000
- **WHEN** the user pays Rp 620.000 with a principal of Rp 500.000, buys an investment for Rp 5.000.000 and gets Rp 2.000.000 back from "Dina"
- **THEN** "Masuk" is still Rp 5.000.000, and "Keluar" is Rp 5.628.000
