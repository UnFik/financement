# Spec Delta

## ADDED Requirements

### Requirement: Items of the net worth go to the trash
A user SHALL be able to delete a target, a debt, a receivable, an investment, a set-aside entry and a value (T-7). The app SHALL ask first and name the effect on the net worth (AKSES-6). The item SHALL stay in "Tempat sampah" for 30 days with its remaining days (CAT-6). A deletion SHALL NOT delete a record in "Transaksi" and SHALL NOT change a balance, "Masuk" or "Keluar" (T-7).

#### Scenario: Delete a debt
- **GIVEN** "Budi" has Rp 300.000 after one payment of Rp 100.000 from "Tunai", and "Kekayaan bersih" is Rp 5.000.000
- **WHEN** the user deletes "Budi" and confirms
- **THEN** "Kekayaan bersih" is Rp 5.300.000, the trash shows "Budi" with "Sisa 30 hari", and "Tunai", "Keluar" and the record of Rp 100.000 stay the same

#### Scenario: Delete a debt with an installment
- **GIVEN** "Motor" is connected to "Cicilan motor", and one payment counted with an interest of Rp 120.000
- **WHEN** the user deletes "Motor"
- **THEN** this payment still counts with Rp 120.000 in "Keluar", and the page of the bill tells that the next payment counts in full

#### Scenario: Delete a target
- **GIVEN** "Laptop" has Rp 1.000.000 in "Rekening Utama" of Rp 5.000.000
- **WHEN** the user deletes "Laptop"
- **THEN** "Rekening Utama" and "Kekayaan bersih" do not change, and "Bebas dipakai" is Rp 5.000.000

### Requirement: A restore of an item gives the same net worth
"Pulihkan" SHALL bring the item back with its history, its entries and its connection, and "Kekayaan bersih" SHALL be as before the deletion (CAT-6). When the bill has a different debt now, the item SHALL come back without its connection, and the app SHALL tell this. After 30 days, the app SHALL remove the item, but not its records.

#### Scenario: Restore "Budi"
- **GIVEN** the user deleted "Budi" with Rp 300.000, and "Kekayaan bersih" went from Rp 5.000.000 to Rp 5.300.000
- **WHEN** the user taps "Pulihkan"
- **THEN** "Budi" has Rp 300.000 with its payment, and "Kekayaan bersih" is Rp 5.000.000

#### Scenario: The bill has a different debt
- **GIVEN** the user deleted "Motor" and connected "Cicilan motor" to "Motor baru"
- **WHEN** the user restores "Motor"
- **THEN** "Motor" comes back without a connection, and "Cicilan motor" stays with "Motor baru"

#### Scenario: Day 30
- **GIVEN** the user deleted "Budi" 30 days ago
- **WHEN** the user opens the app
- **THEN** "Budi" is not in the trash, and its payment of Rp 100.000 is still in "Transaksi" with the same effect on "Tunai" and "Keluar"
