# Spec Delta

## ADDED Requirements

### Requirement: The consent includes the budgets
The consent page SHALL name the limits, the start day and the refunds in the data that the phone sends and locks (PRIV-7, PRD 5.2). The part about the data that the server can see SHALL tell that the server sees the use of budgets or refunds and the number of these changes, but not their content. The app SHALL send none of them before the consent.

#### Scenario: Read the consent
- **GIVEN** the user has records and limits and did not start the sync
- **WHEN** the consent page opens
- **THEN** the sent data has "40 catatan dan saldonya, batas anggaran, awal bulan, serta pengembalian dana" for 40 records
- **AND** the data that the server cannot read has "batas anggaran, awal bulan, dan pengembalian dana"
- **AND** the data that the server can see names the use of budgets or refunds and the number of these changes

#### Scenario: Refuse the consent
- **WHEN** the user taps "Tetap di HP ini"
- **THEN** the server has no limit, start day or refund, and all of them work on the phone
