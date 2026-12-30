# Spec Delta

## Purpose

Keeps targets, debts, receivables and investments equal on all phones, without a lost change.

## ADDED Requirements

### Requirement: The net worth is equal on all phones
After the sync, all phones of an account SHALL have the same targets, debts, receivables, connections, payments, investments and "Kekayaan bersih" (SINK-2). A repeated send SHALL make nothing double (SINK-4). A number that a phone can calculate SHALL NOT be sent and SHALL give no question. All parts SHALL work without an account and without internet (SINK-1).

#### Scenario: All parts
- **GIVEN** HP A has "Kekayaan bersih" Rp 148.750.000 with a target, "Motor", "Dina" and "Emas"
- **WHEN** the two phones sync
- **THEN** HP B shows Rp 148.750.000 and the same items, histories and connection

#### Scenario: A repeated send
- **GIVEN** HP A sent a payment of "Motor", and the connection stopped before the answer
- **WHEN** HP A sends it again
- **THEN** "Motor" has one payment on the two phones

#### Scenario: Works without internet
- **GIVEN** the phone has no account and is in airplane mode
- **WHEN** the user adds each part, pays a debt and enters a new value
- **THEN** all of them work

### Requirement: Different changes of one item ask the user
When two phones change the same target, debt, receivable, connection or investment offline, the app SHALL keep the two versions, SHALL mark the item and SHALL ask (SINK-5). For a deletion against a change or a payment, the item SHALL stay with a mark until the user selects (SINK-6). Until then, all phones SHALL use the version that the server received first, but never a deletion.

#### Scenario: Two remainders
- **GIVEN** "Motor" has Rp 4.500.000, HP A corrects it offline to Rp 4.450.000 and HP B to Rp 4.400.000
- **WHEN** HP B connects first and then HP A connects
- **THEN** the two phones use Rp 4.400.000 with a mark until the user selects one

#### Scenario: Two debts for one bill
- **GIVEN** HP A connects "Cicilan motor" to "Motor" offline, and HP B connects it to "Motor lama"
- **WHEN** HP B connects first and then HP A connects
- **THEN** only the connection to "Motor lama" counts, and the app asks which debt is correct

#### Scenario: A deletion and a payment
- **GIVEN** HP A deletes "Budi" offline, and HP B pays Rp 100.000 to it offline
- **WHEN** the two connect in any order
- **THEN** "Budi" and its payment are on the two phones with a mark, and the app asks

#### Scenario: Two values on different dates
- **GIVEN** HP A enters Rp 41.000.000 for "Emas" with 20 December offline, and HP B Rp 41.500.000 with 21 December 2026
- **WHEN** the two connect in any order
- **THEN** the two values are in the history, "Emas" counts with Rp 41.500.000, and the app asks nothing

#### Scenario: Two values on the same date
- **GIVEN** the two values have the date 21 December 2026
- **WHEN** HP B connects first and then HP A connects
- **THEN** "Emas" counts with Rp 41.500.000 with a mark, and the app asks

### Requirement: Two offline payments do not make a debt negative
When the principals of offline payments are together more than the remainder, only the payments that fit SHALL count, in the order in which the server received them. The app SHALL keep the others visible with a mark and SHALL ask (KAY-8, UMUM-5). The same rule SHALL apply to returns of a receivable. For a connected installment, the rule for two payments of the spec `bill-sync` SHALL also apply.

#### Scenario: Two payments to one debt
- **GIVEN** "Budi" has Rp 300.000, "Tunai" has Rp 1.450.000, and the two phones each pay Rp 300.000 offline
- **WHEN** the two connect
- **THEN** "Budi" has Rp 0, "Tunai" has Rp 1.150.000, and the app asks which payment to keep

#### Scenario: Two payments that fit
- **GIVEN** "Budi" has Rp 300.000, HP A pays Rp 100.000 and HP B pays Rp 200.000 offline
- **WHEN** the two connect
- **THEN** "Budi" has Rp 0, the two payments count, and the app asks nothing

#### Scenario: The same installment
- **GIVEN** the two phones pay installment 4 of Rp 620.000 offline, and "Motor" has Rp 4.500.000
- **WHEN** the two connect
- **THEN** one payment counts, "Motor" has Rp 4.000.000, and the app asks one question and not two

### Requirement: Two offline entries for targets both stay
When two phones set money aside offline, the two entries SHALL stay without a question. When they are together more than the balance, the warning of the spec `savings-targets` SHALL show (KAY-3).

#### Scenario: Together more than the balance
- **GIVEN** "Tunai" has Rp 1.450.000, HP A sets Rp 1.000.000 aside offline, and HP B sets Rp 500.000 aside offline
- **WHEN** the two connect
- **THEN** the two entries are there, the balance is Rp 1.450.000, and the page tells that Rp 50.000 is missing

### Requirement: An app without the net worth stops the sync safely
When another phone sends the first item of this stage, an app of stage 2, 3 or 4 SHALL stop its sync, SHALL ask for an update and SHALL keep all its data. It SHALL NOT damage or lose an item. Before the first item, the sync SHALL continue. After the update, the app SHALL have all data.

#### Scenario: No item of this stage
- **GIVEN** HP A has the app of stage 5 without a target, debt, receivable or investment, and HP B has the app of stage 4
- **WHEN** HP A saves an expense of Rp 18.000
- **THEN** HP B gets the expense

#### Scenario: The first debt
- **GIVEN** HP B has 3 unsent expenses
- **WHEN** HP A records "Motor" and HP B syncs
- **THEN** HP B shows "Aplikasi perlu diperbarui", keeps its data and can still record
- **AND** after the update, HP B gets "Motor", and the 3 expenses arrive on HP A one time

### Requirement: The server cannot read or give away the net worth
The names, amounts, dates, histories and connections SHALL be locked before they leave the phone (PRIV-7, SINK-14). The server SHALL see only the use of this part, and the number, the size and the time of its changes. The server SHALL refuse the data of this stage to each other account and without a valid session (AMAN-2).

#### Scenario: Look at the server
- **GIVEN** the account has "Motor" Rp 4.500.000 and "Emas" Rp 40.000.000 of 1 July 2026
- **WHEN** a test reads the database and the logs of the server
- **THEN** it finds no "Motor", "Emas", 4500000, 40000000 or 2026-07-01

#### Scenario: A different account
- **GIVEN** a tester knows the identifier of "Motor" of Sari
- **WHEN** the tester reads, changes and deletes it with the session of Budi and without a session
- **THEN** the server refuses each request, and the data of Sari does not change

### Requirement: A join keeps the net worth of the two sides
When a phone with its own data joins an account, all targets, debts, receivables and investments of the two sides SHALL stay (SINK-7). When two items of the same kind have the same name, the second one SHALL get a different name, such as "Motor (2)" (decision 142).

#### Scenario: Two debts with one name
- **GIVEN** the account has "Motor" Rp 4.500.000, and the phone has its own "Motor" Rp 1.000.000
- **WHEN** the phone joins the account
- **THEN** all phones have "Motor" and "Motor (2)", and the debts are Rp 5.500.000
