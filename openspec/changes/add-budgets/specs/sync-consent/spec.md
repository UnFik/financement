# Spec Delta

## ADDED Requirements

### Requirement: The consent includes the budgets
The consent page SHALL name the limits, the start day and the refunds in the data that the phone sends and locks (PRIV-7, PRD 5.2). The app SHALL send none of them before the consent.

#### Scenario: Read the consent
- **GIVEN** the user has records and limits and did not start the sync
- **WHEN** the consent page opens
- **THEN** the page names the budget data in the part about the sent data and in the part that the server cannot read (text in work)

#### Scenario: Refuse the consent
- **WHEN** the user taps "Tetap di HP ini"
- **THEN** the server has no limit, start day or refund, and all of them work on the phone
