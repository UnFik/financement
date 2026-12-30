# Spec Delta

## ADDED Requirements

### Requirement: The consent includes the bills
The consent page SHALL name the bills, their payments and the regular records in the data that the phone sends and locks (PRIV-7, PRD 5.2). The part about the data that the server can see SHALL tell that the server sees the use of bills or regular records and the number of these changes, but not their content. The app SHALL send none of them before the consent.

#### Scenario: Read the consent
- **GIVEN** the user has records, limits and bills and did not start the sync
- **WHEN** the consent page opens
- **THEN** the sent data and the data that the server cannot read name "tagihan" and "transaksi rutin", and the second one also names "pembayaran"
- **AND** the data that the server can see names the use of bills or regular records and the number of these changes, and tells "bukan isinya"

#### Scenario: Refuse the consent
- **WHEN** the user taps "Tetap di HP ini"
- **THEN** the server has no bill, payment or schedule, and all of them work on the phone
