# Spec Delta

## MODIFIED Requirements

### Requirement: The introduction shows only at the first start
The app SHALL show the introduction of three steps at the first start (UMUM-2). The introduction SHALL be complete after "Mulai mencatat" or "Lewati", or after the user opens the records of an account that has a wallet (SINK-16). After that, the app SHALL open Beranda at each start. The app SHALL NOT show Beranda before it knows which of the two pages is correct. The back button SHALL NOT open a completed introduction.

#### Scenario: First start
- **GIVEN** the app is new on the phone
- **WHEN** the user opens the app
- **THEN** step 1 shows "1/3" and "Lewati"

#### Scenario: Next start
- **GIVEN** the user completed or skipped the introduction
- **WHEN** the user opens the app again
- **THEN** Beranda opens, and the introduction does not show before it

#### Scenario: Back after the introduction
- **GIVEN** the user completed or skipped the introduction, and Beranda is open
- **WHEN** the user goes back
- **THEN** the introduction does not open

#### Scenario: The user closes the app on step 2
- **GIVEN** the user is on step 2
- **WHEN** the user closes the app and opens it again
- **THEN** the introduction starts again at step 1

#### Scenario: Open the records of an account from the introduction
- **GIVEN** the app is new on HP B, and the account has 40 records and the wallets "Tunai" and "Rekening Utama"
- **WHEN** the user taps "Sudah punya akun? Masuk", signs in and opens the records
- **THEN** Beranda opens with the two wallets, and the app made no other wallet "Tunai"

#### Scenario: The account has no wallet
- **GIVEN** the app is new on the phone, and the account has no synced data
- **WHEN** the user signs in from the introduction
- **THEN** the introduction continues, and the user can make the first wallet or tap "Lewati"
