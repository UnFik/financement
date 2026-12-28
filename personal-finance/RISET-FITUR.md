# Riset fitur tambahan

Disusun Tech Lead Manager, 21 Desember 2026, atas permintaan owner ("coba kamu riset lagi yang diperlukan").
Semua fitur di sini **usulan, belum disetujui owner**.

## Sumber yang dibaca

| Sumber | Yang dibaca |
|---|---|
| [Money Manager (Realbyte)](https://play.google.com/store/apps/details?id=com.realbyteapps.moneymanagerfree&hl=id&gl=ID) | Deskripsi Google Play Indonesia |
| [Money Lover](https://play.google.com/store/apps/details?id=com.bookmark.money&hl=id&gl=ID) | Deskripsi Google Play Indonesia, dan [halaman App Store](https://apps.apple.com/us/app/id486312413?l=en-us) |
| [Wallet (BudgetBakers)](https://play.google.com/store/apps/details?id=com.droid4you.application.wallet&hl=id&gl=ID) | Deskripsi Google Play Indonesia |
| [Alenazi dan Sas, 2026](https://doi.org/10.1093/iwc/iwag048) | Abstrak saja: analisis 3.716 ulasan dari 45 aplikasi anggaran |
| [Alenazi dan Sas, 2024](https://doi.org/10.1093/iwc/iwae041) | Abstrak saja: tinjauan fungsi 45 aplikasi anggaran |

Isi toko adalah klaim pembuat aplikasi, bukan hasil uji. Isi lengkap kedua penelitian belum dibaca.

## Pilihan owner dibanding aplikasi lain

| Pilihan owner | Bukti |
|---|---|
| Impor berkas | Wallet mengimpor dari bank dan spreadsheet. Money Manager memulihkan cadangan Excel. |
| Laporan dan tren | Ada di ketiga aplikasi. |
| Foto struk | Money Lover mencantumkan pemindaian struk di App Store. |
| Dompet bersama | Money Lover dan Wallet membiarkan pengguna memilih apa yang dibagikan. |

## Usulan masuk versi pertama

| Kode | Fitur | Alasan | Bukti | Beban |
|---|---|---|---|---|
| R-1 | Transaksi berulang untuk gaji dan transfer rutin | Area tagihan baru mencakup uang keluar | Money Manager, Money Lover | Kecil, memakai jadwal area tagihan |
| R-2 | Awal bulan sesuai tanggal gajian | Anggaran mengikuti siklus uang pengguna. Mengubah TGL-5 | Money Manager | Sedang, menyentuh anggaran dan laporan |
| R-3 | Transaksi favorit untuk catat cepat | Mengurangi mengetik berulang | Money Manager | Kecil |
| R-4 | Satu transaksi dibagi ke beberapa kategori | Satu struk sering memuat beberapa jenis belanja | Penalaran tim, belum ada sumber | Sedang |
| R-5 | Perkiraan sisa uang setelah tagihan mendatang | Kekurangan uang terlihat sebelum jatuh tempo | Wallet | Kecil sampai sedang |
| R-6 | Pengingat mencatat, bisa dimatikan | Membantu pengguna mengingat rencana | Alenazi dan Sas 2026 menyarankan pengingat terkait anggaran; pengingat mencatat adalah tafsiran tim | Kecil |

## Usulan ditunda

| Fitur | Alasan |
|---|---|
| Widget layar utama | Ada di Money Lover, tetapi perlu pekerjaan terpisah di Android dan iPhone |
| Banyak mata uang | Pasar pertama diasumsikan Indonesia dan rupiah |
| Sambungan bank | Owner tidak memilihnya; perlu mitra dan pemeriksaan aturan |
| Harga saham langsung | Perlu sumber data dan menggeser batas "hanya mencatat" |

## Syarat yang timbul dari pilihan owner

- Dompet bersama perlu akun, undangan, hak akses, cara keluar, dan aturan untuk catatan milik anggota yang keluar atau menghapus akunnya.
- Dompet pribadi tidak boleh terlihat oleh anggota keluarga, termasuk lewat total, laporan, ekspor, dan notifikasi.
- Perubahan offline pada dompet bersama bisa bentrok. Anggota yang aksesnya sudah dicabut tidak boleh lagi mengirim atau menerima perubahan.
- Hasil baca struk harus diperiksa pengguna sebelum disimpan. Perlu keputusan apakah gambar dibaca di HP atau di server, dan apakah fotonya disimpan.
- Impor perlu pratinjau, pemeriksaan data ganda, dan pembatalan satu kali impor.
- Tanpa app web pun, Google meminta tautan web untuk permintaan hapus akun (PRD 5.4), jadi tetap perlu satu halaman web sederhana.
