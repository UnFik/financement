# Spec Delta

## Purpose

Records what the user owes and what other people owe the user, each with its remainder.

## ADDED Requirements

### Requirement: A user can record a debt or a receivable
A user SHALL be able to record a debt or a receivable with a name of at most 50 characters, its remainder above Rp 0 and the date of this remainder (PRD 2.4). A debt MAY have its first amount, and a receivable MAY have a due date. This record SHALL NOT change a wallet, "Masuk" or "Keluar", and the form SHALL tell this. The app SHALL NOT send a reminder for it.

#### Scenario: Record a debt
- **GIVEN** "Kekayaan bersih" is Rp 5.000.000
- **WHEN** the user records the debt "Motor" with a first amount of Rp 6.000.000 and a remainder of Rp 4.500.000
- **THEN** "Utangmu" is Rp 4.500.000, "Kekayaan bersih" is Rp 500.000, and no balance changes

#### Scenario: Record a receivable
- **WHEN** the user records "Dina" with Rp 5.000.000 and the due date 15 January 2027
- **THEN** "Piutangmu" is Rp 5.000.000, and the page of "Dina" shows "Belum dikembalikan", "15 Jan 2027" and "Sudah kembali" Rp 0

#### Scenario: A first amount below the remainder
- **WHEN** the user enters a first amount of Rp 4.000.000 and a remainder of Rp 4.500.000
- **THEN** the app saves nothing, keeps the input and shows an error next to the first amount

### Requirement: The list shows debts and receivables apart
"Utang dan piutang" SHALL show the totals "Utangmu" and "Piutangmu", and below them each item with its remainder. Each credit card with an owed amount SHALL be in "Utang" (KAY-5). An item with a remainder of Rp 0 SHALL stay in the list as finished.

#### Scenario: Two debts and two receivables
- **GIVEN** "Kartu kredit" has an owed amount of Rp 500.000, "Motor" has Rp 4.500.000, "Dina" owes Rp 5.000.000 and "Rian" owes Rp 350.000
- **WHEN** the user opens the page
- **THEN** it shows "Utangmu" Rp 5.000.000 and "Piutangmu" Rp 5.350.000, and the four rows with their amounts

#### Scenario: A finished debt
- **GIVEN** "Motor" has Rp 500.000
- **WHEN** the user pays a principal of Rp 500.000
- **THEN** "Motor" shows that it is paid in full, with Rp 0

### Requirement: The page of a debt shows its progress and its history
The page of a debt SHALL show "Sisa pokok" and its payments with the date and the principal. With a first amount, it SHALL also show the paid part as an amount, as a percentage and as a bar. Without a first amount, it SHALL NOT show a percentage.

#### Scenario: The debt "Motor"
- **GIVEN** "Motor" started with Rp 6.000.000, and three payments had a principal of Rp 500.000 each
- **WHEN** the user opens it
- **THEN** the page shows "Sisa pokok" Rp 4.500.000, "Sudah dibayar 25%" Rp 1.500.000, "Pokok awal" Rp 6.000.000 and the three payments

#### Scenario: No first amount
- **GIVEN** the user recorded only a remainder of Rp 4.500.000
- **WHEN** the user opens the debt
- **THEN** the page shows Rp 4.500.000 and no percentage

### Requirement: A returned receivable is not income
The user SHALL be able to record a return with an amount, a wallet and a date. The wallet SHALL go up and the receivable SHALL go down by this amount, and "Masuk" SHALL NOT change. A return SHALL NOT be more than the remainder.

#### Scenario: Dina returns a part
- **GIVEN** "Dina" owes Rp 5.000.000, "Rekening Utama" has Rp 1.000.000, and "Masuk" is Rp 0
- **WHEN** the user records a return of Rp 2.000.000 to "Rekening Utama"
- **THEN** "Dina" owes Rp 3.000.000, "Sudah kembali" is Rp 2.000.000, "Rekening Utama" has Rp 3.000.000, "Masuk" is Rp 0, and "Kekayaan bersih" does not change

#### Scenario: More than the remainder
- **GIVEN** "Rian" owes Rp 350.000
- **WHEN** the user enters Rp 350.001
- **THEN** the app saves nothing and shows Rp 350.000 as the highest amount

### Requirement: A user can correct a debt or a receivable
The user SHALL be able to change the name, the remainder, the first amount and the due date. A corrected remainder SHALL change the net worth, but it SHALL NOT be a payment, an income or an expense. The app SHALL keep the time and the value before the change (PRD 4.4).

#### Scenario: The official letter has a different amount
- **GIVEN** "Motor" has Rp 4.500.000, and "Keluar" is Rp 5.508.000
- **WHEN** the user corrects the remainder to Rp 4.450.000
- **THEN** "Kekayaan bersih" is Rp 50.000 higher, "Keluar" and all balances stay the same, and the history shows Rp 4.500.000 and Rp 4.450.000
