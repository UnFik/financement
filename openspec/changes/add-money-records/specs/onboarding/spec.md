# Spec Delta

## Purpose

Explains the app in three short steps at the first start and helps a user to make the first wallet. A user can skip each step and start immediately.

## ADDED Requirements

### Requirement: The introduction shows only at the first start
The app SHALL show the introduction of three steps at the first start (UMUM-2). The introduction SHALL be complete after "Mulai mencatat" or "Lewati". After that, the app SHALL open Beranda at each start. The app SHALL NOT show Beranda before it knows which of the two pages is correct. The back button SHALL NOT open a completed introduction.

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

### Requirement: Step 1 tells what the app does
Step 1 SHALL explain the use of the app before it asks for something (UMUM-2).

#### Scenario: Read step 1
- **WHEN** step 1 opens
- **THEN** the page shows "Catat uang, tahu sisanya.", "Catat dalam beberapa detik", "Pantau anggaran dan tagihan" and "Bisa dipakai tanpa internet"
- **AND** the button "Mulai" opens step 2

### Requirement: Step 2 tells where the data is
Step 2 SHALL tell the user that the data stays on the phone and that the app can lose it without an account (PRD 5.1).

#### Scenario: Read step 2
- **WHEN** step 2 opens
- **THEN** the page shows "2/3", "Datamu disimpan di HP ini", "Tidak perlu akun untuk mulai" and "Tidak dijual dan tidak untuk iklan"
- **AND** the page shows "Tanpa akun, data bisa hilang bila HP rusak atau app dihapus. Buat akun kapan saja untuk cadangan."
- **AND** the button "Lanjut" opens step 3

### Requirement: Step 3 makes the first wallet
Step 3 SHALL let the user select the type, the opening balance, the name and the balance date of the first wallet (PRD 2.1). At first, the type SHALL be "Tunai", the amount Rp 0 and the date the current day. The rules for the fields SHALL be the same as on "Tambah dompet", also for a name of more than 50 characters and for a day after the current day.

#### Scenario: Make the first wallet
- **GIVEN** step 3 shows "3/3" and "Dompet pertama"
- **WHEN** the user enters Rp 500.000 in "Saldo awal", enters "Uang harian" in "Nama dompet" and taps "Mulai mencatat"
- **THEN** Beranda shows "Saldo pribadi" Rp 500.000 and the wallet "Uang harian"

#### Scenario: Start without money
- **GIVEN** step 3 has the name "Uang harian" and the amount Rp 0
- **WHEN** the user taps "Mulai mencatat"
- **THEN** the app accepts Rp 0, and Beranda shows "Saldo pribadi" Rp 0

### Requirement: A user can skip each step
Each step SHALL have "Lewati". "Lewati" SHALL complete the introduction and open Beranda (UMUM-2). "Lewati" SHALL make the wallet "Tunai" with the type "Tunai", Rp 0 and the current day (PRD 2.1). The user SHALL be able to enter the opening balance of this wallet at any later time. Input on step 3 that the user did not save SHALL NOT go into this wallet.

#### Scenario: Skip step 1
- **WHEN** the user taps "Lewati" on step 1
- **THEN** Beranda opens and shows "Saldo pribadi" Rp 0, the wallet "Tunai" with Rp 0 and "Belum ada catatan"

#### Scenario: Skip step 3 after some input
- **GIVEN** the user entered Rp 500.000 and "Uang harian" on step 3
- **WHEN** the user taps "Lewati"
- **THEN** Beranda shows "Saldo pribadi" Rp 0 and the wallet "Tunai", and there is no wallet "Uang harian"

#### Scenario: Two fast taps on "Lewati"
- **WHEN** the user taps "Lewati" two times quickly
- **THEN** the app makes one wallet "Tunai" (CAT-8)

#### Scenario: Enter the opening balance later
- **GIVEN** the user skipped the introduction, and "Tunai" has an expense of Rp 25.500 and a balance of −Rp 25.500
- **WHEN** the user opens "Tunai" from "Dompet", taps "Ubah dompet", enters Rp 100.000 in "Saldo awal" and taps "Simpan"
- **THEN** the balance of "Tunai" is Rp 74.500

### Requirement: The introduction asks for no permission and no account
The introduction SHALL NOT ask for the camera, for notifications, for a PIN, for a budget or for an account (UMUM-2).

#### Scenario: Go through all steps
- **WHEN** the user goes through the three steps to Beranda
- **THEN** the phone shows no question for a permission, and the app asks for no account and no PIN
