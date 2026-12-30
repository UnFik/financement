# Spec Delta

## Purpose

Shows what the user owns and owes in one total, and lets the user open each number down to its records.

## ADDED Requirements

### Requirement: The net worth is one total
"Kekayaan bersih" SHALL be the balances of the personal wallets plus the receivables plus the investment values minus the debts (KAY-1). A credit card SHALL NOT be in the wallets, because its owed amount is a debt (KAY-5). A shared wallet SHALL NOT be in the total (KEL-14). The page SHALL also show "Yang kamu punya" and "Dikurangi utang". The app SHALL show a total below zero with a minus sign.

#### Scenario: All parts
- **GIVEN** the personal wallets have Rp 28.400.000, the receivables Rp 5.350.000, the investments Rp 120.000.000, the debt "Motor" Rp 4.500.000 and "Kartu pribadi" an owed amount of Rp 500.000
- **WHEN** the user opens "Kekayaan pribadi"
- **THEN** the page shows "Kekayaan bersih" Rp 148.750.000, "Yang kamu punya" Rp 153.750.000 and "Dikurangi utang" −Rp 5.000.000

#### Scenario: Only wallets
- **GIVEN** the wallets have Rp 5.000.000, and there is no debt, receivable or investment
- **WHEN** the user opens the page
- **THEN** "Kekayaan bersih" is Rp 5.000.000, and the page shows no sample data

#### Scenario: More debts than assets
- **GIVEN** the wallets have Rp 1.000.000 and one debt has Rp 4.500.000
- **WHEN** the user opens the page
- **THEN** "Kekayaan bersih" is −Rp 3.500.000

#### Scenario: A deleted record and its restore
- **GIVEN** "Kekayaan bersih" is Rp 148.750.000
- **WHEN** the user deletes an expense of Rp 18.000 and then restores it
- **THEN** the total is Rp 148.768.000, and then Rp 148.750.000 again (CAT-6)

### Requirement: Money for a target counts one time
Money that the user set aside for a target SHALL stay in its wallet and SHALL count one time in the net worth (KAY-2).

#### Scenario: The example of the PRD
- **GIVEN** the only wallet has Rp 5.000.000, and Rp 1.000.000 of it is set aside for "Laptop"
- **WHEN** the user opens "Kekayaan pribadi"
- **THEN** "Kekayaan bersih" is Rp 5.000.000 and not Rp 6.000.000

### Requirement: A credit card is a debt one time
The owed amount of each credit card SHALL be in the debts without a record from the user (KAY-5). An overpaid card SHALL NOT make a debt below zero. The overpaid amount SHALL be in the receivables with the name of the card and "Lebih bayar".

#### Scenario: Pay the card
- **GIVEN** "Rekening Utama" has Rp 5.000.000, "Kartu pribadi" has an owed amount of Rp 500.000, and there is nothing else
- **WHEN** the user makes a transfer of Rp 500.000 to the card
- **THEN** "Kekayaan bersih" is Rp 4.500.000 before and after the transfer, and the debts go from Rp 500.000 to Rp 0

#### Scenario: Pay too much
- **GIVEN** the same data
- **WHEN** the user makes a transfer of Rp 550.000 to the card
- **THEN** the debts are Rp 0, "Piutang" has "Kartu pribadi, Lebih bayar" with Rp 50.000, and "Kekayaan bersih" is still Rp 4.500.000

### Requirement: Each number opens its source
Each row of "Kekayaan pribadi" SHALL open its list, each item of a list SHALL open its page, and each page SHALL show the records or the entries that make its amount (KAY-1). "Saldo dompet" SHALL show the personal wallets, and "Tidak ikut saldo" with the credit cards. The sum of the rows SHALL be the number that the user opened.

#### Scenario: From the total to a record
- **GIVEN** "Saldo dompet" is Rp 28.400.000 from "Rekening Utama" Rp 24.800.000, "Dompet digital" Rp 2.150.000 and "Tunai" Rp 1.450.000
- **WHEN** the user taps "Saldo dompet" and then "Tunai"
- **THEN** the list has the three amounts, and the page of "Tunai" opens with its records

#### Scenario: The debts
- **WHEN** the user taps "Utang" with Rp 5.000.000
- **THEN** the list has "Kartu kredit" Rp 500.000 and "Motor" Rp 4.500.000, and each row opens its page

### Requirement: The bar shows what the user owns
The page SHALL show one bar with the shares of "Dompet", "Piutang" and "Investasi" of "Yang kamu punya", with each share in text (AKSES-1, AKSES-7). The sum of the shares SHALL be 100%, with the rule for rounding of the spec `wallets`. The page SHALL show no bar when a part is below zero or when "Yang kamu punya" is Rp 0. The page SHALL NOT show a history chart.

#### Scenario: Three parts
- **GIVEN** the parts are Rp 28.400.000, Rp 5.350.000 and Rp 120.000.000
- **WHEN** the user opens the page
- **THEN** the texts show 18%, 4% and 78%, and the page also has the three amounts

#### Scenario: A wallet total below zero
- **GIVEN** the wallets have −Rp 15.500 in total and one investment has Rp 1.000.000
- **WHEN** the user opens the page
- **THEN** there is no bar and no percentage, and "Kekayaan bersih" is Rp 984.500

### Requirement: "Dompet" opens the net worth
The row "Kekayaan pribadi" on "Dompet" SHALL open the page (UMUM-7, decision 33). Beranda SHALL NOT show the net worth. An empty list of targets, debts, receivables or investments SHALL explain one next step and show no sample data (UMUM-3).

#### Scenario: Open the page
- **WHEN** the user taps "Kekayaan pribadi" on "Dompet"
- **THEN** the page opens, and the back button goes back to "Dompet"

#### Scenario: Four empty lists
- **GIVEN** the user has only wallets
- **WHEN** the user opens each list
- **THEN** the pages show "Belum ada target" with "Buat target", "Belum ada utang" with "Catat utang", "Belum ada piutang" with "Catat piutang", and "Belum ada investasi" with "Catat investasi"

### Requirement: The pages of the net worth obey the rules for access
All pages of this stage SHALL stay complete with 200% text (AKSES-3) and SHALL work with a screen reader (AKSES-5). A debt, an old value and a warning SHALL have a word or a sign and not only a colour (AKSES-1).

#### Scenario: The largest text
- **WHEN** the text of the phone is at 200% and the user opens each page of this stage
- **THEN** no amount and no button is cut, and the user can use each action

#### Scenario: A screen reader
- **WHEN** the screen reader reads the row "Utang" with Rp 5.000.000
- **THEN** it says the name, the amount and that the amount is a deduction
