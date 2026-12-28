# Spec Delta

## Purpose

Lets a user keep the money of each place in its own wallet: cash, a bank account, a digital wallet or a credit card. The app calculates each balance from the opening balance and the records, so that a user can check it and trust it.

## ADDED Requirements

### Requirement: A user can make a wallet
The app SHALL let a user make a wallet with an opening balance, a name, a type and a balance date (PRD 2.1). The types SHALL be "Tunai", "Rekening bank", "Dompet digital" and "Kartu kredit". The opening balance SHALL start at Rp 0, and the app SHALL accept Rp 0. The balance date SHALL start at the current day, and the app SHALL NOT accept a day after the current day.

#### Scenario: Make a cash wallet
- **GIVEN** the page "Dompet" is open
- **WHEN** the user taps "Tambah dompet", enters Rp 100.000 in "Saldo awal", enters "Uang harian" in "Nama", selects "Tunai" and taps "Simpan"
- **THEN** the list "Dompetmu" has the wallet "Uang harian" with Rp 100.000

#### Scenario: Make a wallet without money
- **WHEN** the user makes a wallet and does not change the opening balance
- **THEN** the app saves the wallet with Rp 0

#### Scenario: Make a credit card
- **WHEN** the user selects the type "Kartu kredit"
- **THEN** the label of the amount is "Saldo awal terutang"

#### Scenario: Select the type
- **WHEN** the user opens "Jenis dompet"
- **THEN** the app shows "Tunai" with "Uang yang kamu pegang", "Rekening bank" with "Saldo di bank", "Dompet digital" with "Saldo di aplikasi pembayaran" and "Kartu kredit" with "Dicatat sebagai utang"

### Requirement: A wallet has a name
The app SHALL refuse a wallet with an empty name, a name with only spaces or a name of more than 50 characters. The app SHALL NOT count or save spaces at the edges of the name. The app SHALL show a message next to the field and SHALL keep all input (CAT-2).

#### Scenario: The name is empty
- **GIVEN** the user entered Rp 100.000 in "Saldo awal" and selected "Tunai"
- **WHEN** the user taps "Simpan" without a name
- **THEN** the app shows a message next to "Nama" (text in work) and makes no wallet
- **AND** the amount, the type and the date stay in the form

#### Scenario: A name of 50 characters
- **WHEN** the user makes a wallet with the name "Tabungan liburan keluarga ke Yogyakarta tahun 2027" (50 characters)
- **THEN** the app saves the wallet with the full name

#### Scenario: A name of 51 characters
- **WHEN** the user enters the name "Tabungan liburan keluarga ke Yogyakarta, tahun 2027" (51 characters) and taps "Simpan"
- **THEN** the app shows a message next to "Nama" (text in work) and makes no wallet
- **AND** the full name stays in the field, and the app does not cut it

### Requirement: Two wallets cannot have the same name
The app SHALL refuse a wallet name that a different wallet has, also when that wallet is archived. The app SHALL compare the names without spaces at the edges and without a difference between capital and small letters. This rule SHALL apply when the user makes a wallet and when the user changes its name.

#### Scenario: The same name with small letters
- **GIVEN** the wallet "BCA" exists
- **WHEN** the user makes a wallet with the name " bca "
- **THEN** the app shows a message next to "Nama" (text in work) and makes no wallet
- **AND** the other input stays in the form

#### Scenario: The same name as an archived wallet
- **GIVEN** the wallet "Uang harian" is archived
- **WHEN** the user makes a wallet with the name "Uang harian"
- **THEN** the app shows a message next to "Nama" (text in work) and makes no wallet

#### Scenario: Change only the capital letters of a name
- **GIVEN** the wallet "bca" exists
- **WHEN** the user changes its name to "BCA" and taps "Simpan"
- **THEN** the app saves the name "BCA"

### Requirement: The app calculates each balance from the records
The app SHALL calculate the balance of a wallet from its opening balance and all its records that are not in the trash (CAT-1, PRD 4.4). The app SHALL accept a balance below zero, because the app only keeps records.

#### Scenario: An expense decreases the balance
- **GIVEN** a wallet with an opening balance of Rp 100.000
- **WHEN** the user saves an expense of Rp 25.500 from this wallet
- **THEN** the balance of the wallet is exactly Rp 74.500

#### Scenario: An income increases the balance
- **GIVEN** a wallet with a balance of Rp 74.500
- **WHEN** the user saves an income of Rp 50.000 to this wallet
- **THEN** the balance of the wallet is exactly Rp 124.500

#### Scenario: The balance goes below zero
- **GIVEN** a wallet with a balance of Rp 10.000
- **WHEN** the user saves an expense of Rp 25.500 from this wallet
- **THEN** the app saves the record and shows the balance −Rp 15.500

### Requirement: A user can see the calculation of a balance
The app SHALL show the calculation of a balance on one page: "Saldo sekarang", "Saldo awal" with its date, the money in, the money out and the records (CAT-1, PRD 4.4). When the wallet has an adjustment, the page SHALL also show "Penyesuaian" with the sum of all adjustments and its sign. This page SHALL open after the user makes a wallet, and after a tap on the balance on the page of a wallet.

#### Scenario: Calculation of the example in the PRD
- **GIVEN** a wallet with an opening balance of Rp 100.000 on 21 December 2026 and one expense "Makan" of Rp 25.500 on the same day
- **WHEN** the user opens the page of the wallet and taps the balance
- **THEN** the page shows "Saldo sekarang" Rp 74.500, "Saldo awal, 21 Des" Rp 100.000 and "Keluar" −Rp 25.500

#### Scenario: Calculation of a new wallet
- **WHEN** the user saves a new wallet with an opening balance of Rp 100.000
- **THEN** the page shows "Saldo sekarang" Rp 100.000 and no record
- **AND** the page does not show "Penyesuaian"

#### Scenario: Calculation after an adjustment
- **GIVEN** a wallet with an opening balance of Rp 100.000 and one expense of Rp 25.500
- **WHEN** the user adjusts the balance to Rp 64.500 and opens the calculation
- **THEN** the page shows "Saldo sekarang" Rp 64.500, "Saldo awal" Rp 100.000, "Keluar" −Rp 25.500 and "Penyesuaian" −Rp 10.000

### Requirement: "Saldo pribadi" is the total of the personal wallets
The app SHALL show the sum of the balances of all wallets with the type "Tunai", "Rekening bank" or "Dompet digital" as "Saldo pribadi" (UMUM-1). The app SHALL NOT include a credit card in this total, because the card shows money that the user owes (KAY-1).

#### Scenario: Total of three wallets
- **GIVEN** "Rekening Utama" has Rp 24.800.000, "Dompet digital" has Rp 2.150.000 and "Tunai" has Rp 1.450.000
- **WHEN** the user opens "Dompet"
- **THEN** "Saldo pribadi" is Rp 28.400.000

#### Scenario: A credit card does not change the total
- **GIVEN** the three wallets have Rp 28.400.000 in total, and the credit card "Kartu pribadi" has an owed amount of Rp 500.000
- **WHEN** the user opens "Dompet"
- **THEN** "Saldo pribadi" is Rp 28.400.000
- **AND** the page shows "Utang kartu kredit tidak mengurangi Saldo pribadi."

#### Scenario: A purchase with the card
- **GIVEN** "Kartu pribadi" has an owed amount of Rp 500.000, and "Saldo pribadi" is Rp 28.400.000
- **WHEN** the user saves an expense of Rp 100.000 from "Kartu pribadi"
- **THEN** the owed amount is Rp 600.000, and "Saldo pribadi" stays Rp 28.400.000

### Requirement: A credit card shows its owed amount
The app SHALL show the balance of a credit card as "Terutang" with an amount without a minus sign (CAT-10). This rule SHALL apply on "Dompet", on the page of the card and in the choices of a wallet.

#### Scenario: Owed amount of a card
- **GIVEN** the user made the card "Kartu pribadi" with "Saldo awal terutang" Rp 500.000
- **WHEN** the user opens "Dompet"
- **THEN** the row of the card is "Kartu kredit, Kartu pribadi, Terutang Rp 500.000"

#### Scenario: The user pays more than the owed amount
- **GIVEN** "Kartu pribadi" has an owed amount of Rp 500.000
- **WHEN** the user saves a transfer of Rp 550.000 from "Rekening Utama" to "Kartu pribadi"
- **THEN** the app saves the transfer, and the card shows "Lebih bayar Rp 50.000"
- **AND** "Saldo pribadi" is Rp 550.000 less

### Requirement: The list shows each wallet
The page "Dompet" SHALL show the number of wallets, and the type, the name and the balance of each active wallet (PRD 2.1). When the name of a wallet is the same as its type, the app SHALL show this text one time (owner decision 92). The list SHALL have the order in which the user made the wallets. When there are archived wallets, the page SHALL also show the row "Diarsipkan" with their number.

#### Scenario: List of three wallets
- **GIVEN** the user made "Rekening Utama", "Dompet digital" and "Tunai" in this order
- **WHEN** the user opens "Dompet"
- **THEN** the page shows "Dompetmu" and "3 dompet"
- **AND** the rows are "Rekening bank, Rekening Utama, Rp 24.800.000", "Dompet digital, Rp 2.150.000" and "Tunai, Rp 1.450.000"

### Requirement: The app shows the share of each wallet
The page "Dompet" SHALL show the share of each wallet, but not of a credit card, as a bar and as a whole percentage in text (UANG-7, AKSES-7). The sum of the percentages SHALL be 100%. The app SHALL give a rounding difference to the largest remainder, and at equal remainders to the first wallet of the list.

#### Scenario: Shares of three wallets
- **GIVEN** the balances are Rp 24.800.000, Rp 2.150.000 and Rp 1.450.000
- **WHEN** the user opens "Dompet"
- **THEN** the texts show 87%, 8% and 5%

#### Scenario: Three equal balances
- **GIVEN** three wallets have Rp 100.000 each
- **WHEN** the user opens "Dompet"
- **THEN** the texts show 34%, 33% and 33%

### Requirement: The app shows no misleading share
When a wallet has money and its percentage is 0, the text SHALL be "Kurang dari 1%". The app SHALL show no shares when "Saldo pribadi" is Rp 0 or less, or when the balance of a wallet that is not a credit card is below zero.

#### Scenario: A very small share
- **GIVEN** "Rekening Utama" has Rp 24.800.000 and "Uang harian" has Rp 10.000
- **WHEN** the user opens the page of "Uang harian"
- **THEN** the page shows "Kurang dari 1% dari saldo pribadi"

#### Scenario: A credit card has no share
- **GIVEN** "Tunai" has Rp 1.450.000, and "Kartu pribadi" has an owed amount of Rp 500.000
- **WHEN** the user opens "Dompet"
- **THEN** "Tunai" has 100%, and "Kartu pribadi" has no bar and no percentage

#### Scenario: The total is zero
- **GIVEN** the only wallet has Rp 0
- **WHEN** the user opens "Dompet"
- **THEN** the page shows "Saldo pribadi" Rp 0 and no bar and no percentage

### Requirement: The page of a wallet shows its balance and its records
The page of a wallet SHALL show its balance, its share of "Saldo pribadi" and its records by day, with the category below the name. It SHALL show "Masuk" and "Keluar" of the current month. These two amounts SHALL include transfers, and the heading SHALL say so (CAT-3).

#### Scenario: Money in and money out of one wallet
- **GIVEN** in December "Tunai" got a transfer of Rp 1.000.000 and had expenses of Rp 312.000
- **WHEN** the user opens "Tunai"
- **THEN** the page shows "Desember, termasuk transfer", "Masuk" +Rp 1.000.000 and "Keluar" −Rp 312.000

#### Scenario: A wallet without records
- **WHEN** the user opens a wallet that has no records
- **THEN** "Masuk" and "Keluar" are Rp 0
- **AND** the page shows "Belum ada catatan" and "Catatan dompet ini muncul di sini."
- **AND** "Catat transaksi" opens the entry form with this wallet (owner decision 96)

### Requirement: A user can change a wallet
The app SHALL let a user change the opening balance, the balance date, the name and the type of a wallet on "Ubah dompet" (CAT-5, PRD 4.4). The records SHALL stay the same. All screens SHALL show the new values immediately. The app SHALL check the limit of the opening balance only when the user changes it, and SHALL show the error below the opening balance. The field for the balance date is not in the design (screen in work).

#### Scenario: Change the opening balance
- **GIVEN** a wallet with an opening balance of Rp 1.500.000 and a balance of Rp 1.450.000
- **WHEN** the user changes "Saldo awal" to Rp 1.600.000 and taps "Simpan"
- **THEN** the balance is Rp 1.550.000, and "Saldo pribadi" is Rp 100.000 more than before

#### Scenario: Change the name
- **GIVEN** the wallet "Tunai" has a record "Kopi"
- **WHEN** the user changes the name to "Uang harian" and taps "Simpan"
- **THEN** the record "Kopi" shows the wallet "Uang harian"

#### Scenario: Change the name of a wallet with a very large opening balance
- **GIVEN** a move of the opening balance made an opening balance of Rp 1.000.000.000.999, which is more than the user can enter
- **WHEN** the user changes only the name and taps "Simpan"
- **THEN** the app saves the new name, and the opening balance stays the same

#### Scenario: Change the balance date
- **GIVEN** the current day is 21 December 2026, and a wallet without records has an opening balance of Rp 100.000 on 21 December 2026
- **WHEN** the user changes the balance date to 1 December 2026 and taps "Simpan"
- **THEN** the balance stays Rp 100.000, and the calculation of the balance shows "Saldo awal, 1 Des"

#### Scenario: Enter the opening balance later
- **GIVEN** the user tapped "Lewati" at the first start, and the wallet "Tunai" has an opening balance of Rp 0 and one expense of Rp 25.500
- **WHEN** the user changes "Saldo awal" to Rp 100.000 and taps "Simpan"
- **THEN** the balance is Rp 74.500

### Requirement: The balance date is not after the first record
On "Ubah dompet", the app SHALL refuse a balance date after the date of the first record of the wallet (owner decision 73). The app SHALL show the date of the first record as the latest possible day (text in work). Expenses, income, adjustments and the two sides of a transfer SHALL count as records of the wallet. A record in the trash SHALL NOT count.

#### Scenario: A day after the first record
- **GIVEN** a wallet with a balance date of 1 December 2026 and a first record on 19 December 2026
- **WHEN** the user changes the balance date to 20 December 2026 and taps "Simpan"
- **THEN** the app saves nothing, keeps the input and shows "19 Des" as the latest possible day

#### Scenario: The day of the first record
- **GIVEN** a wallet with a balance date of 1 December 2026 and a first record on 19 December 2026
- **WHEN** the user changes the balance date to 19 December 2026 and taps "Simpan"
- **THEN** the balance date is 19 December 2026, and the balance stays the same

### Requirement: A credit card stays a credit card
The app SHALL let a user change the type of a wallet between "Tunai", "Rekening bank" and "Dompet digital". The app SHALL NOT let a user change one of these types to "Kartu kredit", or "Kartu kredit" to one of these types.

#### Scenario: Change between ordinary types
- **GIVEN** the wallet "GoPay" has the type "Rekening bank" and Rp 150.000
- **WHEN** the user changes the type to "Dompet digital" and taps "Simpan"
- **THEN** the list shows "Dompet digital, GoPay, Rp 150.000"

#### Scenario: The type of an ordinary wallet
- **GIVEN** the wallet "Tunai" has the type "Tunai"
- **WHEN** the user opens the choices of the type on "Ubah dompet"
- **THEN** the user cannot select "Kartu kredit"

#### Scenario: The type of a credit card
- **GIVEN** the wallet "Kartu pribadi" has the type "Kartu kredit"
- **WHEN** the user opens "Ubah dompet"
- **THEN** the user cannot change the type

### Requirement: A user can archive an empty wallet
The app SHALL let a user archive a wallet only when its balance is exactly Rp 0. The app SHALL ask before it archives the wallet (AKSES-6). An archived wallet SHALL NOT be in the list and SHALL NOT be in the choices of a wallet. Its records SHALL stay and SHALL show its name.

#### Scenario: Archive a wallet with Rp 0
- **GIVEN** the user has four wallets, and "Uang harian" has Rp 0 and an old expense "Kopi"
- **WHEN** the user taps "Arsipkan dompet" on "Ubah dompet"
- **THEN** the app asks "Arsipkan Uang harian?" with "Hilang dari daftar dan pilihan dompet. Catatan lama tetap ada.", "Arsipkan" and "Batal"
- **AND** after a tap on "Arsipkan" the page "Dompet" shows "3 dompet" and the row "Diarsipkan" with "1 dompet"
- **AND** "Kopi" stays on "Transaksi" with the wallet "Uang harian"

#### Scenario: The user stops the archive
- **WHEN** the user taps "Batal" in the question "Arsipkan Uang harian?"
- **THEN** the wallet stays in the list

### Requirement: The app gives two ways to empty a wallet
When a user archives a wallet with a balance that is not Rp 0, the app SHALL archive nothing and SHALL show how to make the balance Rp 0. The ways SHALL be a transfer and an adjustment.

#### Scenario: The wallet has money
- **GIVEN** "Tunai" has Rp 1.450.000
- **WHEN** the user taps "Arsipkan dompet"
- **THEN** the app shows "Tunai masih punya saldo", "Kosongkan Rp 1.450.000 dulu, baru dompet ini bisa diarsipkan.", "Pindahkan lewat transfer", "Sesuaikan saldo" and "Batal"
- **AND** "Tunai" stays in the list

#### Scenario: Move the balance with a transfer
- **GIVEN** the app shows "Tunai masih punya saldo" with Rp 1.450.000
- **WHEN** the user taps "Pindahkan lewat transfer"
- **THEN** the transfer form opens with "Pindah saldo", Rp 1.450.000 and "Dari" "Tunai", and the user can change "Ke"
- **AND** after "Simpan" "Tunai" has Rp 0, and the user can archive it

#### Scenario: Remove the balance with an adjustment
- **GIVEN** the app shows "Tunai masih punya saldo" with Rp 1.450.000
- **WHEN** the user taps "Sesuaikan saldo", enters Rp 0 and taps "Simpan penyesuaian"
- **THEN** "Tunai" has Rp 0, and the user can archive it

#### Scenario: The balance is below zero
- **GIVEN** "Dompet digital" has −Rp 15.500
- **WHEN** the user taps "Arsipkan dompet"
- **THEN** the app archives nothing and tells the user to make the balance Rp 0 first (text in work)

#### Scenario: The card has an owed amount
- **GIVEN** "Kartu pribadi" has an owed amount of Rp 500.000
- **WHEN** the user taps "Arsipkan dompet"
- **THEN** the app archives nothing and tells the user to make the owed amount Rp 0 first (text in work)

### Requirement: A user can activate an archived wallet
The page "Diarsipkan" SHALL show each archived wallet with its type and its balance. A tap on "Aktifkan" SHALL put the wallet back in the list and in the choices. Its records SHALL stay the same.

#### Scenario: Activate a wallet
- **GIVEN** the page "Diarsipkan" shows "Tidak muncul di daftar dan pilihan dompet. Catatan lama tetap ada." and the row "Uang harian" with "Tunai · Rp 0"
- **WHEN** the user taps the button with the name "Aktifkan Uang harian lagi"
- **THEN** "Dompet" shows "4 dompet" with "Uang harian", and the row "Diarsipkan" is not on the page
- **AND** the user can select "Uang harian" for a new record

### Requirement: The app activates an archived wallet that gets a balance
When a change, a deletion or a restore of a record gives an archived wallet a balance other than Rp 0, the app SHALL save it and SHALL activate the wallet in the same write (owner decision 72). The app SHALL tell the user the name and the new balance of the wallet (text in work). The wallet SHALL stay active until the user archives it again.

#### Scenario: Delete a record of an archived wallet
- **GIVEN** the archived wallet "Uang harian" has Rp 0 and an old expense "Kopi" of Rp 18.000
- **WHEN** the user deletes "Kopi"
- **THEN** "Kopi" is in the trash, and "Dompet" shows "Uang harian" with Rp 18.000
- **AND** the app tells the user that "Uang harian" is active again with Rp 18.000

#### Scenario: The balance stays Rp 0
- **GIVEN** the archived wallet "Uang harian" has Rp 0 and an old expense "Kopi"
- **WHEN** the user changes only the name of "Kopi"
- **THEN** "Uang harian" stays in the archive, and the app shows no message about the wallet

### Requirement: A move of the opening balance keeps the current balance
When the app moves the opening balance of a wallet to the date of an earlier record, it SHALL also change the amount of the opening balance (PRD 4.4). The current balance SHALL be the same before and after the save. For a new record, the change of the opening balance is thus equal to the effect of the record, in the opposite direction. The app SHALL accept an opening balance below zero as a result.

#### Scenario: Move for an old expense
- **GIVEN** a wallet with an opening balance of Rp 100.000 on 21 December 2026 and no records
- **WHEN** the user saves an expense of Rp 25.500 on 19 December 2026 and moves the opening balance
- **THEN** the opening balance is Rp 125.500 on 19 December 2026, and the balance stays Rp 100.000

#### Scenario: Move for an old income
- **GIVEN** a wallet with an opening balance of Rp 100.000 on 21 December 2026 and no records
- **WHEN** the user saves an income of Rp 50.000 on 19 December 2026 and moves the opening balance
- **THEN** the opening balance is Rp 50.000 on 19 December 2026, and the balance stays Rp 100.000

#### Scenario: Move for an old purchase with a credit card
- **GIVEN** a credit card with "Saldo awal terutang" Rp 500.000 on 21 December 2026 and no records
- **WHEN** the user saves an expense of Rp 100.000 on 19 December 2026 and moves the opening balance
- **THEN** "Saldo awal terutang" is Rp 400.000 on 19 December 2026, and the card stays at "Terutang Rp 500.000"

### Requirement: A user can correct a balance with an adjustment
The app SHALL let a user enter the real balance of a wallet on "Sesuaikan saldo" (PRD 4.4). The app SHALL show the recorded balance and the difference before the user saves. The app SHALL save the difference as a visible record "Penyesuaian saldo" on the current day.

#### Scenario: The real balance is lower
- **GIVEN** the recorded balance of "Tunai" is Rp 1.450.000
- **WHEN** the user enters Rp 1.440.000 in "Saldo sebenarnya"
- **THEN** the page shows "Saldo tercatat" Rp 1.450.000, "Penyesuaian" −Rp 10.000 and "Saldo turun"
- **AND** after a tap on "Simpan penyesuaian" the balance is Rp 1.440.000, and "Transaksi" has the record "Penyesuaian saldo"

#### Scenario: The real balance is higher
- **GIVEN** the recorded balance of "Tunai" is Rp 1.450.000
- **WHEN** the user enters Rp 1.460.000 and taps "Simpan penyesuaian"
- **THEN** the page showed "Penyesuaian" +Rp 10.000 and "Saldo naik", and the balance is Rp 1.460.000

#### Scenario: The wallet is empty
- **GIVEN** the recorded balance of "Tunai" is Rp 5.000
- **WHEN** the user enters Rp 0 and taps "Simpan penyesuaian"
- **THEN** the app accepts Rp 0, and the balance is Rp 0

#### Scenario: There is no difference
- **GIVEN** the recorded balance of "Tunai" is Rp 1.450.000
- **WHEN** the user enters Rp 1.450.000 and taps "Simpan penyesuaian"
- **THEN** the app makes no record, and the balance stays the same

#### Scenario: The card is overpaid
- **GIVEN** the user paid Rp 50.000 more than the owed amount of "Kartu pribadi"
- **WHEN** the user opens "Sesuaikan saldo"
- **THEN** the page shows "Lebih bayar tercatat" Rp 50.000 without a minus sign (owner decision 99)
- **AND** after an adjustment, "Detail transaksi" shows the same words

#### Scenario: The detail of an adjustment of a card
- **GIVEN** an adjustment made the debt of "Kartu pribadi" Rp 50.000 higher
- **WHEN** the user opens the detail of this adjustment
- **THEN** the detail shows "Rp 50.000" without a sign and "Utang naik" (owner decision 100)
- **AND** the row on "Transaksi" shows −Rp 50.000

### Requirement: An adjustment is not income and not an expense
The app SHALL NOT count an adjustment in "Masuk", in "Keluar" or in the total of a day (PRD 4.4). This rule SHALL apply to all screens.

#### Scenario: The totals stay the same
- **GIVEN** Beranda shows "Masuk" Rp 5.000.000 and "Keluar" Rp 50.000
- **WHEN** the user saves an adjustment of −Rp 10.000
- **THEN** "Masuk" and "Keluar" on Beranda and on the page of the wallet stay the same
- **AND** the total of the current day on "Transaksi" stays the same

### Requirement: The page gives one next step when there is no wallet
The page "Dompet" SHALL explain one next step when the user has no active wallet (UMUM-3). When there are archived wallets, the row "Diarsipkan" SHALL stay on the page.

#### Scenario: No wallet
- **GIVEN** the user has no wallet
- **WHEN** the user opens "Dompet"
- **THEN** the page shows "Belum ada dompet", "Mulai dengan saldo yang kamu miliki." and the button "Tambah dompet"
- **AND** the button opens "Tambah dompet"
