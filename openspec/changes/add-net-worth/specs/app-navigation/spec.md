# Spec Delta

## MODIFIED Requirements

### Requirement: The entrances of later stages open one simple page
In the test version, an entrance of a later stage SHALL stay visible and SHALL open one simple page (UMUM-7). The page SHALL name the part, SHALL show "Belum tersedia", "Bagian ini dibuat di tahap berikutnya" and "Halaman ini hanya ada di versi uji.", and SHALL have the button "Kembali". The page SHALL NOT show sample data (UMUM-3).

#### Scenario: Open a part from the menu
- **WHEN** the user taps "Laporan"
- **THEN** the simple page opens with the name of the part and without an amount

#### Scenario: Open a part from "Pengaturan"
- **WHEN** the user taps "Impor transaksi", "Fitur AI" or "Simpan foto struk"
- **THEN** the simple page opens with the name of the part

#### Scenario: Open "Keamanan" or "Tentang data" without an account
- **GIVEN** the user has no account
- **WHEN** the user taps "Keamanan" or "Tentang data"
- **THEN** the simple page opens with the name of the part

#### Scenario: Open a part from "Dompet"
- **WHEN** the user taps "Dompet bersama"
- **THEN** the simple page opens, and "Dompet" shows no amount for this part

#### Scenario: Open the camera from the form
- **GIVEN** the form "Pengeluaran" has Rp 18.000 and "Kopi"
- **WHEN** the user taps the camera icon and then goes back
- **THEN** the form still has Rp 18.000 and "Kopi"

#### Scenario: Open the account
- **WHEN** the user taps "Sudah punya akun? Masuk" in the introduction or the warning about data on Beranda
- **THEN** "Masuk" or "Buat akun" opens in place of the simple page, and the back button goes back to the same place

#### Scenario: Open the parts of stage 3
- **WHEN** the user taps "Anggaran" in the menu or "Awal bulan" in "Pengaturan"
- **THEN** the real page opens in place of the simple page, and it does not show "Bagian ini dibuat di tahap berikutnya"

#### Scenario: Open the parts of stage 4
- **WHEN** the user taps "Tagihan" in the menu, or "Transaksi rutin" or "Notifikasi" in "Pengaturan"
- **THEN** the real page opens in place of the simple page, and it does not show "Bagian ini dibuat di tahap berikutnya"

#### Scenario: Open the part of stage 5
- **WHEN** the user taps "Kekayaan pribadi" on "Dompet"
- **THEN** the real page opens in place of the simple page, and it does not show "Bagian ini dibuat di tahap berikutnya"
