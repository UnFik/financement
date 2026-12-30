# Spec Delta

## Purpose

Connects an installment to its debt, and divides each payment into the principal and the interest.

## ADDED Requirements

### Requirement: A user can connect an installment to a debt
A user SHALL be able to connect one bill with "Jumlah pembayaran" to one debt (PRD 2.4). A bill SHALL have at most one debt, and a debt at most one bill. The app SHALL ask for the principal and the interest of one payment, and their sum SHALL be the amount of the bill (T-1). The user SHALL be able to remove the connection. The bill, its schedule and its reminder SHALL NOT change.

#### Scenario: Connect "Cicilan motor"
- **GIVEN** "Cicilan motor" is Rp 620.000 each month, and the debt "Motor" has Rp 4.500.000
- **WHEN** the user connects them with a principal of Rp 500.000 and an interest of Rp 120.000
- **THEN** the page of the debt shows the next installment with Rp 620.000, and the page of the bill shows the debt "Motor"

#### Scenario: The sum is different
- **WHEN** the user enters a principal of Rp 500.000 and an interest of Rp 100.000 for the bill of Rp 620.000
- **THEN** the app saves nothing and tells that Rp 20.000 is missing

#### Scenario: Remove the connection
- **GIVEN** one installment was paid with a principal of Rp 500.000 after the connection
- **WHEN** the user removes the connection
- **THEN** this payment and the remainder of the debt stay the same, and the next payment counts with the full amount

### Requirement: An installment with a debt is one debt
The remainder of the debt SHALL be the only amount of the connected pair in the net worth (KAY-5). The unpaid installments SHALL NOT be a debt.

#### Scenario: Nine open installments
- **GIVEN** the only wallet has Rp 10.000.000, "Motor" has Rp 4.500.000, and "Cicilan motor" has 9 open installments of Rp 620.000
- **WHEN** the user opens "Kekayaan pribadi"
- **THEN** "Utang" is Rp 4.500.000, and "Kekayaan bersih" is Rp 5.500.000

### Requirement: Only the interest is an expense
A payment SHALL decrease the wallet by the full amount and the debt by the principal. Only the interest SHALL be in "Keluar" and in the total of a day (KAY-4). The budget of the installment SHALL use the full amount (TAG-13). The page SHALL explain the two numbers in simple words. "Kekayaan bersih" SHALL go down only by the interest.

#### Scenario: The example of the PRD
- **GIVEN** a wallet has Rp 5.000.000, a debt has Rp 4.500.000, "Keluar" is Rp 0, and the connected installment is Rp 500.000 with a principal of Rp 450.000 and an interest of Rp 50.000
- **WHEN** the user pays the installment
- **THEN** the wallet has Rp 4.500.000, the debt has Rp 4.050.000, and "Keluar" is Rp 50.000

#### Scenario: The budget and "Keluar"
- **GIVEN** "Motor" has Rp 4.500.000, and "Keluar" is Rp 5.508.000
- **WHEN** the user pays Rp 620.000 with a principal of Rp 500.000 and an interest of Rp 120.000
- **THEN** the budget "Cicilan motor" uses Rp 620.000, "Keluar" is Rp 5.628.000, and "Motor" has Rp 4.000.000
- **AND** the page shows "Mengurangi utang" Rp 500.000 and "Jadi pengeluaran" Rp 120.000

#### Scenario: The payment is in a different period
- **GIVEN** the start day is 25, and the installment of 31 December 2026 has an interest of Rp 120.000
- **WHEN** the user pays it on 21 December
- **THEN** "Keluar" of the period to 24 December has Rp 120.000 more, and the budget from 25 December uses Rp 620.000 (TAG-17)

### Requirement: The user can change the parts of one payment
The payment SHALL start with the principal and the interest of the connection, and the user SHALL be able to change them for this payment (T-1). The app SHALL NOT calculate an interest from a rate. For a partial payment, the start values SHALL fill the open interest first and then the principal. The sum of the parts SHALL always be the amount of the payment.

#### Scenario: The official bill has other parts
- **GIVEN** the connection has Rp 500.000 and Rp 120.000
- **WHEN** the user changes this payment to a principal of Rp 510.000 and an interest of Rp 110.000
- **THEN** the debt goes down by Rp 510.000, and the next payment starts with Rp 500.000 and Rp 120.000

#### Scenario: Two parts of one installment
- **GIVEN** installment 4 is Rp 620.000 with an interest of Rp 120.000
- **WHEN** the user pays Rp 300.000 and then Rp 320.000 with the start values
- **THEN** the first payment has an interest of Rp 120.000 and a principal of Rp 180.000, and the second one has a principal of Rp 320.000

### Requirement: Payments from before the connection do not change
The connection SHALL apply only to payments that the user records after it (T-2). A payment from before SHALL stay in "Keluar" with its full amount, and it SHALL NOT decrease the remainder of the debt. The app SHALL tell this before it saves the connection.

#### Scenario: Three old payments
- **GIVEN** three installments of Rp 620.000 were paid before, and "Keluar" of 25 November to 24 December 2026 is Rp 6.128.000
- **WHEN** the user connects the bill to "Motor" with a remainder of Rp 4.500.000
- **THEN** "Keluar" is still Rp 6.128.000, "Motor" still has Rp 4.500.000, and the page of the debt shows no old payment

### Requirement: A user can pay a debt without an installment
For a debt without a connection, "Catat pembayaran" SHALL ask for the wallet, the principal, the interest and the date. The interest SHALL start at Rp 0. An interest above Rp 0 SHALL need a category and SHALL use its budget. The principal SHALL use no budget. For a debt with an open installment, the button SHALL open the payment of the next installment.

#### Scenario: Pay a friend back
- **GIVEN** the debt "Budi" has Rp 300.000, "Tunai" has Rp 1.450.000, and "Keluar" is Rp 0
- **WHEN** the user pays a principal of Rp 300.000
- **THEN** "Budi" has Rp 0, "Tunai" has Rp 1.150.000, and "Keluar" is Rp 0

#### Scenario: With an interest
- **GIVEN** a debt has Rp 1.000.000
- **WHEN** the user pays a principal of Rp 200.000 and an interest of Rp 10.000 in "Lainnya"
- **THEN** the debt has Rp 800.000, and "Keluar" and the budget "Lainnya" have Rp 10.000 more

### Requirement: More than the remainder needs a confirmation
When the principal is more than the remainder, the app SHALL ask before it saves (KAY-8). "Ubah nominal" SHALL save nothing. "Konfirmasi kelebihan" SHALL save the payment, the remainder SHALL be Rp 0, and the excess SHALL be an expense (T-5). The remainder SHALL never be below Rp 0.

#### Scenario: The question
- **GIVEN** a debt has Rp 450.000
- **WHEN** the user enters a principal of Rp 500.000 and an interest of Rp 50.000
- **THEN** the app shows "Pokok melebihi utang" and "Sisa utang Rp 450.000. Pokok Rp 500.000 lebih besar Rp 50.000."

#### Scenario: Confirm the excess
- **GIVEN** the wallet has Rp 1.000.000, and "Keluar" is Rp 0
- **WHEN** the user taps "Konfirmasi kelebihan"
- **THEN** the wallet has Rp 450.000, the debt has Rp 0, and "Keluar" is Rp 100.000 from the interest of Rp 50.000 and the excess of Rp 50.000

#### Scenario: Change the amount
- **WHEN** the user taps "Ubah nominal"
- **THEN** nothing is saved, and the form keeps its input

### Requirement: A payment and its debt stay equal
A payment, its record and its effect on the debt SHALL be saved together or not at all. A deletion, a restore or a change of the record SHALL give the debt, the bill, the wallet, the budget and "Keluar" the correct values (CAT-5, CAT-6). A change that makes the principal too large SHALL ask as in KAY-8.

#### Scenario: Delete and restore
- **GIVEN** a payment of Rp 620.000 made "Motor" Rp 4.000.000 and "Keluar" Rp 5.628.000
- **WHEN** the user deletes its record and then restores it
- **THEN** "Motor" is Rp 4.500.000 and "Keluar" is Rp 5.508.000, and then each number is the same as before the deletion

#### Scenario: The app stops during the payment
- **GIVEN** a test stops the app at each step of the save
- **WHEN** the app opens again
- **THEN** the payment and all its effects are there, or none of them is there
