# Spec Delta

## Purpose

Lets a user move money between two of their wallets as one event. A transfer is not income and not an expense. Only its fee is an expense.

## ADDED Requirements

### Requirement: A transfer moves the same amount between two wallets
The app SHALL decrease the balance of the source wallet and increase the balance of the destination wallet by the same amount (CAT-3, PRD 4.3). A transfer SHALL NOT change "Masuk" and "Keluar" on Beranda. A transfer between two wallets that are not credit cards SHALL NOT change "Saldo pribadi".

#### Scenario: Transfer without a fee
- **GIVEN** "Rekening Utama" has Rp 1.000.000, "Tunai" has Rp 200.000, and "Masuk" and "Keluar" of December are Rp 0
- **WHEN** the user saves the transfer "Tarik tunai" of Rp 50.000 from "Rekening Utama" to "Tunai"
- **THEN** "Rekening Utama" has Rp 950.000 and "Tunai" has Rp 250.000
- **AND** "Saldo pribadi" stays Rp 1.200.000, and "Masuk" and "Keluar" on Beranda stay Rp 0

### Requirement: The transfer form has two wallets and no category
The form "Transfer" SHALL show "Dari" and "Ke" for the two wallets, and "Biaya transfer" in place of the category (CAT-12). The app SHALL require an amount and a name (CAT-2, CAT-11). The app SHALL NOT ask for a category.

#### Scenario: Open the transfer form
- **WHEN** the user selects "Transfer" from the title of the form
- **THEN** the form shows "Dari", "Ke" and "Biaya transfer" with "Tidak ada", and it shows no category

#### Scenario: Nothing is filled in
- **GIVEN** the form "Transfer" is new
- **WHEN** the user taps "Simpan"
- **THEN** the form shows "Isi nominal di atas nol" and "Isi nama dulu, misalnya Tarik tunai" at the same time
- **AND** the app makes no transfer, and the two wallets stay in the form

### Requirement: The fee is a separate expense
The app SHALL let a user enter an optional fee on "Biaya transfer". The source wallet SHALL pay the amount and the fee. The app SHALL count only the fee as an expense (CAT-4). Before the user saves, the form SHALL show the fee and the total that leaves the source wallet.

#### Scenario: Transfer with a fee
- **GIVEN** "Rekening Utama" has Rp 1.000.000, "Tunai" has Rp 200.000, and "Masuk" and "Keluar" of December are Rp 0
- **WHEN** the user enters a transfer of Rp 50.000 from "Rekening Utama" to "Tunai" with a fee of Rp 2.500
- **THEN** the form shows "Rp 2.500" and "Total berkurang Rp 52.500"
- **AND** after "Simpan", "Rekening Utama" has Rp 947.500, "Tunai" has Rp 250.000, "Keluar" is Rp 2.500 and "Masuk" is Rp 0

#### Scenario: Remove the fee before the save
- **GIVEN** the form has a transfer of Rp 50.000 with a fee of Rp 2.500
- **WHEN** the user opens "Biaya transfer", sees "Dicatat sebagai pengeluaran Biaya admin." and taps "Hapus biaya"
- **THEN** "Biaya transfer" shows "Tidak ada", and the amount, the name and the two wallets stay the same

#### Scenario: Transfer without a fee
- **GIVEN** "Biaya transfer" shows "Tidak ada"
- **WHEN** the user saves the transfer
- **THEN** the app makes no expense

### Requirement: The fee is a visible record with a link to its transfer
The app SHALL save the fee as its own expense with a link to its transfer (PRD 4.3). "Transaksi" SHALL show the transfer and the fee as two rows on the same day. The app SHALL give the fee the built-in category "Biaya admin" (CAT-13), also when the user changed the name of this category or archived it.

#### Scenario: Two rows for one transfer
- **GIVEN** the user saved the transfer "Tarik tunai" of Rp 50.000 with a fee of Rp 2.500 on 21 December 2026
- **WHEN** the user opens "Transaksi"
- **THEN** 21 December has the row "Tarik tunai" with Rp 50.000 without a sign, and the row "Biaya transfer" with −Rp 2.500

#### Scenario: The category of the fee
- **GIVEN** the user saved the transfer "Tarik tunai" of Rp 50.000 with a fee of Rp 2.500
- **WHEN** the user selects the category "Biaya admin" in the filter of "Transaksi"
- **THEN** the page shows "Biaya transfer" with −Rp 2.500 and does not show "Tarik tunai"

#### Scenario: The category of the fee has a new name
- **GIVEN** the user changed the name "Biaya admin" to "Biaya bank" and archived this category
- **WHEN** the user saves a transfer of Rp 50.000 with a fee of Rp 2.500
- **THEN** the app saves the transfer and the fee, and the fee has the category "Biaya bank"

### Requirement: The fee always follows its transfer
The app SHALL change, delete and restore a fee only together with its transfer (CAT-4, PRD 4.3). A tap on the row of the fee SHALL open the detail of the transfer. The fee SHALL have no change button and no delete button of its own.

#### Scenario: Tap the row of the fee
- **GIVEN** "Transaksi" has the rows "Tarik tunai" and "Biaya transfer"
- **WHEN** the user taps "Biaya transfer"
- **THEN** the detail of the transfer "Tarik tunai" opens and shows the fee of Rp 2.500

#### Scenario: Change the date of the transfer
- **GIVEN** the transfer "Tarik tunai" and its fee are on 21 December 2026
- **WHEN** the user changes the date of the transfer to 20 December 2026
- **THEN** the transfer and the fee are on 20 December 2026

### Requirement: The two wallets are different
The app SHALL NOT let a user select the same wallet as "Dari" and "Ke" (PRD 4.3). The panel SHALL show the wallet of the other side with a text and without a possible selection. The data part of the app SHALL also refuse a transfer with two equal wallets.

#### Scenario: The wallet of the other side
- **GIVEN** the form has Rp 50.000, "Tarik tunai" and "Dari" "Rekening Utama"
- **WHEN** the user opens the choices for "Ke" and taps "Rekening Utama"
- **THEN** the row shows "Sudah dipakai di Dari", "Ke" does not change, and Rp 50.000 and "Tarik tunai" stay in the form

#### Scenario: The user has one wallet
- **GIVEN** "Tunai" is the only wallet
- **WHEN** the user opens the form "Transfer"
- **THEN** "Ke" shows "Pilih dompet", and the app shows "Transfer perlu dua dompet", "Tambah satu dompet dulu.", "Tambah dompet" and "Batal"
- **AND** "Simpan" makes no transfer

### Requirement: A user can change the direction of a transfer
The app SHALL show the button "Tukar Dari dan Ke" between "Dari" and "Ke" when the two sides have a wallet, on the form of a new transfer and on "Ubah transaksi" (owner decision 90). A tap SHALL exchange the two wallets and SHALL keep the amount, the name, the date and the fee. The app SHALL take the fee from the new "Dari".

#### Scenario: The first cash withdrawal with two wallets
- **GIVEN** the only wallets are "Tunai" with Rp 200.000 and "Rekening Utama" with Rp 1.000.000, and the form has "Dari" "Tunai", "Ke" "Rekening Utama", Rp 50.000 and a fee of Rp 2.500
- **WHEN** the user taps "Tukar Dari dan Ke" and saves
- **THEN** "Rekening Utama" has Rp 947.500 and "Tunai" has Rp 250.000

#### Scenario: The user has one wallet
- **GIVEN** "Tunai" is the only wallet
- **WHEN** the user opens the form "Transfer"
- **THEN** the button "Tukar Dari dan Ke" does not show

### Requirement: A transfer from before the opening balance moves each affected wallet
When the date of a transfer is before the balance date of one or two of its wallets, the app SHALL ask the same question as for an expense, and SHALL save nothing before the answer (PRD 4.4). The app SHALL move the opening balance of only the wallets that have a later balance date. The design has no text for two wallets (text in work).

#### Scenario: The two wallets have a later balance date
- **GIVEN** the opening balance is Rp 1.000.000 for "Rekening Utama" and Rp 200.000 for "Tunai", the two on 21 December 2026, and there are no records
- **WHEN** the user saves a transfer of Rp 50.000 with a fee of Rp 2.500 on 19 December 2026 from "Rekening Utama" to "Tunai" and moves the opening balances
- **THEN** the opening balances are Rp 1.052.500 for "Rekening Utama" and Rp 150.000 for "Tunai", the two on 19 December 2026
- **AND** the balances stay Rp 1.000.000 and Rp 200.000

#### Scenario: Only the destination has a later balance date
- **GIVEN** "Rekening Utama" has Rp 1.000.000 with the balance date 1 December 2026, and "Tunai" has Rp 200.000 with the balance date 21 December 2026
- **WHEN** the user saves a transfer of Rp 50.000 on 19 December 2026 and moves the opening balance
- **THEN** the opening balance of "Tunai" is Rp 150.000 on 19 December 2026, and its balance stays Rp 200.000
- **AND** the opening balance of "Rekening Utama" does not change, and its balance is Rp 950.000

### Requirement: A change of a transfer updates the two wallets
The app SHALL let a user change the amount, the name, the date, the two wallets and the fee of a transfer. The app SHALL calculate the two balances again after a change (CAT-5, PRD 4.3).

#### Scenario: Change the amount
- **GIVEN** "Rekening Utama" has Rp 950.000 and "Tunai" has Rp 250.000 after a transfer of Rp 50.000
- **WHEN** the user changes the amount to Rp 60.000
- **THEN** "Rekening Utama" has Rp 940.000 and "Tunai" has Rp 260.000

#### Scenario: Change the destination
- **GIVEN** "Rekening Utama" has Rp 950.000, "Tunai" has Rp 250.000 and "Dompet digital" has Rp 0 after the same transfer
- **WHEN** the user changes "Ke" from "Tunai" to "Dompet digital"
- **THEN** "Tunai" has Rp 200.000, "Dompet digital" has Rp 50.000 and "Rekening Utama" stays Rp 950.000

#### Scenario: Change the fee
- **GIVEN** "Rekening Utama" has Rp 947.500 after a transfer of Rp 50.000 with a fee of Rp 2.500
- **WHEN** the user opens the transfer and changes the fee to Rp 5.000
- **THEN** "Rekening Utama" has Rp 945.000, and "Keluar" is Rp 2.500 more than before the change

#### Scenario: Remove the fee of a saved transfer
- **GIVEN** "Rekening Utama" has Rp 947.500 after a transfer of Rp 50.000 with a fee of Rp 2.500
- **WHEN** the user opens the transfer, taps "Hapus biaya" and saves the change
- **THEN** "Rekening Utama" has Rp 950.000, and "Transaksi" has no row "Biaya transfer" for this transfer

### Requirement: A transfer goes to the trash and comes back as one event
The app SHALL delete and restore the two sides of a transfer and its fee together (PRD 4.3, CAT-6). The trash SHALL show the transfer as one row.

#### Scenario: Delete and restore a transfer with a fee
- **GIVEN** "Rekening Utama" has Rp 947.500, "Tunai" has Rp 250.000 and "Keluar" is Rp 2.500 after a transfer of Rp 50.000 with a fee of Rp 2.500
- **WHEN** the user deletes the transfer
- **THEN** "Rekening Utama" has Rp 1.000.000, "Tunai" has Rp 200.000 and "Keluar" is Rp 0, and the trash has one row for the transfer
- **AND** after a restore, "Rekening Utama" has Rp 947.500, "Tunai" has Rp 250.000 and "Keluar" is Rp 2.500 again

### Requirement: The payment of a credit card is a transfer
A purchase with a credit card SHALL be an expense one time, on the day of the purchase. The payment of the card SHALL be a transfer to the card and SHALL NOT be a second expense (CAT-10). The app SHALL show the owed amount with the word "Terutang".

#### Scenario: Buy with a credit card
- **GIVEN** "Kartu pribadi" has an owed amount of Rp 500.000, and "Keluar" of December is Rp 0
- **WHEN** the user saves an expense of Rp 100.000 with the wallet "Kartu pribadi"
- **THEN** the card shows "Terutang Rp 600.000", "Keluar" is Rp 100.000, and "Saldo pribadi" stays the same

#### Scenario: Pay the credit card
- **GIVEN** "Kartu pribadi" has an owed amount of Rp 600.000, "Rekening Utama" has Rp 1.000.000, and "Keluar" of December is Rp 100.000
- **WHEN** the user saves a transfer of Rp 600.000 from "Rekening Utama" to "Kartu pribadi"
- **THEN** the card shows "Terutang Rp 0", "Rekening Utama" has Rp 400.000, and "Keluar" stays Rp 100.000
- **AND** "Saldo pribadi" is Rp 600.000 less, because the money left "Rekening Utama"
