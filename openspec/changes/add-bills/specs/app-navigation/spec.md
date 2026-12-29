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
- **WHEN** the user taps "Dompet bersama" or "Kekayaan pribadi"
- **THEN** the simple page opens, and "Dompet" shows no amount for these two parts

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

### Requirement: "Pengaturan" shows no false state
"Pengaturan" SHALL show the state of a row only when the app has this state (UMUM-3). A row of a later stage SHALL show "Tahap berikutnya" in place of a state. Without an account, the account card SHALL show "Belum ada akun" and "Data hanya ada di HP ini". With an account, the card SHALL show the email and the true state of the sync (SINK-8). The app SHALL NOT show the warning "Tanpa akun, data bisa hilang bila HP rusak atau app dihapus." to a signed-in user.

#### Scenario: Open "Pengaturan" in stage 1
- **GIVEN** the user has no account, and the app is new and has 13 active categories
- **WHEN** the user opens "Pengaturan"
- **THEN** "Kategori" shows "13 aktif", and "Awal bulan" shows "Tanggal 1"
- **AND** "Impor transaksi" shows "Tahap berikutnya", and "Transaksi rutin" shows no number
- **AND** the card shows "Belum ada akun" and "Data hanya ada di HP ini"
- **AND** the page does not show an email address, "Sinkronisasi aktif", "2 menunggu konfirmasi" or "Diizinkan"

#### Scenario: The sync is active
- **GIVEN** the user is signed in, and the sync is active
- **WHEN** the user opens "Pengaturan"
- **THEN** the card shows "sari@example.com" and "Sinkronisasi aktif"

#### Scenario: Signed in, but the sync is not active
- **GIVEN** the user is signed in, and the email is not proved, the consent is not given, the recovery code is not complete, the records are locked, this phone was removed or the user stopped the sync
- **WHEN** the user opens "Pengaturan"
- **THEN** the card shows the email, does not show "Sinkronisasi aktif", and shows "Sinkronisasi belum aktif"

#### Scenario: The start day is 25
- **GIVEN** the user saved the start day 25
- **WHEN** the user opens "Pengaturan"
- **THEN** "Awal bulan" shows "Tanggal 25"

#### Scenario: The state of the notifications
- **WHEN** the phone gives the permission for notifications, and then the user takes it away in the settings of the phone
- **THEN** "Notifikasi" shows "Diizinkan", and then it does not show "Diizinkan" (text in work)

#### Scenario: Regular records wait
- **GIVEN** two periods of "Gaji" wait for a confirmation
- **WHEN** the user opens "Pengaturan"
- **THEN** "Transaksi rutin" shows "2 menunggu konfirmasi"
