# Spec Delta

## MODIFIED Requirements

### Requirement: A limit shows the used part and the amount that is left
For each category with a limit, the app SHALL show the used amount, the used percentage and the amount that is left (ANG-1). The used amount SHALL be the sum of the expenses of the category in the period minus its refunds. A payment of a bill SHALL be in the period of its due date (TAG-17), and an unpaid bill SHALL NOT be used (TAG-12). The left amount SHALL be the limit minus the used amount.

#### Scenario: The example of the PRD
- **GIVEN** "Makan & Minum" has a limit of Rp 1.000.000 in the current period and no expense
- **WHEN** the user saves an expense of Rp 250.000 in "Makan & Minum"
- **THEN** "Anggaran" shows "Makan & Minum" with 25% and "Sisa Rp 750.000"

#### Scenario: Another category does not count
- **GIVEN** "Makan & Minum" has a limit of Rp 1.000.000 and is used for Rp 250.000
- **WHEN** the user saves an expense of Rp 40.000 in "Transportasi" and an income of Rp 5.000.000 in "Gaji"
- **THEN** "Makan & Minum" still shows 25% and "Sisa Rp 750.000"

#### Scenario: A purchase with a credit card
- **GIVEN** "Belanja Harian" has a limit of Rp 1.800.000 and no expense
- **WHEN** the user saves an expense of Rp 300.000 from "Kartu pribadi" in "Belanja Harian", and then a transfer of Rp 300.000 from "Rekening Utama" to "Kartu pribadi"
- **THEN** "Belanja Harian" shows a used amount of Rp 300.000 and "Sisa Rp 1.500.000", because the payment of the card is a transfer

#### Scenario: An expense in the trash
- **GIVEN** "Makan & Minum" has a limit of Rp 1.000.000 and one expense of Rp 250.000
- **WHEN** the user deletes this expense, and then restores it from the trash
- **THEN** "Makan & Minum" shows 0% and "Sisa Rp 1.000.000", and then again 25% and "Sisa Rp 750.000"

#### Scenario: A bill and a purchase in one category
- **GIVEN** the start day is 25, and "Rumah" has a limit of Rp 1.485.000 in 25 November to 24 December 2026 with the unpaid bill "Listrik" Rp 485.000
- **WHEN** the user saves an expense of Rp 200.000 in "Rumah" and then pays "Listrik" on 21 December
- **THEN** the use is Rp 200.000 with "Sisa Rp 1.285.000", and then Rp 685.000 with "Sisa Rp 800.000"

### Requirement: A user can copy the limits of the period before
For the current or the next period, "Salin dari bulan lalu" SHALL show the limits of the user in the period directly before, the two periods and a confirmation (ANG-7, PRD 2.2). The copy SHALL use the limits from before a move (ANG-10) and without the amounts of bills, which each period calculates (TAG-11). It SHALL NOT change a limit of the user that the new period already has, and SHALL leave out an archived category.

#### Scenario: Copy four limits
- **GIVEN** the period 25 October to 24 November 2026 has Rp 2.500.000 for "Makan & Minum", Rp 1.800.000 for "Belanja Harian", Rp 1.200.000 for "Transportasi" and Rp 1.000.000 for "Hiburan", and the current period has no limit
- **WHEN** the user taps "Salin dari bulan lalu"
- **THEN** the panel shows "Salin batas dari bulan lalu?", "Riwayat bulan lalu tetap sama.", "Dari" "25 Okt – 24 Nov", "Ke" "25 Nov – 24 Des" and the four limits
- **AND** after "Salin batas", the total limit of the current period is Rp 6.500.000, and the period before did not change

#### Scenario: Copy after a move
- **GIVEN** in the current period, a move changed "Makan & Minum" from Rp 2.500.000 to Rp 2.680.000 and "Hiburan" from Rp 1.000.000 to Rp 820.000
- **WHEN** the user copies the limits to the next period
- **THEN** the next period has Rp 2.500.000 for "Makan & Minum" and Rp 1.000.000 for "Hiburan"

#### Scenario: One limit is already there
- **GIVEN** the current period has a limit of Rp 3.000.000 for "Makan & Minum", and the period before has the four limits
- **WHEN** the user opens the panel and taps "Salin batas"
- **THEN** the panel lists only the three other categories, and "Makan & Minum" keeps Rp 3.000.000

#### Scenario: Cancel
- **WHEN** the user taps "Batal"
- **THEN** no limit changes

#### Scenario: Nothing to copy
- **GIVEN** the period before has no limit
- **WHEN** the user opens "Tambah batas"
- **THEN** the page does not show "Salin dari bulan lalu"

#### Scenario: A category with a bill
- **GIVEN** "Rumah" has Rp 1.485.000: Rp 1.000.000 of the user and Rp 485.000 of "Listrik" with "Tambah batas", and "Internet" has only a bill of Rp 350.000
- **WHEN** the user copies the limits to the next period, where the two bills are due again
- **THEN** the panel shows "Rumah" with Rp 1.000.000 and does not show "Internet"
- **AND** the next period has Rp 1.485.000 for "Rumah" and Rp 350.000 for "Internet"

### Requirement: The page of a category shows the records that use its budget
A tap on a card SHALL open the page of the category with its limit, its use and its records by day. The records SHALL be those that use the budget of this period, thus a payment of a bill is in the period of its due date (TAG-17). The sum of these records SHALL be the used amount. A split expense SHALL show only the part of this category (ANG-1, R-4.1). The page SHALL also show the bills of the period with their state.

#### Scenario: A category over its limit
- **GIVEN** "Makan & Minum" is used for Rp 2.680.000 of Rp 2.500.000
- **WHEN** the user taps its card
- **THEN** the page shows "! Melebihi batas · 107%", "Lebih Rp 180.000", "Terpakai Rp 2.680.000 dari Rp 2.500.000", "Ubah batas" and records with a sum of Rp 2.680.000

#### Scenario: Split, refund and transfer
- **GIVEN** the period has an expense of Rp 200.000 in "Rumah", a split expense of Rp 100.000 with Rp 30.000 in "Rumah", a refund of Rp 50.000 in "Rumah" and a transfer of Rp 500.000
- **WHEN** the user opens the page of "Rumah"
- **THEN** the rows show −Rp 200.000, −Rp 30.000 and +Rp 50.000, and the used amount is Rp 180.000
- **AND** the page does not show the transfer

#### Scenario: A payment from before the period
- **GIVEN** the start day is 25, and "Cicilan motor" of 31 December 2026 was paid with Rp 620.000 on 21 December
- **WHEN** the user opens the page of the budget for 25 December to 24 January
- **THEN** the page shows the payment with "Dibayar 21 Des", and the used amount is Rp 620.000

### Requirement: An empty page explains one next step
Without a limit and without a bill in the current period, "Anggaran" SHALL show "Belum ada batas", "Pilih kategori untuk bulan ini." and "Atur batas" (UMUM-3). It SHALL show no sample data. The user SHALL be able to record without a limit (UMUM-2).

#### Scenario: Open the page the first time
- **GIVEN** the user has records, no limit and no bill
- **WHEN** the user opens "Anggaran" and taps "Atur batas"
- **THEN** "Tambah batas" opens without an amount and without a category
- **AND** "Anggaran" showed no percentage, no amount and no card

#### Scenario: The page of stage 3 has no bill
- **GIVEN** the user has limits and no bill, as in stage 3
- **WHEN** the user opens "Anggaran" and scrolls to its end
- **THEN** the page does not show "Dari tagihan", a due date, "Belum dibayar" or an installment

#### Scenario: Only a bill
- **GIVEN** the user has no limit, and the bill "Listrik" Rp 485.000 is due in the current period
- **WHEN** the user opens "Anggaran"
- **THEN** the page shows "Dari tagihan" with "Listrik" and the total limit Rp 485.000, and not "Belum ada batas"
