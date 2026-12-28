# Uji aplikasi di HP Android

Diperbarui: 27 Desember 2026

> **Aplikasi uji siap dipasang.** [Buka halaman pemasangan](https://expo.dev/accounts/unfik/projects/personal-finance/builds/b25350e3-e876-4247-8cca-9e26b7e89133). Tautan berlaku sampai 10 Januari 2027.
>
> Aplikasinya belum pernah dicoba di HP sungguhan. Uji ini yang pertama.

Panduan ini untuk dua uji:

| Uji | Yang diperiksa | Aplikasi di HP |
|---|---|---|
| A (tugas 9.1) | Huruf, perkenalan, dan pemberitahuan data contoh | Expo Go dari Play Store |
| B (tugas 9.2) | Data di HP benar-benar terenkripsi | Aplikasi uji Personal Finance |

**Pakai data contoh saja.** Jangan isi data keuangan asli.

## Sebelum mulai

1. Sambungkan HP dan laptop ke Wi-Fi yang sama.
2. Di laptop, buka **PowerShell** biasa. Tidak perlu "Run as administrator".
3. Cek alamat Wi-Fi laptop dengan perintah ini:

```powershell
Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "Wi-Fi" | Select-Object IPAddress
```

Saat panduan ini ditulis, alamatnya `192.168.0.102`. Kalau berbeda, ganti alamat itu di semua perintah di bawah.

## A. Uji dengan Expo Go

1. Pasang **Expo Go** dari Play Store. Versinya harus mendukung SDK 58.
2. Jalankan di PowerShell:

```powershell
Set-Location C:\Users\acer\Projects\personal-finance\mobile
$env:REACT_NATIVE_PACKAGER_HOSTNAME = "192.168.0.102"
npx expo start --go
```

`--go` wajib ditulis. Tanpa itu, kode QR ditujukan ke aplikasi uji, bukan Expo Go.

3. Buka Expo Go di HP, lalu pindai kode QR di layar laptop. Pemuatan pertama bisa sekitar satu menit.
4. Cocokkan dengan yang tampil di HP:
   - Perkenalan muncul: **"Catat uang, tahu sisanya."** Selesaikan perkenalannya sampai Beranda terbuka.
   - Di Beranda ada pemberitahuan **"Versi uji. Data belum dienkripsi, jadi jangan isi data keuangan asli."** Di Expo Go, pemberitahuan ini memang harus ada.
   - Semua huruf terbaca, tidak ada kotak kosong atau teks terpotong.
5. Selesai: tekan `Ctrl+C` di PowerShell.

## B. Uji dengan aplikasi uji

### B1. Pasang aplikasinya

1. Buka [halaman pemasangan](https://expo.dev/accounts/unfik/projects/personal-finance/builds/b25350e3-e876-4247-8cca-9e26b7e89133) di HP, lalu pilih **Install**. HP perlu Android 7 atau lebih baru.
2. Tunggu unduhannya, sekitar 311 MB, jadi sebaiknya lewat Wi-Fi. Setelah itu, buka berkasnya.
3. Android akan memperingatkan bahwa aplikasi ini bukan dari Play Store. Izinkan pemasangan hanya untuk browser yang Anda pakai.
4. Setelah terpasang, izin itu boleh dimatikan lagi.

### B2. Jalankan dan sambungkan

1. Jalankan di PowerShell, kali ini tanpa `--go`:

```powershell
Set-Location C:\Users\acer\Projects\personal-finance\mobile
$env:REACT_NATIVE_PACKAGER_HOSTNAME = "192.168.0.102"
npx expo start --dev-client
```

2. Buka aplikasi **Personal Finance** di HP. Kalau Android meminta izin jaringan lokal, izinkan. Pilih server yang muncul, atau pilih **Scan QR Code** dan pindai kode di layar laptop.
3. Tunggu sampai layar muncul. Pemuatan pertama bisa sekitar satu menit.
4. Cocokkan:
   - Perkenalan muncul, lalu Beranda terbuka sesudah perkenalan selesai.
   - Pemberitahuan "Data belum dienkripsi" **tidak boleh muncul**. Kalau muncul, uji ini gagal. Kirim tangkapan layarnya.

Kalau server tidak muncul, pilih **Enter URL manually** dan isi `http://192.168.0.102:8081`.

### B3. Sambungkan HP dengan kabel USB

1. Di HP, buka **Pengaturan > Tentang ponsel**, lalu ketuk **Nomor build** tujuh kali.
2. Buka **Opsi pengembang**, lalu nyalakan **Debugging USB**. Letak menu bisa berbeda di tiap merek.
3. Sambungkan kabel. Di HP, pilih **Izinkan** saat ditanya soal debugging USB.
4. Cek di PowerShell:

```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb devices
```

Harus ada satu baris yang berakhir dengan `device`. Kalau tertulis `unauthorized`, lihat layar HP dan pilih **Izinkan**.

### B4. Periksa database

Pemeriksa ini menutup aplikasi di HP, menyalin database ke laptop, lalu memeriksa salinannya. Data di HP tidak diubah.

1. Pastikan alat pemeriksanya sendiri bekerja:

```powershell
node C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\uji-hp\periksa-database-hp.mjs --uji-alat
```

Alat ini mencoba beberapa berkas contoh. Database biasa harus dinilai "tidak terenkripsi".

2. Periksa database di HP:

```powershell
node C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\uji-hp\periksa-database-hp.mjs
```

3. Baca kesimpulan di baris terakhir, lalu salin seluruh hasilnya.

### B5. Cara manual, kalau pemeriksa bermasalah

```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
$sqlite = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\sqlite3.exe"
& $adb shell am force-stop com.example.personalfinance
& $adb shell run-as com.example.personalfinance ls -l files/SQLite
cmd /c "$adb exec-out run-as com.example.personalfinance cat files/SQLite/personal-finance-1.db > $env:TEMP\hp.db"
cmd /c "$adb exec-out run-as com.example.personalfinance cat files/SQLite/personal-finance-1.db-wal > $env:TEMP\hp.db-wal"
Format-Hex -Path "$env:TEMP\hp.db" | Select-Object -First 1
& $sqlite "$env:TEMP\hp.db" ".tables"
```

- Pakai `cmd /c` seperti di atas. Tanda `>` milik PowerShell merusak isi berkas.
- Lihat nama database di hasil `ls`. Kalau angkanya bukan 1, ganti di dua baris salinan.
- Berkas `-wal` boleh tidak ada. Kalau tidak ada di hasil `ls`, lewati baris itu.
- Ukuran `hp.db` harus sama dengan ukuran di hasil `ls`. Kalau tidak, salinannya rusak dan hasilnya tidak berlaku.
- **Lulus:** baris `Format-Hex` tidak menampilkan `SQLite format 3`, dan perintah terakhir menjawab `file is not a database`.
- **Gagal:** ada tulisan `SQLite format 3`, atau nama tabel tampil.

## Yang perlu dikirim kembali

1. Merek HP dan versi Android.
2. Tangkapan layar dari uji A dan uji B.
3. Seluruh hasil teks dari langkah B4.

## Setelah selesai

1. Matikan **Debugging USB** di HP.
2. Tekan `Ctrl+C` di PowerShell untuk menghentikan server.

## Satu setelan akses tautan

Saat ini siapa pun yang punya tautan pemasangan bisa memasang aplikasi uji. Untuk membatasinya:

1. Buka [setelan proyek di Expo](https://expo.dev/accounts/unfik/projects/personal-finance/settings).
2. Matikan **Unauthenticated access to internal builds**.

Setelah dimatikan, HP harus masuk ke akun Expo sebelum mengunduh.
