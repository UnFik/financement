# Spec Delta

## ADDED Requirements

### Requirement: The account and the sync have visible entrances
Each part of this change SHALL have an entrance on a page (UMUM-7). The way to stop the sync and to sign out SHALL be on the page "Sinkronisasi" as two different rows.

#### Scenario: Entrance of the sign-in
- **WHEN** a user without an account taps "Sudah punya akun? Masuk" in the introduction or the account card on "Pengaturan"
- **THEN** the page "Masuk" opens with "Belum punya akun? Buat akun", and the back button goes back to the same place

#### Scenario: Entrance of the new account
- **WHEN** a user without an account taps the warning about data on Beranda
- **THEN** the page "Buat akun" opens, and the back button goes back to Beranda

#### Scenario: Entrance of the sync
- **GIVEN** the user is signed in
- **WHEN** the user taps the account card on "Pengaturan"
- **THEN** the page "Sinkronisasi" opens
- **AND** when the sync is active, the page has "Hentikan sinkronisasi" with "Salinan di server dihapus" and "Keluar akun" with "Salinan di server tetap ada"

#### Scenario: Entrance of the phones and the new recovery code
- **GIVEN** the phone can open the records of the account
- **WHEN** the user opens "Sinkronisasi"
- **THEN** the page has the rows "Kode pemulihan" and "HP di akunmu"
- **AND** "HP di akunmu" has "Hubungkan HP baru" for the scan of the QR, and "Lepas" for each other phone (SINK-23)

#### Scenario: Entrance of the security and the data page
- **GIVEN** the user is signed in
- **WHEN** the user opens "Keamanan" or "Tentang data" from "Pengaturan"
- **THEN** "Keamanan" has "Keluar dari semua perangkat", and "Tentang data" has "Hapus akun"
- **AND** the rows for the app lock, the export and the deletion of all local data show "Tahap berikutnya" and no state

## MODIFIED Requirements

### Requirement: The entrances of later stages open one simple page
In the test version, an entrance of a later stage SHALL stay visible and SHALL open one simple page (UMUM-7). The page SHALL name the part, SHALL show "Belum tersedia", "Bagian ini dibuat di tahap berikutnya" and "Halaman ini hanya ada di versi uji.", and SHALL have the button "Kembali". The page SHALL NOT show sample data (UMUM-3).

#### Scenario: Open a part from the menu
- **WHEN** the user taps "Anggaran", "Tagihan" or "Laporan"
- **THEN** the simple page opens with the name of the part and without an amount

#### Scenario: Open a part from "Pengaturan"
- **WHEN** the user taps "Transaksi rutin", "Impor transaksi", "Awal bulan", "Notifikasi", "Fitur AI" or "Simpan foto struk"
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

### Requirement: "Pengaturan" shows no false state
"Pengaturan" SHALL show the state of a row only when the app has this state (UMUM-3). A row of a later stage SHALL show "Tahap berikutnya" in place of a state. Without an account, the account card SHALL show "Belum ada akun" and "Data hanya ada di HP ini". With an account, the card SHALL show the email and the true state of the sync (SINK-8). The app SHALL NOT show the warning "Tanpa akun, data bisa hilang bila HP rusak atau app dihapus." to a signed-in user.

#### Scenario: Open "Pengaturan" in stage 1
- **GIVEN** the user has no account, and the app is new and has 13 active categories
- **WHEN** the user opens "Pengaturan"
- **THEN** "Kategori" shows "13 aktif", and "Awal bulan" shows "Tahap berikutnya"
- **AND** the card shows "Belum ada akun" and "Data hanya ada di HP ini"
- **AND** the page does not show an email address, "Sinkronisasi aktif", "2 menunggu konfirmasi", "Tanggal 25" or "Diizinkan"

#### Scenario: The sync is active
- **GIVEN** the user is signed in, and the sync is active
- **WHEN** the user opens "Pengaturan"
- **THEN** the card shows "sari@example.com" and "Sinkronisasi aktif"

#### Scenario: Signed in, but the sync is not active
- **GIVEN** the user is signed in, and the email is not proved, the consent is not given, the recovery code is not complete, the records are locked, this phone was removed or the user stopped the sync
- **WHEN** the user opens "Pengaturan"
- **THEN** the card shows the email, does not show "Sinkronisasi aktif", and tells that there is no active sync (text in work)
