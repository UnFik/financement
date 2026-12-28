# Spec Delta

## Purpose

Gives each part of the app an entrance that a user can see. In the test version, the entrances of later stages stay visible and open one simple page.

## ADDED Requirements

### Requirement: The bottom menu has a fixed order
Beranda SHALL have a menu at the bottom with "Beranda", "Anggaran", the add button, "Tagihan" and "Laporan" (UMUM-7). The menu SHALL mark the current page, and the mark SHALL NOT be only a colour (AKSES-1). "Tagihan" SHALL have no number when no bill waits.

#### Scenario: See the menu
- **WHEN** the user opens Beranda in stage 1
- **THEN** the menu has the five parts in this order, "Beranda" has the mark, and "Tagihan" has no number

#### Scenario: Scroll the page
- **GIVEN** Beranda has more records than the screen can show
- **WHEN** the user scrolls the page
- **THEN** the header and the menu stay in their places

### Requirement: Each part of stage 1 has a visible entrance
Each part of stage 1 SHALL have an entrance on the page where the design puts it (UMUM-7).

#### Scenario: Entrances on Beranda
- **GIVEN** Beranda is open
- **WHEN** the user taps the add button, the card "Saldo pribadi", the heading "Hari ini" or the profile icon at the top right
- **THEN** the app opens the entry form, "Dompet", "Transaksi" or "Pengaturan"

#### Scenario: Entrance of the categories
- **WHEN** the user opens "Pengaturan" and taps "Kategori" in the group "Pencatatan"
- **THEN** the page "Kategori" opens

#### Scenario: Entrance of the archived wallets
- **GIVEN** the user archived the wallet "Uang harian"
- **WHEN** the user taps the row "Diarsipkan" on "Dompet"
- **THEN** the page "Diarsipkan" opens with "Uang harian"

#### Scenario: Entrance of the trash
- **WHEN** the user taps the trash icon at the top right of "Transaksi"
- **THEN** the page "Tempat sampah" opens

#### Scenario: Entrance of the favorites
- **WHEN** the user taps the star icon on the entry form
- **THEN** the page "Favorit" opens

### Requirement: The entrances of later stages open one simple page
In the test version, an entrance of a later stage SHALL stay visible and SHALL open one simple page (UMUM-7). The page SHALL name the part, SHALL show "Belum tersedia", "Bagian ini dibuat di tahap berikutnya" and "Halaman ini hanya ada di versi uji.", and SHALL have the button "Kembali". The page SHALL NOT show sample data (UMUM-3).

#### Scenario: Open a part from the menu
- **WHEN** the user taps "Anggaran", "Tagihan" or "Laporan"
- **THEN** the simple page opens with the name of the part and without an amount

#### Scenario: Open a part from "Pengaturan"
- **WHEN** the user taps "Transaksi rutin", "Impor transaksi", "Awal bulan", "Notifikasi", "Keamanan", "Tentang data", "Fitur AI" or "Simpan foto struk"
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
- **THEN** the simple page opens, and the back button goes back to the same place

### Requirement: "Pengaturan" shows no false state
In stage 1, "Pengaturan" SHALL show the state of a row only when the app has this state (UMUM-3). A row of a later stage SHALL show "Tahap berikutnya" in place of a state. The account card SHALL show "Belum ada akun" and "Data hanya ada di HP ini".

#### Scenario: Open "Pengaturan" in stage 1
- **GIVEN** the app is new and has 13 active categories
- **WHEN** the user opens "Pengaturan"
- **THEN** "Kategori" shows "13 aktif", and "Awal bulan" shows "Tahap berikutnya"
- **AND** the page does not show an email address, "Sinkronisasi aktif", "2 menunggu konfirmasi", "Tanggal 25" or "Diizinkan"

### Requirement: Two fast taps open one page
The app SHALL open a page one time when the user taps its entrance two times quickly (UMUM-7).

#### Scenario: Tap the add button two times
- **WHEN** the user taps the add button on Beranda two times quickly and then taps the close button one time
- **THEN** the app shows Beranda

### Requirement: The back button returns to the page before
The back button of a page and the back button of the phone SHALL return to the page that opened the current page (UMUM-7).

#### Scenario: Return from a wallet
- **GIVEN** the user opened "Dompet" from Beranda and then "Tunai"
- **WHEN** the user goes back two times
- **THEN** the app shows "Dompet" and then Beranda

#### Scenario: Return after a change
- **GIVEN** the user opened "Detail transaksi" and "Ubah transaksi" from "Transaksi"
- **WHEN** the user taps "Simpan perubahan" and then goes back
- **THEN** the app shows "Detail transaksi" with the new values and then "Transaksi"
