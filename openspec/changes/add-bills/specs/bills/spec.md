# Spec Delta

## Purpose

Shows what the user must pay, what is late and what comes next, and lets the user add, change, skip and stop a bill.

## ADDED Requirements

### Requirement: A user can add a bill
"Tambah tagihan" SHALL have "Nominal", "Nama", "Pos anggaran", "Jadwal", "Pengingat" and, for a monthly bill, "Jumlah pembayaran". The default budget SHALL be a new one with the name of the bill, with the label "Pos anggaran · baru" (TAG-10). After "Simpan", the bill SHALL be in "Akan jatuh tempo". The bill SHALL NOT change a balance.

#### Scenario: Add a monthly bill
- **GIVEN** today is 21 December 2026, and "Saldo pribadi" is Rp 6.050.000
- **WHEN** the user adds "Internet" with "Tetap" Rp 350.000, "Bulanan" on day 25 and the default reminder, and taps "Simpan"
- **THEN** "Akan jatuh tempo" shows "Internet", "25 Des · Langganan bulanan" and Rp 350.000
- **AND** "Saldo pribadi" is still Rp 6.050.000, and "Transaksi" has no new record

#### Scenario: Only a monthly bill has a number of payments
- **WHEN** the user selects "Bulanan", then "Sekali" and then "Tahunan"
- **THEN** "Jumlah pembayaran" is visible only for "Bulanan"

#### Scenario: A necessary field is empty
- **GIVEN** the form has "Tetap" and Rp 0, or no name
- **WHEN** the user taps "Simpan"
- **THEN** the app saves nothing, keeps the other input and shows which field is not complete: "Isi nama tagihannya." or "Isi nominal tagihannya."

#### Scenario: Two fast taps
- **WHEN** the user taps "Simpan" two times quickly
- **THEN** there is one bill and one new budget

### Requirement: The amount is fixed or changes
The panel of "Nominal" SHALL offer "Tetap" and "Berubah". "Tetap" SHALL ask for an amount. "Berubah" SHALL show "Diisi saat membayar" and no necessary amount. For a new bill with a budget, "Berubah" SHALL offer the optional row "Perkiraan · boleh dilewati" (TAG-18). A credit card bill SHALL NOT have this row.

#### Scenario: Select "Berubah" with an estimate
- **WHEN** the user selects "Berubah" and types Rp 620.000 in "Isi perkiraan"
- **THEN** the form shows "Nominal · perkiraan Rp 620.000" and "Pos baru · Perkiraan Rp 620.000"

#### Scenario: Select "Berubah" without an estimate
- **WHEN** the user selects "Berubah" and leaves out the estimate
- **THEN** the panel showed "Kalau dilewati, pos belum punya batas sampai nominal pertama diisi."
- **AND** the form shows "Pos baru · belum ada batas", and the bill can be saved

#### Scenario: A credit card bill
- **GIVEN** "Pos anggaran" is "Kartu kredit, tanpa pos"
- **WHEN** the user selects "Berubah"
- **THEN** the panel shows no estimate

### Requirement: "Tagihan" shows late bills first and then the next ones
"Tagihan" SHALL show the total "Belum dibayar", then each late bill, and then "Akan jatuh tempo" from the nearest date to the latest. The total SHALL be the sum of the amounts that are not paid in these rows. A bill without a known or estimated amount SHALL be in the list and SHALL NOT add to the total.

#### Scenario: Three bills
- **GIVEN** today is 21 December 2026, and "Listrik" Rp 485.000 is due on 19 December, "Internet" Rp 350.000 on 25 December and "Cicilan motor" Rp 620.000 on 31 December
- **WHEN** the user opens "Tagihan"
- **THEN** "Belum dibayar" is Rp 1.455.000
- **AND** "Listrik" is first with "Terlambat 2 hari · 19 Des" and "Sudah dibayar", then "Internet" with "25 Des · Langganan bulanan", then "Cicilan motor" with "31 Des · Cicilan 4 dari 12"

#### Scenario: A part is paid
- **GIVEN** the same bills, and the user paid Rp 300.000 of "Cicilan motor"
- **WHEN** the user opens "Tagihan"
- **THEN** "Belum dibayar" is Rp 1.155.000

#### Scenario: The amount is not known
- **GIVEN** the same bills and a bill "Air" with "Berubah" and no estimate
- **WHEN** the user opens "Tagihan"
- **THEN** "Air" is in the list without an amount, and "Belum dibayar" is still Rp 1.455.000

#### Scenario: No bill
- **GIVEN** the user has no bill
- **WHEN** the user opens "Tagihan"
- **THEN** the page shows "Belum ada tagihan", "Tambahkan tanggal jatuh tempo pertama." and "Tambah tagihan", and no sample data (UMUM-3)

### Requirement: A bill stays late until the user pays or skips it
A bill SHALL be late from the day after its due date, by the local date (TGL-4). It SHALL stay "Terlambat" with the number of days until it is paid in full or skipped (TAG-4). Each due date SHALL have its own state. The app SHALL NOT pay or skip a bill automatically.

#### Scenario: The due date itself
- **GIVEN** "Listrik" is due on 19 December 2026
- **WHEN** the user opens "Tagihan" on 19 December and on 20 December
- **THEN** the bill is not late on 19 December, and it shows "Terlambat 1 hari" on 20 December

#### Scenario: The detail of a late bill
- **GIVEN** today is 21 December 2026
- **WHEN** the user opens "Listrik"
- **THEN** the page shows "! Terlambat 2 hari", "19 Des 2026", "Tiap tanggal 19", "Berubah tiap bulan" and "Tetap terlambat sampai ditandai dibayar atau dilewati."
- **AND** the buttons are "Sudah dibayar", "Ubah tagihan" and "Lewati periode ini"

#### Scenario: Two late dates
- **GIVEN** "Listrik" of 19 December 2026 and of 19 January 2027 are not paid
- **WHEN** the user opens "Tagihan" on 21 January 2027
- **THEN** the page shows two late rows: 33 days for 19 December and 2 days for 19 January

#### Scenario: Pay one of the two
- **GIVEN** the same two late dates
- **WHEN** the user pays the one of 19 December
- **THEN** only 19 January is late

### Requirement: A user can skip one due date
"Lewati periode ini" SHALL close only the selected due date without a record (TAG-4). The bill SHALL continue with its next date. A skipped date SHALL have no reminder and SHALL add no limit. The skip SHALL stay visible in the history of the bill. The page of an installment SHALL NOT have this button, as in the design. A due date with a payment SHALL also not have it, until the user takes the payment back.

#### Scenario: Skip "Listrik"
- **GIVEN** "Listrik" Rp 485.000 of 19 December 2026 is late
- **WHEN** the user taps "Lewati periode ini"
- **THEN** no bill is late, the next date is 19 January 2027, and no balance and no record changes
- **AND** the history shows that 19 December was skipped: "Dilewati, tidak ada yang dicatat"

#### Scenario: A part is already paid
- **GIVEN** the user paid Rp 300.000 of a bill of Rp 620.000
- **WHEN** the user opens the detail of this due date
- **THEN** the page has no "Lewati periode ini"

#### Scenario: The limit after the skip
- **GIVEN** the budget "Listrik" has only this bill, with a limit of Rp 485.000 in 25 November to 24 December 2026
- **WHEN** the user skips 19 December
- **THEN** "Listrik" has no limit in this period, and the total limit goes down by Rp 485.000

### Requirement: A user can take a skip back
A skipped due date in the history of the bill SHALL have the button "Batal lewati" that takes the skip back (decision 157). One tap SHALL open the due date again with the amount and the date that it had before the skip, and show, for example, "Listrik 19 Des batal dilewati" with "Belum dibayar. Saldo tetap." It SHALL count again in the late bills, in the limit and in the reminders. No balance, no record and no other due date SHALL change.

#### Scenario: Take the skip of "Listrik" back
- **GIVEN** the user skipped "Listrik" Rp 485.000 of 19 December 2026, and today is 21 December
- **WHEN** the user opens the skipped date in the history and takes the skip back
- **THEN** 19 December is late with Rp 485.000, and no balance and no record changes
- **AND** the limit from this bill in 25 November to 24 December 2026 is Rp 485.000 again

#### Scenario: Pay after the skip was taken back
- **GIVEN** the user took the skip of 19 December back
- **WHEN** the user pays Rp 485.000 for it
- **THEN** 19 December is paid, there is one record, and the next date is 19 January 2027

#### Scenario: A later date is already paid
- **GIVEN** the user skipped 19 December 2026 and paid 19 January 2027
- **WHEN** the user takes the skip of 19 December back
- **THEN** only 19 December is late, and 19 January stays paid

#### Scenario: Two fast taps
- **WHEN** the user taps the button two times fast
- **THEN** 19 December waits one time, and the history has one change

#### Scenario: The date is after the stop
- **GIVEN** the user skipped 19 January 2027, and then stopped the bill from 25 December 2026
- **WHEN** the user opens the history
- **THEN** 19 January has no button that takes the skip back

### Requirement: A change of a repeated bill asks for its scope
After "Lanjut" in "Ubah tagihan", the app SHALL ask "Terapkan perubahan ke mana?" with "Periode ini saja" and "Ini dan seterusnya" (TAG-6). "This period" SHALL be the due date that the user opened. The payments in the history SHALL NOT change. A one-time bill SHALL NOT ask for the scope. After a change of "Tetap" or "Berubah", the kind of the schedule or the number of payments, the panel SHALL offer only "Ini dan seterusnya".

#### Scenario: Only this period
- **GIVEN** "Internet" is Rp 350.000 on day 25, and the user changes it to Rp 375.000 for 25 December 2026
- **WHEN** the user selects "Periode ini saja"
- **THEN** 25 December is Rp 375.000, and 25 January 2027 is Rp 350.000

#### Scenario: This period and later
- **GIVEN** the same change, and the payment of 25 November was Rp 350.000
- **WHEN** the user selects "Ini dan seterusnya"
- **THEN** 25 December and 25 January are Rp 375.000
- **AND** the history still shows Rp 350.000 for 25 November, and the panel showed "Riwayat pembayaran tidak berubah."

#### Scenario: A different day
- **GIVEN** "Internet" is due on 25 December 2026
- **WHEN** the user changes the day to 28 with "Periode ini saja"
- **THEN** the dates are 28 December 2026 and 25 January 2027

#### Scenario: Move the date back
- **GIVEN** the user moved 25 December 2026 to 28 December with "Periode ini saja"
- **WHEN** the user selects day 25 in "Ubah tagihan" and then "Periode ini saja"
- **THEN** the dates are 25 December 2026 and 25 January 2027, and the page does not show "Kembali ke tanggal 25"

#### Scenario: Open the change of a moved date
- **GIVEN** the user moved 25 December 2026 to 28 December with "Periode ini saja"
- **WHEN** the user opens "Ubah tagihan"
- **THEN** the schedule shows 28 December as the next date, until the user selects a different schedule

#### Scenario: A change that cannot be for one period
- **WHEN** the user changes "Internet" from "Bulanan" to "Tahunan" and taps "Lanjut"
- **THEN** the panel has "Ini dan seterusnya" and does not have "Periode ini saja"

#### Scenario: Close the panel
- **WHEN** the user closes the panel without a selection
- **THEN** the bill does not change

### Requirement: A user can stop a bill
"Hentikan tagihan" SHALL ask "Hentikan Listrik?" with the name of the bill and "Pos dan riwayat tetap ada. Batas tidak ditambah lagi mulai periode depan." (TAG-16). After the confirmation, the bill SHALL have no new due date and no limit from the next budget period. A due date of the current or a past period that is not paid SHALL stay until the user pays or skips it.

#### Scenario: Stop "Listrik"
- **GIVEN** today is 21 December 2026, the start day is 25, and "Listrik" of 19 December is not paid
- **WHEN** the user taps "Hentikan tagihan" and confirms
- **THEN** 19 December stays late with Rp 485.000, and its limit of this period stays Rp 485.000
- **AND** the period 25 December to 24 January has no limit from "Listrik", and 19 January 2027 is not in the list

#### Scenario: The budget and the history stay
- **GIVEN** the user stopped "Listrik" after three payments
- **WHEN** the user opens "Kategori" and "Transaksi"
- **THEN** the category "Listrik" is active, and the three payments are there with the same amounts

#### Scenario: Keep the bill
- **WHEN** the user taps "Kembali" in the panel
- **THEN** the bill does not change

### Requirement: A stopped bill stays on the page
"Tagihan" SHALL show a stopped bill without an open due date in the group "Dihentikan", after all other groups. A tap SHALL open its page, with its history. A stopped bill with a late due date SHALL stay in the late bills. Without a stopped bill of this type, the page SHALL NOT show this group.

#### Scenario: Open a stopped bill
- **GIVEN** the user stopped "Listrik", and then skipped 19 December 2026
- **WHEN** the user opens "Tagihan" and taps "Listrik" in "Dihentikan"
- **THEN** the history shows 19 December with "Batal lewati"

#### Scenario: A stopped bill is still late
- **GIVEN** the user stopped "Listrik", and 19 December 2026 is not paid
- **WHEN** the user opens "Tagihan" on 21 December
- **THEN** "Listrik" is in the late bills, and it is not in "Dihentikan"

### Requirement: A finished bill stays on the page
A bill is finished when it is not stopped, each of its due dates is paid or skipped, and it has no new due date. This is a one-time bill, or an installment after its last payment. "Tagihan" SHALL show it in the group "Selesai", after "Dihentikan", from the latest due date to the oldest. A tap SHALL open its page, with its history. Without a finished bill, the page SHALL NOT show this group.

#### Scenario: Take the skip of a one-time bill back
- **GIVEN** the user skipped the one-time bill "Servis motor" of 23 December 2026
- **WHEN** the user opens "Tagihan", taps "Servis motor" in "Selesai" and then "Batal lewati"
- **THEN** 23 December waits again, and "Servis motor" is in the list and not in "Selesai"

#### Scenario: Open an installment after its last payment
- **GIVEN** the 12 installments of "Cicilan motor" are paid
- **WHEN** the user taps "Cicilan motor" in "Selesai"
- **THEN** the page shows its 12 payments, and the user can take the last payment back
- **AND** the page does not show "Ubah tagihan" before the user takes a payment back

#### Scenario: A bill that repeats
- **GIVEN** the user paid "Internet" of 25 December 2026
- **WHEN** the user opens "Tagihan"
- **THEN** "Internet" is not in "Selesai"

### Requirement: Beranda shows the nearest due dates
Beranda SHALL show the row of the week with a mark on each day with an unpaid bill, and "Akan datang" with the bills that are not late, their dates, the days that are left and their total (UMUM-1). It SHALL show due dates until the end of the next budget period. Without such a bill, Beranda SHALL NOT show these two parts.

#### Scenario: Two bills come
- **GIVEN** today is Monday 21 December 2026, "Internet" Rp 350.000 is due on 25 December and "Cicilan motor" Rp 620.000 on 31 December
- **WHEN** the user opens Beranda
- **THEN** "Akan datang" is Rp 970.000 with "25 Des · 4 hari lagi" and "31 Des · 10 hari lagi"
- **AND** a screen reader reads "Jumat 25, 1 jatuh tempo" in the row of the week

#### Scenario: A late bill is not in "Akan datang"
- **GIVEN** the same bills, and "Listrik" of 19 December is late
- **WHEN** the user opens Beranda
- **THEN** "Listrik" is in "Perlu ditindak", and "Akan datang" is still Rp 970.000

#### Scenario: A date after the next period
- **GIVEN** the start day is 25, and the only bill is due on 15 March 2027
- **WHEN** the user opens Beranda on 21 December 2026
- **THEN** Beranda does not show "Akan datang", and "Tagihan" shows the bill

### Requirement: The menu shows the number of late bills
"Tagihan" in the menu SHALL show the number of late due dates. It SHALL show no number at 0, and "9+" above 9. A screen reader SHALL read the number and its meaning (AKSES-5).

#### Scenario: One late bill
- **GIVEN** only "Listrik" is late
- **WHEN** the user opens Beranda
- **THEN** "Tagihan" has the number 1, and a screen reader reads "Tagihan, 1 terlambat"

#### Scenario: No late bill and many late bills
- **WHEN** the user has 0, 9 and 10 late due dates
- **THEN** the menu shows no number, "9" and "9+"

### Requirement: A state of a bill is readable without colour
Each state of a bill SHALL be in text and not only in colour (AKSES-1). With the largest text size of the phone, the name, the amount, the date and the buttons SHALL stay readable and usable (AKSES-3).

#### Scenario: Late in grayscale
- **GIVEN** the screen shows no colour
- **WHEN** the user opens "Tagihan"
- **THEN** the late bill is different from the others by the text "Terlambat 2 hari"

#### Scenario: The largest text
- **GIVEN** the phone uses its largest text size
- **WHEN** the user opens "Tagihan" and "Listrik"
- **THEN** the full amounts are visible, and the user can reach "Sudah dibayar" and "Lewati periode ini"

#### Scenario: The buttons of a payment with a screen reader
- **GIVEN** "Listrik" Rp 485.000 is due on 19 December 2026
- **WHEN** a screen reader reads "Sudah dibayar", and after the payment "Batalkan tanda bayar"
- **THEN** each name contains "Listrik" and "19 Desember 2026" (AKSES-4)

#### Scenario: The menu with the largest text
- **GIVEN** the phone uses its largest text size, and one bill is late
- **WHEN** the user opens "Tagihan"
- **THEN** the menu shows the four full names in two rows, and the number 1 is next to "Tagihan" and covers no name
