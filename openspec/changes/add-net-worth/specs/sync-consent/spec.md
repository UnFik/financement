# Spec Delta

## ADDED Requirements

### Requirement: The consent includes the net worth
The consent page SHALL name the savings targets, debts, receivables and investments in the data that the phone sends and locks (PRIV-7, PRD 5.2). The part about the data that the server can see SHALL tell that the server sees the use of this part and the number of its changes, but not the content. The app SHALL send none of them before the consent.

#### Scenario: Read the consent
- **GIVEN** the user has a debt and an investment and did not start the sync
- **WHEN** the consent page opens
- **THEN** the sent data and the data that the server cannot read name "target tabungan", "utang", "piutang" and "investasi"
- **AND** the data that the server can see tells "bukan isinya"

#### Scenario: Refuse the consent
- **WHEN** the user taps "Tetap di HP ini"
- **THEN** the server has no target, debt, receivable or investment, and all of them work on the phone
