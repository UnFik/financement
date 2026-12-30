# Spec Delta

## Purpose

Connects a bill to a budget: the limit comes from the bill, and the payment counts in the period of the due date.

## ADDED Requirements

### Requirement: A new bill makes its own budget
A bill without a selected budget SHALL make an expense category with the name of the bill. Its limit SHALL be the amount of the bill in the budget period of the due date (TAG-10). The payment SHALL go into this category automatically. A bill that is not monthly SHALL add its full amount in the period of its due date (TAG-14).

#### Scenario: The example of the PRD
- **GIVEN** the start day is 25, and today is 1 December 2026
- **WHEN** the user adds "Listrik" Rp 485.000, due on 19 December, without a selected budget
- **THEN** the category "Listrik" has a limit of Rp 485.000 in 25 November to 24 December, and its payment uses this budget

#### Scenario: A yearly bill
- **GIVEN** the start day is 25
- **WHEN** the user adds "Pajak kendaraan" Rp 1.200.000 with "Tahunan" on 15 January
- **THEN** the form shows "Masuk penuh, tidak dibagi 12" and "Rp 1.200.000 di 25 Des – 24 Jan"
- **AND** the limit is Rp 1.200.000 in this period, and the period after it has no limit from this bill

#### Scenario: The name is already a category
- **GIVEN** the category "Internet" exists, active or archived
- **WHEN** the user adds a bill "Internet" with a new budget
- **THEN** the app makes no second category "Internet" and asks for a different name or a different budget: "Kategori Internet sudah ada. Ganti nama atau pilih pos lain."

### Requirement: A budget with only bills has the sum of its bills as its limit
When a category has no limit of the user in a period, its limit SHALL be the sum of the bills that are due in this period (TAG-11). A new, changed, skipped or stopped bill SHALL update this sum. A past period SHALL keep its sum, except for a payment, a skip or a change of its own due date.

#### Scenario: Two bills in one budget
- **GIVEN** "Rumah" has no limit of the user
- **WHEN** the user puts "Listrik" Rp 485.000 and "Internet" Rp 350.000 into "Rumah", and the two are due in the same period
- **THEN** the limit of "Rumah" in this period is Rp 835.000

#### Scenario: One bill changes
- **GIVEN** the limit of Rp 835.000
- **WHEN** the user changes "Internet" to Rp 375.000 with "Periode ini saja"
- **THEN** the limit is Rp 860.000 in this period and Rp 835.000 in the next one

### Requirement: The app asks when the budget already has a limit
When the selected category has a limit of the user, the app SHALL ask with "Dari", "Ke" and the period: "Tambah batas" or "Tetap" with the current limit (TAG-11). "Tambah batas" SHALL add the bill to the limit. "Tetap" SHALL keep the limit. The answer SHALL stay valid for the later due dates of this bill.

#### Scenario: Add to the limit
- **GIVEN** "Rumah" has a limit of Rp 1.000.000, and "Listrik" is Rp 485.000
- **WHEN** the user puts "Listrik" into "Rumah" and taps "Tambah batas"
- **THEN** the panel showed Rp 1.000.000 and Rp 1.485.000, and the limit is Rp 1.485.000

#### Scenario: Keep the limit
- **WHEN** the user taps "Tetap Rp 1.000.000"
- **THEN** the limit stays Rp 1.000.000, and the payment of Rp 485.000 uses this limit

#### Scenario: The next period has no limit of the user
- **GIVEN** "Listrik" is in "Rumah", and the user did not copy or add a limit for the next period
- **WHEN** the next period starts
- **THEN** the limit of "Rumah" is Rp 485.000 from the bill, and after a limit of Rp 1.000.000 for "Rumah" it is Rp 1.485.000 with "Tambah batas" or Rp 1.000.000 with "Tetap"

### Requirement: An amount that the user adds goes on top of the bills
When a category has a limit only from bills and the app did not ask about "Tambah batas", an amount that the user types SHALL be an addition to these bills (TAG-11, ANG-9). The page SHALL show "Batas tambahan", "Dari tagihan", "Tambahanmu" and "Batas jadi". After the answer "Tetap", the user SHALL type the full limit. For an addition, the page SHALL say "Hapus tambahan" and not "Hapus batas".

#### Scenario: Add an amount to a budget with only a bill
- **GIVEN** "Listrik" has a limit of Rp 485.000 only from its bill, and it is over this limit by Rp 40.000
- **WHEN** the user taps "Tambah batas" and types Rp 40.000
- **THEN** the page shows "Dari tagihan" Rp 485.000, "Tambahanmu" Rp 40.000 and "Batas jadi" Rp 525.000
- **AND** after "Simpan", the limit is Rp 525.000, and "Listrik" is not over its limit

#### Scenario: The bill changes after the addition
- **GIVEN** the user added Rp 40.000 to the bill of Rp 485.000
- **WHEN** the user pays the changing bill with Rp 512.000
- **THEN** the limit is Rp 552.000

#### Scenario: Remove the addition
- **GIVEN** the limit is Rp 525.000 with an addition of Rp 40.000
- **WHEN** the user taps "Hapus tambahan"
- **THEN** the app asks "Hapus tambahan Listrik?" and says "Batas kembali ke Rp 485.000 dari tagihan."
- **AND** after the confirmation, the limit is Rp 485.000 from the bill, and the app shows "Tambahan Listrik dihapus" and "Batas dari tagihan tetap Rp 485.000"

### Requirement: An unpaid bill is not used money
Before the payment, the budget SHALL show "Terpakai Rp 0", "! Belum dibayar" and the due date for the bill. After the payment, the paid amount SHALL be used and the date of the payment SHALL show (TAG-12). "Anggaran" SHALL show these budgets in the section "Dari tagihan" with their total limit, and the summary SHALL include them.

#### Scenario: One paid and one unpaid bill
- **GIVEN** the four categories have limits of Rp 6.500.000 and a use of Rp 5.508.000, "Listrik" Rp 485.000 is not paid, and "Cicilan motor" Rp 620.000 was paid on 30 November 2026
- **WHEN** the user opens "Anggaran" on 21 December 2026
- **THEN** "Dari tagihan" shows "Batas Rp 1.105.000", "Listrik" with "! Belum dibayar · 19 Des" and "Terpakai Rp 0", and "Cicilan motor" with "Dibayar 30 Nov" and "Terpakai Rp 620.000"
- **AND** the total limit is Rp 7.605.000, the use is 81%, and "Sisa keseluruhan" is Rp 1.477.000

#### Scenario: Pay the unpaid bill
- **WHEN** the user pays "Listrik" with Rp 485.000
- **THEN** its page shows "Dibayar 21 Des", "Terpakai Rp 485.000" and "Sisa Rp 0", and "Sisa keseluruhan" is Rp 992.000

#### Scenario: Pay a part
- **GIVEN** a bill of Rp 620.000 is alone in its budget
- **WHEN** the user pays Rp 300.000
- **THEN** the budget shows "Terpakai Rp 300.000" and "Sisa Rp 320.000", and the bill is still "Belum dibayar"

### Requirement: A payment counts in the period of the due date
The budget SHALL count a payment in the period of its due date. "Masuk", "Keluar" and the wallet SHALL use the date of the payment (TAG-17). The page of the budget SHALL show "Pos memakai periode jatuh tempo. Laporan memakai tanggal dibayar."

#### Scenario: Pay before the period starts
- **GIVEN** the start day is 25, and "Cicilan motor" Rp 620.000 is due on 31 December 2026
- **WHEN** the user pays it on 21 December
- **THEN** the budget uses Rp 620.000 in 25 December to 24 January, and Rp 0 more in 25 November to 24 December
- **AND** "Keluar" of 25 November to 24 December goes up by Rp 620.000, and the wallet goes down on 21 December

#### Scenario: The confirmation tells the period
- **GIVEN** "Internet" is due on 25 December 2026
- **WHEN** the user taps "Sudah dibayar" on 21 December
- **THEN** the panel shows "Rp 350.000 dihitung di periode 25 Des – 24 Jan."

#### Scenario: Pay late
- **GIVEN** "Listrik" is due on 19 December 2026
- **WHEN** the user pays it on 27 December
- **THEN** the budget uses the amount in 25 November to 24 December, and "Keluar" counts it in 25 December to 24 January

### Requirement: A changing bill has an estimated limit
For a bill with "Berubah", the limit SHALL use the last amount with the mark "Perkiraan" until the user enters the amount of the period. A new bill SHALL use the estimate of the user. Without an estimate, the category SHALL have no limit from this bill until the first amount (TAG-18).

#### Scenario: The last amount
- **GIVEN** the user paid "Listrik" in November with Rp 485.000
- **WHEN** the user opens its budget in December before the payment
- **THEN** the page shows "Perkiraan Rp 485.000" and "Batas memakai nominal terakhir. Disesuaikan saat nominal diisi."

#### Scenario: The real amount
- **GIVEN** the estimated limit is Rp 485.000
- **WHEN** the user pays Rp 512.000
- **THEN** the limit is Rp 512.000 without "Perkiraan", the use is Rp 512.000, and "Sisa" is Rp 0

#### Scenario: An estimate for a new bill
- **GIVEN** the user added a bill with "Berubah" and the estimate Rp 620.000, due on 31 December 2026
- **WHEN** the user opens its budget
- **THEN** the page shows "Masuk periode 25 Des – 24 Jan. Perkiraan diganti saat nominal pertama diisi."

#### Scenario: No estimate
- **GIVEN** the user left out the estimate
- **WHEN** the user opens the budget, and then pays Rp 600.000
- **THEN** the page first shows "Belum ada batas" and "Batas ada setelah nominal pertama diisi. Masuk periode 25 Des – 24 Jan.", and then the limit is Rp 600.000

### Requirement: The budget of a one-time bill archives itself
The app SHALL archive a category that a one-time bill made, after its budget period ended and the bill is paid in full (TAG-20). The history SHALL keep its name. The app SHALL NOT archive a category that existed before the bill, a category that has a record or a bill of a different source, or a category that the user activated again.

#### Scenario: "Servis motor" is paid in time
- **GIVEN** the start day is 25, and the one-time bill "Servis motor" Rp 350.000 of 23 December 2026 made its category
- **WHEN** the user pays it on 22 December, and opens the app on 24 December and on 25 December
- **THEN** the category is active on 24 December and archived on 25 December
- **AND** "Transaksi" still shows "Servis motor" for the payment, and "Diarsipkan" shows "Dari tagihan sekali bayar"

#### Scenario: Paid after the period
- **GIVEN** the bill is not paid on 25 December 2026
- **WHEN** the user pays it on 28 December
- **THEN** the category is active until the payment, and then it is archived

#### Scenario: Activate it again
- **GIVEN** the category is archived
- **WHEN** the user taps "Aktifkan Servis motor lagi" and starts the next period
- **THEN** the app shows "Sekarang kategori biasa, jadi tidak diarsipkan otomatis lagi.", and the category stays active

#### Scenario: A category with a different record
- **GIVEN** the user also saved an expense of Rp 40.000 in "Servis motor"
- **WHEN** the period ends and the bill is paid
- **THEN** the category stays active

#### Scenario: An old category
- **GIVEN** the user put the one-time bill into "Transportasi"
- **WHEN** the period ends and the bill is paid
- **THEN** "Transportasi" stays active

### Requirement: "Kategori" shows which categories come from a bill
"Kategori" SHALL show a category that a bill made after the built-in categories, with "Dari tagihan". The user SHALL be able to use it for an ordinary expense. The app SHALL NOT let the user archive a category that an active bill uses. A stopped bill and a finished bill are not active.

#### Scenario: The mark
- **GIVEN** the bill "Listrik" made its category
- **WHEN** the user opens "Kategori"
- **THEN** "Listrik" is after the built-in categories with "Dari tagihan"

#### Scenario: Archive a category in use
- **GIVEN** the bill "Listrik" is active
- **WHEN** the user tries to archive the category "Listrik"
- **THEN** the category stays active, and the app tells that a bill uses it: "Listrik dipakai tagihan yang masih aktif. Hentikan tagihannya atau pindahkan ke pos lain dulu."

#### Scenario: Archive the category of a finished bill
- **GIVEN** the user put the one-time bill "Servis motor" into "Transportasi" and paid it
- **WHEN** the user archives "Transportasi"
- **THEN** the category is archived, and the history of "Servis motor" does not change

### Requirement: The money of an unpaid bill is not a source for a move
In "Tutup … dari …", the app SHALL take the unpaid amount of the bills away from the amount that a category can give (ANG-10, TAG-12). A move SHALL NOT change the amount of a bill. A category without a limit of the user SHALL NOT be a source or a target of a move. When such a category is over its limit, its page SHALL offer "Tambah batas" in place of the move.

#### Scenario: A budget with only an unpaid bill
- **GIVEN** "Makan & Minum" is over its limit by Rp 180.000, and "Listrik" has "Sisa Rp 485.000" with an unpaid bill of Rp 485.000
- **WHEN** the user opens the list of sources
- **THEN** "Listrik" cannot be selected

#### Scenario: A budget with money for other things
- **GIVEN** "Rumah" has a limit of Rp 1.485.000, no use, and an unpaid bill of Rp 485.000
- **WHEN** the user opens the list of sources
- **THEN** "Rumah" can give not more than Rp 1.000.000

#### Scenario: A budget with only a bill is over its limit
- **GIVEN** "Listrik" has no limit of the user, its paid bill is Rp 485.000, and the user saved another expense of Rp 40.000 in "Listrik"
- **WHEN** the user opens the page of "Listrik"
- **THEN** it is over its limit by Rp 40.000, and the page offers "Tambah batas" and no move

### Requirement: A new start day keeps each bill in one period
After a change of the start day, each due date of the current and the later periods SHALL count in the period that contains it, with its payments. The app SHALL calculate the limits from bills again. No due date SHALL be lost or counted two times. Past periods SHALL NOT change (R-2.2, R-2.3).

#### Scenario: From day 1 to day 25
- **GIVEN** the start day is 1, today is 21 December 2026, "Listrik" Rp 485.000 is due on 19 December and "Cicilan motor" Rp 620.000 on 31 December
- **WHEN** the user changes the start day to 25
- **THEN** 1 to 24 December has Rp 485.000 from bills, and 25 December to 24 January has Rp 620.000 from "Cicilan motor" and Rp 485.000 from "Listrik" of 19 January
