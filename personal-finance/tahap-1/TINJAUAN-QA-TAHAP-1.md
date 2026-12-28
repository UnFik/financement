# Tinjauan QA tahap 1: Catat uang

| | |
|---|---|
| Tanggal | 28 Desember 2026 |
| Versi | `main`, commit `fefd788`. Belum ada tag `iter-N` |
| Acuan | [KRITERIA-TERIMA.md](KRITERIA-TERIMA.md), spec `add-money-records` dan `add-app-foundation`, keputusan owner 54 sampai 93 |
| Cara | Membaca kode, menjalankan tes yang menjadi bukti, dan mencoba alur lain dengan tes sementara di luar repo |
| Belum dilakukan | Uji di HP. Naskahnya: [UJI-HP-TAHAP-1.md](../uji-hp/UJI-HP-TAHAP-1.md) |

Alamat berkas kode dimulai dari `mobile/src/`, kecuali ditulis lain. Semua data adalah data contoh.

> **Tindak lanjut Tech Lead, 28 Desember 2026.** Cacat QA-1 sampai QA-4 sudah diperbaiki, perbedaan antar dokumen sudah diselaraskan, dan celah tes di bagian 7 sudah ditutup, kecuali UMUM-6 untuk semua teks, ikon di 12a, dan tes 7b serta 7c yang masih memakai kategori Hiburan (aturannya sama). Versinya `iter-1` (commit `d4b4639`), dengan keputusan owner 94 sampai 100. Isi di bawah ini tetap seperti saat ditinjau pada commit `fefd788`.

## Hasil singkat

**Tahap 1 belum bisa dinyatakan diterima.** Angka, saldo, dan tanggal yang diperiksa semuanya benar, dan tidak ada catatan yang hilang. Yang masih kurang:

- satu cacat sedang (QA-1): layar tidak kembali ke daftar sesudah mengarsipkan dompet atau kategori;
- 14 baris kriteria yang baru bisa dibuktikan di HP.

| Status | Baris | Artinya |
|---|---:|---|
| Ditunjukkan tes | 168 | Ada tes yang memeriksa hasil barisnya, dan tesnya lulus |
| Hanya dibaca di kode | 8 | Kodenya sesuai, tetapi tidak ada tes yang menunjukkannya. QA mencoba 7 di antaranya, dan hasilnya benar |
| Perlu HP | 14 | Baru terbukti di HP sungguhan. Untuk 10 baris, sebagian sudah lulus di tes |
| Tidak cocok | 2 | Kriteria dan aplikasi berbeda (2d dan 11b). Keduanya soal dokumen, bukan angka |
| **Jumlah** | **192** | Termasuk pemeriksaan akhir cerita utama. UANG-2 dan UANG-3 dihitung satu baris, seperti di kriteria |

**Cacat:** 1 sedang dan 3 rendah. Tidak ada cacat tinggi.

**Langkah berikutnya**

1. Perbaiki QA-1 sebelum berkas aplikasi (APK) baru dibuat, supaya owner tidak perlu menguji dua kali.
2. Beri tag pada commit yang dipakai untuk APK itu, supaya versi yang diuji jelas.
3. Owner menjalankan naskah uji HP.
4. Owner menjawab lima pertanyaan di bagian 5, dan beda dokumen di bagian 2 dirapikan.

## 1. Cacat

**Tinggi** = angka salah atau data hilang. **Sedang** = langkah penting macet atau membingungkan, data aman. **Rendah** = jarang terjadi atau hanya mengganggu.

| No. | Cacat | Tingkat | Tempat |
|---|---|---|---|
| QA-1 | Sesudah mengarsipkan dompet atau kategori, layar tidak kembali ke daftar | Sedang | `features/wallets/ArchiveWallet.tsx:17`, `features/categories/ArchiveCategory.tsx:21` |
| QA-2 | Nama dompet tidak bisa diganti bila saldo awalnya melewati batas, dan tidak ada pesan | Rendah | `data/wallets/walletRepository.ts:33`, `components/WalletFields.tsx:80` |
| QA-3 | Ketukan ganda membuka halaman yang sama dua kali | Rendah | `features/home/HomeScreen.tsx:134`, `features/record-history/RecordsScreen.tsx:102`, `features/wallets/WalletsScreen.tsx:48` |
| QA-4 | Catatan atau saldo awal bertanggal sesudah hari ini tidak bisa diubah sama sekali | Rendah | `data/records/entryCheck.ts:41`, `data/wallets/walletRepository.ts:40` |

### QA-1. Sesudah mengarsipkan, layar tidak kembali ke daftar (Sedang)

**Langkah untuk dompet**

1. Tambah dompet "Dompet lama" dengan saldo Rp 0.
2. Buka Dompet, Dompet lama, Ubah dompet, lalu Arsipkan dompet.
3. Ketuk Arsipkan.

**Langkah untuk kategori:** buka Pengaturan, Kategori, Hiburan, Arsipkan kategori, lalu ketuk Arsipkan.

**Seharusnya:** halaman Dompet terbuka dengan jumlah dompet yang baru dan baris "Diarsipkan, 1 dompet" (`openspec/changes/add-money-records/specs/wallets/spec.md:249`). Untuk kategori, halaman Kategori terbuka (`features/categories/ArchiveCategory.test.tsx:59`).

**Yang terjadi:** dompet dan kategorinya memang terarsip, tetapi layar tetap di Ubah dompet atau Ubah kategori, tanpa pesan. Di Ubah dompet, tombol Simpan dan Arsipkan dompet hilang, jadi pengguna bisa mengira aplikasinya macet. Tombol Kembali tetap bekerja, dan data tidak salah.

**Kapan terjadi:** bila database butuh waktu. QA memberi jeda pada setiap perintah database di tes:

| Jeda | Arsipkan dompet | Arsipkan kategori |
|---|---|---|
| 0 ms, seperti di semua tes repo | Benar | Benar |
| 1 ms | Tetap di Ubah dompet | Benar |
| 5 ms dan 20 ms | Tetap di Ubah dompet | Tetap di Ubah kategori |

Database di HP selalu butuh waktu, jadi cacat ini kemungkinan besar terlihat di sana. Langkah C12 dan D5 di naskah uji HP memastikannya.

**Sebab:** perintah pindah halaman menempel pada tombol arsip (`features/wallets/ArchiveWallet.tsx:18`, `features/categories/ArchiveCategory.tsx:23`). Sesudah data tersimpan, semua daftar dibaca ulang dulu (`hooks/queryClient.ts:5`). Dompetnya kini terarsip, jadi tombol arsip dilepas dari layar (`features/wallets/ChangeWalletScreen.tsx:49`, `features/categories/ChangeCategoryScreen.tsx:60`) sebelum perintah pindah sempat jalan. TanStack Query memang tidak menjalankan `onSuccess` dari `mutate` bila komponennya sudah dilepas.

**Saran:** pasang hook arsip di halaman yang tetap terbuka, atau pindahkan `onSuccess` ke opsi `useMutation`. Tambah tes dengan jeda database, misalnya 5 ms per perintah.

**Baris terkait:** Cerita 12, 7b, W-9, W-12, dan W-13. Hasil barisnya tetap benar, karena baris itu tidak menyebut halaman sesudah arsip.

### QA-2. Nama dompet tidak bisa diganti bila saldo awalnya melewati batas (Rendah)

**Langkah**

1. Buat dompet dengan saldo awal Rp 999.999.999.999, yaitu nominal terbesar yang bisa diketik.
2. Catat pengeluaran Rp 1.000 bertanggal dua hari lalu, lalu pilih "Majukan saldo awal". Saldo awalnya menjadi Rp 1.000.000.000.999.
3. Buka Ubah dompet, ganti namanya saja, lalu ketuk Simpan.

**Seharusnya:** nama baru tersimpan. Bila tidak bisa, ada pesan yang menjelaskan sebabnya.

**Yang terjadi:** nama lama tetap, dan tidak ada pesan apa pun.

**Sebab:** batas nominal diperiksa pada setiap simpan, juga bila saldo awalnya tidak diganti (`data/wallets/walletRepository.ts:33`, dipakai di `data/wallets/walletRepository.ts:67`). Kartu saldo awal juga tidak menerima teks galat (`components/WalletFields.tsx:80`).

**Saran:** periksa batas hanya bila saldo awalnya diganti, dan tampilkan pesannya di kartu saldo awal.

### QA-3. Ketukan ganda membuka halaman yang sama dua kali (Rendah)

**Langkah:** di Beranda, ketuk + dua kali cepat. Hal yang sama terjadi pada kartu Saldo pribadi, satu catatan di Transaksi, dan satu dompet di Dompet.

**Seharusnya:** satu halaman terbuka, dan satu ketukan pada Tutup atau Kembali cukup untuk keluar.

**Yang terjadi:** halaman yang sama terbuka dua kali, jadi Tutup atau Kembali harus diketuk dua kali. Tidak ada catatan ganda.

**Tempat:** `features/home/HomeScreen.tsx:134` dan `features/home/HomeScreen.tsx:79`, `features/record-history/RecordsScreen.tsx:102`, `features/wallets/WalletsScreen.tsx:48`. Perintah `router.push` yang sama ada di 43 tempat, jadi halaman lain kemungkinan juga begitu. QA hanya mencoba empat tempat ini.

**Saran:** abaikan ketukan kedua selama perpindahan halaman berlangsung. Hasil ini baru dari tes. Langkah D2 di naskah uji HP memastikan apakah HP juga begitu.

### QA-4. Catatan bertanggal sesudah hari ini tidak bisa diubah sama sekali (Rendah)

**Langkah**

1. Dengan HP di zona Jayapura pukul 00.30 tanggal 22 Desember, catat "Kopi" untuk hari itu.
2. Pindah ke zona Jakarta. Sekarang masih 21 Desember pukul 22.30.
3. Buka "Kopi", ketuk Ubah transaksi, ganti namanya saja, lalu ketuk Simpan perubahan.

**Seharusnya:** belum diatur di spec. Menurut QA, nama dan nominalnya tetap boleh diubah.

**Yang terjadi:** ditolak dengan "Pilih hari ini atau hari sebelumnya.", walau tanggalnya tidak disentuh. Nama dompet juga tidak bisa diganti bila tanggal saldo awalnya sesudah hari ini. Esok harinya semuanya normal lagi, dan tidak ada data yang hilang.

**Sebab:** tanggal diperiksa pada setiap simpan, juga bila tidak diganti (`data/records/entryCheck.ts:41`, `data/wallets/walletRepository.ts:40`).

**Saran:** lihat pertanyaan 2 di bagian 5.

## 2. Perbedaan antar dokumen

QA hanya melaporkan, tidak memilih. Tidak ada yang mengubah angka.

| No. | Tentang | Yang tertulis | Dokumen lain atau aplikasi |
|---|---|---|---|
| 1 | Contoh di pesan nama kosong | Kriteria 11b dan R-3.3e (U-7): "Isi nama dulu, misalnya Kopi" untuk semua jenis. `openspec/changes/add-money-records/specs/transfers/spec.md:28` menulis hal yang sama untuk Transfer | `design.md:237` dan aplikasi memakai contoh per jenis: Kopi, Gaji, dan Tarik tunai. Bagian 11 kriteria bilang teks akhir ikut desain |
| 2 | Menempel "abc" di Nominal | Kriteria 2d dan `openspec/changes/add-money-records/specs/record-history/spec.md:193` | Tidak bisa dilakukan. Nominal memakai tombol angka sendiri dan tidak punya kolom ketik |
| 3 | Nomor keputusan di kriteria | `tahap-1/KRITERIA-TERIMA.md:5` menulis "sampai nomor 71". Bagian 2 menulis bahwa bagian 12 memuat semua pasangannya, tetapi bagian itu berhenti di 74 | Nomor 75, 76, 85, dan 90 hanya disebut di barisnya. Nomor 87, 88, 89, dan 92 belum punya baris. Hasil pemeriksaannya ada di bagian 3 |
| 4 | Gambar halaman | `tahap-1/KRITERIA-TERIMA.md:217` dan `tahap-1/KRITERIA-TERIMA.md:412` menulis "belum digambar" untuk halaman hasil pemasukan dan transfer, serta tanggal saldo awal | Sudah ada di `figcraft/tahap-1/LAYAR-TAHAP-1.md:401` dan `figcraft/tahap-1/LAYAR-TAHAP-1.md:422`: layar 61845, 61902, dan 62951 sampai 63107 |
| 5 | Cerita utama langkah 1 dan 2 | Masuk dan Keluar Rp 0 | Spec `home` dan aplikasi: keduanya baru tampil sesudah ada catatan |
| 6 | Tabel cerita utama | Baris 51 di kriteria kosong dan memotong tabelnya | Langkah 11 dan 12 tampil sebagai teks biasa, bukan baris tabel |
| 7 | Layar sementara fondasi | `openspec/changes/add-app-foundation/tasks.md:62`, `openspec/changes/add-app-foundation/tasks.md:65`, `UJI-HP-BUILD-ANDROID.md:45`, dan `UJI-HP-BUILD-ANDROID.md:72` ("Fondasi siap", "Rp25.500", "Versi database") | Layar itu sudah tidak ada. Aplikasi sekarang mulai dari perkenalan |
| 8 | Alat build Android di laptop | `PROJECT.md:41`, `SETUP-EXPO-GO.md:20`, dan `openspec/changes/add-app-foundation/design.md:79`: belum ada | Keputusan 91 dan `docs/android-test-build.md`: APK dibuat di laptop ini |
| 9 | Arti "versi uji" | Kriteria AMAN-1: versi uji menampilkan pemberitahuan data contoh | Itu hanya untuk Expo Go. APK untuk uji HP terenkripsi, jadi pemberitahuannya tidak muncul, sesuai `apk/BACA-DULU.md` |

## 3. Pemeriksaan di luar baris kriteria

Nama berkas tes di tabel ini dipersingkat. Setiap nama hanya ada satu di repo.

| Yang diperiksa | Hasil | Bukti |
|---|---|---|
| Rp 0 | Benar. Catatan Rp 0 ditolak, dompet dan "Saldo sebenarnya" boleh Rp 0, dan biaya Rp 0 berarti tanpa biaya | `SaveRecord.test.tsx:88`, `ChangeRecordScreen.test.tsx:173`, `walletRepository.test.ts:62`, `AdjustBalance.test.tsx:71`, `recordRepository.test.ts:260` |
| Nominal terbesar | Benar saat diketik dan disimpan. Satu cacat sesudah saldo awal dimajukan: QA-2 | `money.test.ts:129`, `Keypad.test.tsx:27`, `Keypad.test.tsx:41`, `recordRepository.test.ts:126`, pemeriksaan acak |
| 1 Januari dan awal bulan | Benar. Masuk dan Keluar mulai dari Rp 0, saldo tetap, dan catatan lama tetap di bulannya. Teks halaman kosongnya kurang pas: saran 1 | `HomeScreen.test.tsx:180`, percobaan QA |
| Hari ini, kemarin, dan besok | Benar. Besok tidak bisa dipilih | `DatePicker.test.tsx:33`, pemeriksaan acak |
| 29 Februari dan akhir bulan | Benar | `localDate.test.ts:12`, `localDate.test.ts:44` |
| Lewat tengah malam saat aplikasi terbuka | Benar. "Hari ini" berganti sendiri | `useToday.test.tsx:35`, `DatePicker.test.tsx:88`, `localDate.test.ts:69` |
| Jam atau zona HP mundur | Catatan aman dan tanggalnya tetap. Satu cacat: QA-4 | percobaan QA |
| Ketuk Simpan dua kali | Benar. Catatan, transfer, penyesuaian, dompet, kategori, favorit, Lewati, dan Pulihkan hanya terjadi sekali | `SaveRecord.test.tsx:133`, `recordRepository.test.ts:144`, `recordRepository.test.ts:235`, `AdjustBalance.test.tsx:88`, `NewWallet.test.tsx:122`, `SaveCategory.test.tsx:97`, `FavoritesScreen.test.tsx:147`, `FirstWallet.test.tsx:127`, `TrashScreen.test.tsx:124` |
| Ketuk +, kartu Saldo pribadi, satu catatan, atau satu dompet dua kali | Halamannya terbuka dua kali: QA-3 | percobaan QA |
| Tombol kembali HP saat isian belum disimpan | Panel tertutup lebih dulu dan isian tetap. Keluar dari halaman tidak mengubah data, tetapi isiannya hilang tanpa ditanya: pertanyaan 1 | `ChoiceSheet.test.tsx:70`, `OpeningBalanceQuestion.test.tsx:29`, `SaveRecord.test.tsx:248`, `ChangeRecordScreen.test.tsx:203`, `ChangeRecordScreen.test.tsx:232`, `NewRecordScreen.test.tsx:149`, `NewRecordScreen.test.tsx:229` |
| Hanya ada satu dompet | Benar. Transfer meminta dompet kedua dan tidak menyimpan apa pun | `Transfer.test.tsx:189` |
| Dompet terakhir diarsipkan | Benar. Aplikasi tetap jalan, Catat meminta dompet, dan halaman Dompet menawarkan "Tambah dompet" | `WalletsScreen.test.tsx:142`, percobaan QA |
| Dompet atau kategori terarsip di catatan lama | Benar. Namanya tetap tampil dan catatannya bisa diubah. Dompet arsip yang saldonya berubah aktif lagi, dan pengguna diberi tahu | `changeRecord.test.ts:208`, `changeRecord.test.ts:221`, `changeRecord.test.ts:227`, `changeRecord.test.ts:232`, `changeRecord.test.ts:247`, `trash.test.ts:170`, `trash.test.ts:178`, `trash.test.ts:190`, `ChangeRecordScreen.test.tsx:266`, `ChangeRecordScreen.test.tsx:454`, `RecordDetailScreen.test.tsx:251` |
| Transfer dengan biaya, saat diubah | Benar. Biaya bisa diganti dan dihapus, serta ikut arah dan tanggal transfernya | `ChangeRecordScreen.test.tsx:381`, `ChangeRecordScreen.test.tsx:391`, `ChangeRecordScreen.test.tsx:409`, `ChangeRecordScreen.test.tsx:425`, `openingBalanceMove.test.ts:73` |
| Transfer dengan biaya, saat dihapus dan dipulihkan | Benar. Transfer dan biayanya hilang dan kembali bersama | `trash.test.ts:58`, `RecordDetailScreen.test.tsx:212` |
| Kategori "Biaya admin" diganti nama atau diarsipkan | Benar. Biaya transfer tetap memakainya | `recordRepository.test.ts:224`, `TransferFee.test.tsx:90`, `categoryRepository.test.ts:91` |
| Tempat sampah sesudah 30 hari | Benar. Terhapus permanen beserta biaya dan bagiannya | `trash.test.ts:139`, `trash.test.ts:118` |
| Gagal menyimpan | Benar. Tidak ada data setengah jadi, isian tetap ada, dan bisa dicoba lagi | `failedWrites.test.ts:181`, `SaveRecord.test.tsx:154`, `ChangeRecordScreen.test.tsx:297` |
| Database lambat, 5 ms per perintah | 13 tindakan lain sampai di halaman yang benar: catat, ubah, hapus, pulihkan, tambah dan ubah dompet, sesuaikan saldo, ubah kategori, aktifkan lagi, dan favorit. Hanya arsip yang gagal: QA-1 | percobaan QA |
| Keputusan 75, penyesuaian di hitungan saldo | Benar | `Balance.test.tsx:54` |
| Keputusan 87, tanda di Beranda | Benar. Setiap catatan memakai tanda + atau − | `HomeScreen.test.tsx:156` |
| Keputusan 87, Transaksi yang kosong | Benar menurut kode, belum ada tesnya. Pencarian, saringan, dan Tempat sampah tetap ada | `features/record-history/RecordsScreen.tsx:60` |
| Keputusan 88, ubah belanja yang sudah dibagi | Benar | `ChangeRecordScreen.test.tsx:532`, `ChangeRecordScreen.test.tsx:495` |
| Keputusan 89, saldo tidak bisa diisi di bawah Rp 0 | Benar menurut kode, belum ada tesnya. Tombol angka tidak punya tanda minus | `components/Keypad.tsx` |
| Keputusan 92, nama dompet sama dengan jenisnya | Benar | `walletDetail.test.ts:7` |

**Pemeriksaan acak.** QA membuat hitungan saldo sendiri yang terpisah dari aplikasi, lalu menjalankan 12.000 langkah acak dengan 5.048 catatan: catat, ubah, hapus, pulihkan, transfer dengan biaya, bagi kategori, koreksi saldo, memajukan saldo awal, arsip, dan pergantian hari. Nominalnya dari Rp 1 sampai Rp 999.999.999.999. Sesudah setiap langkah, semua saldo dan jumlah dibandingkan, dan **semuanya sama**. Setiap simpan, hapus, dan pulihkan dijalankan dua kali tanpa efek ganda. Hitungan yang sengaja dibuat salah ketahuan pada langkah ke-12, jadi pemeriksaan ini memang bisa menangkap kesalahan.

## 4. Saran kecil

Bukan cacat. Aplikasi sudah sesuai spec, atau spec tidak mengaturnya.

| No. | Saran | Tempat |
|---|---|---|
| 1 | Pada hari pertama bulan baru, Transaksi menulis "Catat pemasukan atau pengeluaran pertamamu." walau bulan lalu ada catatan. Lihat pertanyaan 5 | `features/record-history/RecordsScreen.tsx:87` |
| 2 | "Catat transaksi" di halaman dompet yang kosong memilih dompet yang terakhir dipakai, bukan dompet itu. Lihat pertanyaan 3 | `features/wallets/WalletDetailScreen.tsx:84` |
| 3 | Tanggal dari tahun lain tampil tanpa tahun, misalnya di judul hari, isian Catat, dan Tempat sampah. Lihat pertanyaan 4 | `components/RecordDays.tsx:44`, `features/record-entry/EntryDate.tsx:16`, `features/trash/TrashRow.tsx:72` |
| 4 | Di Bagi kategori, Kembali membuang perubahan tanpa bertanya. Persentasenya dibulatkan satu per satu, jadi jumlahnya bisa 99% atau 101%. Bagian kelima memakai warna bagian pertama | `components/SplitEditor.tsx:193`, `components/SplitEditor.tsx:195` |
| 5 | Tempat sampah memakai jam HP. Bila jam HP dimajukan 30 hari, isinya terhapus permanen. Naskah uji HP sudah memberi peringatan | `data/records/trash.ts:16` |
| 6 | Bila jam atau zona HP mundur melewati awal bulan, catatan di bulan "berikutnya" hanya terlihat dengan saringan "Semua bulan" | `features/record-history/MonthSheet.tsx:27` |

## 5. Pertanyaan untuk owner

1. **Isian Catat yang sudah terisi lalu ditutup: perlu ditanya dulu?** Sekarang isiannya langsung hilang. Rekomendasi: ya, hanya bila sudah ada isinya.
2. **Catatan bertanggal "besok", karena jam atau zona HP mundur: boleh diubah nama dan nominalnya?** Sekarang ditolak (QA-4). Rekomendasi: boleh. Tanggal diperiksa hanya bila tanggalnya diganti.
3. **"Catat transaksi" dari halaman dompet yang kosong: langsung memilih dompet itu?** Rekomendasi: ya.
4. **Tanggal dari tahun lain: tahunnya ditampilkan?** Rekomendasi: ya, hanya bila bukan tahun ini.
5. **Bulan baru yang masih kosong: tetap menulis "pertamamu" walau sudah ada catatan lama?** Rekomendasi: ganti, misalnya "Belum ada transaksi bulan ini."

## 6. Yang hanya bisa dibuktikan di HP

| Baris | Yang harus terbukti | Langkah di naskah |
|---|---|---|
| 8a | Ketuk Simpan dua kali cepat, satu catatan | D1 |
| 8b | Tombol kembali HP sesudah "Catatan tersimpan" membuka Beranda | D1 |
| 8c | Ketuk dua kali pada transfer, penyesuaian, dompet baru, Pulihkan, dan Lewati | C2, C5, C9, C10, I2 |
| 9a | Semua tetap jalan dalam mode pesawat | B1 sampai C13 |
| 9b | Tutup segera sesudah menyimpan, catatan tetap ada satu kali | D3 |
| 9c | Internet menyala lagi, tidak ada catatan yang hilang atau ganda | D4 |
| TGL-1 | Pindah ke zona Jayapura, tanggal catatan tetap | H1 sampai H4 |
| AKSES-1 | HP abu-abu, tanda dan pilihan tetap terbedakan | F5 |
| AKSES-3 | Huruf 200%, tidak ada teks terpotong | F1, F2, I1 |
| AKSES-5 | TalkBack membacakan tombol, nominal, dan galat | G1 sampai G6 |
| PRD 5.1 | Tidak ada catatan yang keluar dari HP | J2, perlu laptop |
| PRIV-1 | Tidak ada nama atau nominal di log HP | J2, perlu laptop |
| AMAN-1 | Berkas data di HP tidak terbaca, dan Expo Go menampilkan pemberitahuan | J1 dan J3, perlu laptop |
| UMUM-4 | Angka sama di Android dan iPhone | K, perlu iPhone |

Di luar 14 baris itu, HP juga perlu memastikan QA-1 (langkah C12 dan D5), QA-3 (langkah D2), layar pembuka tanpa kilatan putih (langkah B2 dan B3), dan papan ketik yang tidak menutupi tombol (bagian E). Kecepatan dengan ribuan catatan belum punya langkah, karena naskah hanya memakai sedikit data contoh. Audit developer juga mencatat hal itu sebagai belum diperiksa.

**Pemeriksaan enkripsi tidak bisa dengan APK uji yang biasa.** Alat `periksa-database-hp.mjs` membaca berkas lewat `run-as`, dan Android hanya mengizinkannya untuk aplikasi yang dibuat dalam mode debug. Dengan APK biasa, alat itu berhenti dengan pesan "Database tidak ditemukan", padahal bukan itu sebabnya. Yang diperlukan adalah aplikasi debug yang memakai SQLCipher. Aplikasi uji dari Expo tanggal 27 Desember kemungkinan masih cocok, karena paket di `mobile/package.json` tidak berubah sejak itu. QA belum mencobanya.

## 7. Celah tes

1. **Tes layar tidak pernah memakai database yang butuh waktu.** Itu sebabnya QA-1 lolos. Satu tes dengan jeda 5 ms per perintah untuk setiap tombol simpan sudah cukup.
2. Delapan baris belum punya tes yang memeriksa hasilnya. Tabelnya ada di bawah daftar ini.
3. Tes 7b dan 7c memakai kategori Hiburan, bukan Belanja Harian. Tes 12a tidak memeriksa ikon.
4. Tes PRIV-1 untuk catatan tidak memeriksa nama dompet di isi galat.
5. Keputusan 89 dan Transaksi kosong di keputusan 87 belum punya tes.

| Baris | Yang belum diperiksa tes | Tempat di kode |
|---|---|---|
| 2b | Kategori, dompet, dan tanggal tetap sesudah nominal Rp 0 ditolak. Tesnya baru memeriksa nama | `features/record-entry/EntryPage.tsx:86` |
| 5h | Tidak ada pilihan jenis di Ubah transaksi untuk pemasukan dan transfer. Tesnya baru memeriksa pengeluaran | `features/record-history/ChangePage.tsx:22` |
| S-2 | Tanggal besok tidak bisa dipilih dari Pemasukan, Transfer, dan Ubah transaksi | `components/EntryPanels.tsx:90`, `components/DatePicker.tsx:114` |
| R-3.1b | Favorit tetap bernama Kopi sesudah nama di catatannya diganti | `data/favorites/favoriteRepository.ts:112` |
| R-3.3h | Urutan favorit tetap bila nama diketik sendiri lalu disimpan | `data/favorites/favoriteRepository.ts:116` |
| R-4.2i | Penolakan sesudah satu dari dua bagian dihapus | `components/SplitEditor.tsx:121`, `components/SplitEditor.tsx:101` |
| D-7 | Saringan tetap sesudah kembali dari satu catatan. Tesnya baru memeriksa pencarian | `features/record-history/RecordsScreen.tsx:29` |
| UMUM-6 | Teks aplikasi berganti dengan bahasa kedua. Tesnya baru mengganti nama kategori bawaan. Baris ini belum dicoba QA | `i18n/translate.ts:23` |

## 8. Cara meninjau dan batasnya

- **Tes yang dijalankan QA:** 76 dari 107 berkas tes di repo, 863 tes, semuanya lulus. Setiap tes yang disebut di dokumen ini ada di dalamnya.
- **Tidak dijalankan QA:** 31 berkas tes lain, pemeriksaan tipe dan gaya kode, serta build Android. Angka 1.180 tes lulus berasal dari developer.
- **Percobaan QA:** tes sementara di folder kerja QA (`tinjauan-tahap-1\tes-sementara`), tidak masuk repo. Repo tidak diubah.
- **Naskah uji HP** sudah dijalankan sebagai tes layar, langkah C1 sampai I2, hanya dengan tombol seperti pengguna. Semua angka dan tulisan cocok, dan D2 memperlihatkan QA-3. Papan ketik HP, TalkBack, huruf besar, dan layar abu-abu tidak bisa diperiksa dengan cara ini.
- **Aturan bukti:** tes dihitung sebagai bukti hanya bila memeriksa hasil barisnya. Tes yang hanya memeriksa sebagian ditulis "belum cukup".
- **Batas:** semua tes berjalan di laptop dengan database tanpa enkripsi di memori. Tampilan, papan ketik, enkripsi, dan kecepatan di HP belum terbukti.

## 9. Semua baris kriteria

Status: **Tes** = ditunjukkan tes. **Kode** = hanya dibaca di kode. **HP** = perlu HP. **Tidak cocok** = kriteria dan aplikasi berbeda. Tanda seperti `%s` di nama tes berarti satu tes yang diulang dengan beberapa contoh. "Percobaan QA" dijelaskan di bagian 8.

### Cerita utama

Semua langkah diperiksa berurutan oleh dua tes yang sama:

- `test/mainStory.test.tsx:66` main story: shows the correct numbers after each step
- `data/records/mainStory.test.ts:42` gives the correct numbers after each step

| Langkah | Uji | Status | Catatan |
|---|---|---|---|
| 1 | Perkenalan: buat "Tunai" dengan saldo awal Rp 100.000 | Tes | Masuk dan Keluar Rp 0 hanya diperiksa di tes data. Beranda baru menampilkan keduanya sesudah ada catatan, sesuai spec `home`. |
| 2 | Tambah dompet "Rekening Utama", Rekening bank, Rp 1.000.000 | Tes | Saldo pribadi Rp 1.100.000 serta Masuk dan Keluar Rp 0 hanya diperiksa di tes data. |
| 3 | Catat keluar "Makan" Rp 25.500 dari Tunai, Makan & Minum | Tes |  |
| 4 | Catat masuk "Gaji" Rp 5.000.000 ke Rekening Utama, kategori Gaji | Tes |  |
| 5 | Transfer "Tarik tunai" Rp 50.000 dari Rekening Utama ke Tunai, biaya Rp 2.500 | Tes |  |
| 6 | Catat keluar "Belanja dapur" Rp 100.000 dari Tunai, bagi Makan & Minum Rp 70.000 dan Rumah Rp 30.000 | Tes |  |
| 7 | Ubah "Makan" menjadi Rp 20.000 | Tes |  |
| 8 | Hapus "Belanja dapur" | Tes |  |
| 9 | Pulihkan "Belanja dapur" | Tes |  |
| 10 | Sesuaikan saldo Tunai menjadi Rp 25.000 | Tes |  |
| 11 | Catat keluar "Parkir" Rp 5.000 dari Tunai pada 19 Des, Transportasi. Pilih "Majukan saldo awal ke 19 Des" | Tes |  |
| 12 | Tambah dompet "Dompet lama" Rp 0, lalu arsipkan | Tes | Angkanya benar. Tes tidak memeriksa halaman mana yang terbuka sesudah arsip, lihat QA-1. |
| akhir | Tutup aplikasi lalu buka lagi | Tes | Tes membuka ulang aplikasi dengan database yang sama di memori. Tutup dan buka di HP diuji di 9b. |

### CAT-1 Saldo dihitung dari catatan

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 1a | Buat dompet Rp 100.000, catat keluar Rp 25.500 | Tes | `data/wallets/walletTotals.test.ts:44` CAT-1: calculates the balance from the opening balance and the records; `features/wallets/Balance.test.tsx:36` CAT-1: shows the opening balance, the change and the record; `features/wallets/NewWallet.test.tsx:60` CAT-1: a new wallet opens its calculation, and back goes to Dompet |  |
| 1b | Ketuk angka saldo di halaman dompet | Tes | `features/wallets/Balance.test.tsx:36` CAT-1: shows the opening balance, the change and the record; `features/wallets/WalletDetail.test.tsx:87` CAT-1: a tap on the balance opens the calculation |  |
| 1c | Dompet Rp 10.000, catat keluar Rp 25.500 | Tes | `data/wallets/walletTotals.test.ts:61` PRD 4.4: accepts a balance below zero |  |
| 1d | Buat dompet tanpa mengisi saldo | Tes | `features/wallets/NewWallet.test.tsx:75` goes back to the entry form that asked for a wallet; `features/onboarding/FirstWallet.test.tsx:61` PRD 2.1: accepts Rp 0 |  |
| 1e | Buat dompet tanpa nama | Tes | `features/wallets/NewWallet.test.tsx:106` asks for a name, and refuses the name of an active and of an archived wallet; `components/WalletFields.test.tsx:82` CAT-2: shows the error %s next to the name; `features/onboarding/FirstWallet.test.tsx:70` shows the error of an empty name and keeps the page |  |
| 1f | Buat tiga dompet, lalu buka Dompet | Tes | `features/wallets/WalletsScreen.test.tsx:62` PRD 2.1: shows the total, the number and each wallet in the order of creation; `data/wallets/walletRepository.test.ts:62` PRD 2.1: accepts Rp 0 and gives the wallets in the order of creation |  |

### CAT-2 Isian salah ditolak, isian lain tetap ada

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 2a | Buka Pengeluaran baru, ketuk Simpan | Tes | `features/record-entry/SaveRecord.test.tsx:88` CAT-2: shows all errors together next to the fields |  |
| 2b | Isi "Kopi" dan Makan & Minum, nominal Rp 0, ketuk Simpan | Kode | Belum cukup: `features/record-entry/SaveRecord.test.tsx:106` CAT-2: keeps the input, and a correction removes only its error; `features/record-history/ChangeRecordScreen.test.tsx:173` CAT-2: refuses an amount of zero and keeps the record | Tes hanya memeriksa bahwa nama tetap. Kategori, dompet, dan tanggal tidak diperiksa. Percobaan QA: benar. |
| 2c | Isi nominal Rp 18.000 setelah 2b | Tes | `features/record-entry/SaveRecord.test.tsx:106` CAT-2: keeps the input, and a correction removes only its error |  |
| 2d | Di Ubah transaksi, tempel "abc" di Nominal, ketuk Simpan perubahan | Tidak cocok | Terkait: `features/record-history/ChangeRecordScreen.test.tsx:173` CAT-2: refuses an amount of zero and keeps the record; `data/records/changeRecord.test.ts:172` CAT-2: has the checks of a new record, and an error keeps the record | Langkahnya tidak bisa dilakukan. Nominal memakai tombol angka sendiri, jadi tidak ada tempat menempel "abc". Penolakan Rp 0 di Ubah transaksi sudah dites. |
| 2e | Ketuk 1, 8, 000, lalu tombol hapus | Tes | `domain/money.test.ts:122` CAT-2: makes an amount from the keys; `components/Keypad.test.tsx:16` CAT-2: gives the new amount after a key |  |
| 2f | Isi Rp 999.999.999.999, lalu ketuk 9 | Tes | `domain/money.test.ts:129` ignores a key that makes the amount larger than the limit; `components/Keypad.test.tsx:27` changes nothing after a digit past the limit; `components/Keypad.test.tsx:41` shows %d in the size %d; `components/Keypad.test.tsx:62` AKSES-5: keeps a large amount on one line, and gives it a name | "Tetap satu baris" di HP ikut dilihat di naskah uji HP. |
| 2g | Buat penyimpanan gagal di tes, ketuk Simpan | Tes | `features/record-entry/SaveRecord.test.tsx:154` CAT-2: a failed save keeps the form, and a new try makes one record; `features/record-history/ChangeRecordScreen.test.tsx:297` CAT-9: a failed save keeps the input, and the next one saves it; `test/failedWrites.test.ts:181` CAT-2, PRD 4.3: %s changes nothing when one of its steps fails |  |
| 2h | Cari cara mengetik sen di semua isian uang | Tes | `components/Keypad.test.tsx:16` CAT-2: gives the new amount after a key |  |

### CAT-3 Transfer bukan uang masuk atau keluar

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 3a | A Rp 1.000.000, B Rp 200.000. Transfer Rp 50.000 dari A ke B | Tes | `data/records/recordRepository.test.ts:196` CAT-3: moves the same amount between two wallets; `data/records/recordTotals.test.ts:55` CAT-3: the month totals do not have a transfer; `features/home/HomeScreen.test.tsx:135` UMUM-1, CAT-3, PRD 4.4: totals have no transfer and no adjustment |  |
| 3b | Dari berisi Rekening Utama. Buka Ke, ketuk Rekening Utama | Tes | `components/WalletPicker.test.tsx:61` CAT-3: does not select the wallet of the other side for the %s; `features/record-entry/Transfer.test.tsx:121` PRD 4.3: the wallet of the other side is not a possible choice; `features/record-history/ChangeRecordScreen.test.tsx:360` CAT-5: a new destination changes the old and the new wallet; `features/record-history/ChangeRecordScreen.test.tsx:371` CAT-5: a new source changes the old and the new wallet |  |
| 3c | Buka Transfer saat hanya ada satu dompet | Tes | `features/record-entry/Transfer.test.tsx:189` CAT-3: asks for a second wallet and saves no transfer; `data/records/defaultWallets.test.ts:48` PRD 4.3: gives no destination when there is one wallet |  |
| 3d | Buka halaman dompet A dan B | Tes | `features/wallets/WalletDetail.test.tsx:49` CAT-3: Masuk and Keluar of this month include transfers, and the heading says so; `data/records/recordTotals.test.ts:83` CAT-3: the totals of one wallet include transfers and their fee |  |
| 3e | Buat transfer gagal di tengah lewat tes | Tes | `data/records/recordRepository.test.ts:265` PRD 4.3: a stop before the fee is saved changes nothing; `test/failedWrites.test.ts:181` CAT-2, PRD 4.3: %s changes nothing when one of its steps fails |  |
| 3f | Dari Tunai, Ke Rekening Utama. Ketuk Tukar Dari dan Ke | Tes | `features/record-entry/Transfer.test.tsx:136` decision 90: "Tukar Dari dan Ke" changes the direction and keeps the other input; `domain/records/entryForm.test.ts:103` decision 90: changes the direction of a transfer and keeps the other input; `features/record-history/ChangeRecordScreen.test.tsx:381` decision 90: "Tukar Dari dan Ke" changes the direction and moves the fee | Tanggal yang tetap diperiksa di tes aturan isian, bukan di tes layar. |

### CAT-4 Hanya biaya transfer yang menjadi pengeluaran

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 4a | A Rp 1.000.000, B Rp 200.000. Transfer Rp 50.000 dengan biaya Rp 2.500 | Tes | `features/record-entry/Transfer.test.tsx:96` CAT-4: only the fee makes the source smaller than the amount; `components/TransferFee.test.tsx:40` CAT-4: adds a fee of Rp 2.500 and shows the total; `data/records/recordRepository.test.ts:210` CAT-4: the source pays the fee, which is an expense with a link; `data/records/recordTotals.test.ts:73` CAT-4, KAY-1: the month totals have a fee and a purchase with a card |  |
| 4b | Buka Transaksi | Tes | `features/record-history/RecordsScreen.test.tsx:73` PRD 2.1, CAT-3, CAT-4: groups the rows by day, with the expenses of the day; `data/records/recordList.test.ts:92` CAT-4: shows the fee below its transfer and counts it in the day |  |
| 4c | Saring kategori Biaya admin | Tes | `data/records/recordList.test.ts:92` CAT-4: shows the fee below its transfer and counts it in the day |  |
| 4d | Biarkan biaya "Tidak ada" | Tes | `data/records/recordRepository.test.ts:260` CAT-4: a fee of Rp 0 is no fee; `features/record-history/RecordDetailScreen.test.tsx:116` CAT-4: shows no row for the fee when there is no fee; `components/TransferFee.test.tsx:71` CAT-4: keeps a fee of Rp 0 as no fee |  |
| 4e | Ketuk baris "Biaya transfer" di Transaksi | Tes | `components/RecordRow.test.tsx:60` CAT-4: the fee opens its transfer; `features/record-history/RecordDetailScreen.test.tsx:99` CAT-4: a tap on the fee in the list opens the transfer; `data/records/changeRecord.test.ts:159` refuses a different type, an adjustment, a fee, and a record that is not there |  |
| 4f | Dari hasil 4a, ubah biaya menjadi Rp 5.000. Lalu buka lagi dan ketuk "Hapus biaya" | Tes | `features/record-history/ChangeRecordScreen.test.tsx:391` PRD 4.3: a new fee changes the source and the money out; `features/record-history/ChangeRecordScreen.test.tsx:409` PRD 4.3: "Hapus biaya" removes the fee and its row; `components/TransferFee.test.tsx:61` CAT-4: gives "Tidak ada" again after "Hapus biaya" |  |
| 4g | Ganti nama Biaya admin menjadi "Biaya bank" dan arsipkan. Lalu transfer dengan biaya Rp 2.500 | Tes | `data/records/recordRepository.test.ts:224` CAT-13: the fee keeps its category after a new name and an archive; `components/TransferFee.test.tsx:90` CAT-13: uses the new name of the category, and no total for an amount of Rp 0 |  |

### CAT-5 Semua angka mengikuti perubahan

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 5a | Tunai Rp 82.000 setelah "Kopi" Rp 18.000. Ubah menjadi Rp 20.000 | Tes | `features/record-history/ChangeRecordScreen.test.tsx:98` CAT-5: a new amount changes the detail, the balance and the total of the day; `data/records/changeRecord.test.ts:34` CAT-5: a change of the amount changes the balance and the totals |  |
| 5b | Pindahkan "Kopi" Rp 18.000 dari Tunai ke Dompet digital Rp 100.000 | Tes | `features/record-history/ChangeRecordScreen.test.tsx:110` CAT-5: a new wallet changes the two balances; `data/records/changeRecord.test.ts:41` CAT-5: a change of the wallet changes the two balances |  |
| 5c | Ubah tanggal 1 Des menjadi 30 Nov | Tes | `features/record-history/ChangeRecordScreen.test.tsx:147` CAT-5: a date in a different month moves the record and keeps the balance; `features/record-history/ChangeRecordScreen.test.tsx:211` PRD 4.4: moves the opening balance to the new date and keeps the balance; `data/records/changeRecord.test.ts:48` CAT-5: a change of the date moves the record to a different month |  |
| 5d | Ubah kategori menjadi Hiburan | Tes | `features/record-history/ChangeRecordScreen.test.tsx:133` CAT-5: the filter shows the record in its new category only; `data/records/changeRecord.test.ts:60` CAT-5: a change of the category changes the filter |  |
| 5e | Ubah transfer Rp 50.000 menjadi Rp 60.000 | Tes | `features/record-history/ChangeRecordScreen.test.tsx:349` CAT-5: a new amount changes the two balances |  |
| 5f | Ubah saldo awal Rp 1.500.000 menjadi Rp 1.600.000 | Tes | `features/wallets/ChangeWallet.test.tsx:45` CAT-5: a new opening balance changes the balance and Saldo pribadi |  |
| 5g | Ubah isian, lalu kembali tanpa menyimpan | Tes | `features/record-history/ChangeRecordScreen.test.tsx:203` CAT-5: a return without a save changes nothing |  |
| 5h | Buka Ubah transaksi untuk pengeluaran, pemasukan, dan transfer | Kode | Belum cukup: `features/record-history/ChangeRecordScreen.test.tsx:167` decision 71: the page has no control for the type; `data/records/changeRecord.test.ts:159` refuses a different type, an adjustment, a fee, and a record that is not there | Tes layar hanya memeriksa pengeluaran. Percobaan QA: pemasukan dan transfer juga benar. |

### CAT-6 Hapus dan pulihkan

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 6a | Ketuk hapus di "Kopi" Rp 18.000 | Tes | `features/record-history/RecordDetailScreen.test.tsx:180` AKSES-6: asks first, and "Batal" changes nothing |  |
| 6b | Ketuk Batal | Tes | `features/record-history/RecordDetailScreen.test.tsx:180` AKSES-6: asks first, and "Batal" changes nothing |  |
| 6c | Ketuk Hapus | Tes | `features/record-history/RecordDetailScreen.test.tsx:191` CAT-6: "Hapus" puts the money back and opens the trash; `data/records/trash.test.ts:39` CAT-6: a restore gives the same numbers as before the deletion; `features/trash/TrashScreen.test.tsx:51` CAT-6: shows the newest deletion first with the days that are left |  |
| 6d | Ketuk Pulihkan | Tes | `features/trash/TrashScreen.test.tsx:110` CAT-6: a restore gives the same numbers and opens Transaksi; `data/records/trash.test.ts:39` CAT-6: a restore gives the same numbers as before the deletion |  |
| 6e | Hapus pada 21, 18, dan 14 Des, lihat pada 21 Des | Tes | `features/trash/TrashScreen.test.tsx:51` CAT-6: shows the newest deletion first with the days that are left; `data/records/trash.test.ts:118` shows the newest deletion first, with the local days that are left |  |
| 6f | Majukan 30 hari di tes, buka aplikasi | Tes | `data/records/trash.test.ts:139` CAT-6: day 30 removes the record, its fee, its parts and its history; `hooks/useToday.test.tsx:62` CAT-6, CAT-7: adds the categories at the start and removes old records at a new day |  |
| 6g | Dari hasil 4a, hapus transfernya, lalu pulihkan | Tes | `data/records/trash.test.ts:58` CAT-6: a transfer and its fee move as one event; `features/record-history/RecordDetailScreen.test.tsx:212` CAT-6: a transfer tells its two wallets and its fee; `features/trash/TrashScreen.test.tsx:82` CAT-6: each type has its own row |  |

### CAT-7 Kategori

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 7a | Buka aplikasi baru, lihat Kategori | Tes | `data/categories/categoryRepository.test.ts:59` CAT-13: has the 13 built-in categories in the order of the list; `features/categories/CategoriesScreen.test.tsx:41` PRD 2.1: shows the categories of the two lists with their numbers; `components/AppFrame.test.tsx:71` CAT-7: adds the built-in categories, and each one has a name |  |
| 7b | Arsipkan Belanja Harian yang pernah dipakai | Tes | `features/categories/ArchiveCategory.test.tsx:59` AKSES-6: asks first, and Batal keeps the category; `features/categories/ArchiveCategory.test.tsx:77` CAT-7: an old record keeps its category | Tes memakai Hiburan, bukan Belanja Harian. Halaman sesudah arsip: lihat QA-1. |
| 7c | Buka Diarsipkan, aktifkan lagi | Tes | `features/categories/ArchiveCategory.test.tsx:131` CAT-7: an activated category is in the panel again | Tes memakai Hiburan. |
| 7d | Tambah "Olahraga" di Pengeluaran | Tes | `features/categories/SaveCategory.test.tsx:41` CAT-7: a new category is in its own list only; `data/categories/categoryRepository.test.ts:145` CAT-13: adds a category to one list, one time for one id |  |
| 7e | Ganti nama Hiburan menjadi Hobi | Tes | `features/categories/SaveCategory.test.tsx:116` CAT-13: an old record shows the new name |  |
| 7f | Simpan kategori tanpa nama | Tes | `features/categories/SaveCategory.test.tsx:70` CAT-4: shows what is wrong with the name and keeps the input |  |
| 7g | Cari "Olahraga" sebelum dibuat | Tes | `features/categories/CategoriesScreen.test.tsx:73` UMUM-3: an empty search has two next steps |  |
| 7h | Tambah " hiburan " di Pengeluaran | Tes | `features/categories/SaveCategory.test.tsx:70` CAT-4: shows what is wrong with the name and keeps the input; `data/categories/categoryRepository.test.ts:166` decision 70: refuses an equal name in the same list, also from the archive |  |
| 7i | Arsipkan Hiburan, lalu tambah "Hiburan" lagi di Pengeluaran | Tes | `features/categories/SaveCategory.test.tsx:87` CAT-7: the name of an archived category is taken; `data/categories/categoryRepository.test.ts:166` decision 70: refuses an equal name in the same list, also from the archive |  |
| 7j | Tambah "Hiburan" di Pemasukan | Tes | `features/categories/SaveCategory.test.tsx:60` CAT-7: the same name is allowed in the other list; `data/categories/categoryRepository.test.ts:166` decision 70: refuses an equal name in the same list, also from the archive |  |
| 7k | Arsipkan Bonus, Hadiah, dan Lainnya di Pemasukan, lalu arsipkan Gaji | Tes | `features/categories/ArchiveCategory.test.tsx:91` CAT-7: the last active category of type %s stays active; `data/categories/categoryRepository.test.ts:107` decision 70: keeps one active category in each list |  |
| 7l | Ganti nama "Hiburan" menjadi "HIBURAN" | Tes | `features/categories/SaveCategory.test.tsx:136` CAT-7: a category can keep its own name with other letters; `data/categories/categoryRepository.test.ts:180` decision 70: changes only the capital letters of a name |  |
| 7m | Arsipkan Biaya admin | Tes | `data/categories/categoryRepository.test.ts:91` CAT-7: archives and activates a category, and keeps its place and its history; `data/records/recordRepository.test.ts:224` CAT-13: the fee keeps its category after a new name and an archive |  |

### CAT-8 Dua ketukan cepat, satu catatan. Uji HP

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 8a | Tunai Rp 100.000. Ketuk Simpan dua kali cepat untuk Rp 18.000 | HP | Sebagian: `features/record-entry/SaveRecord.test.tsx:133` CAT-8: two fast taps make one record; `data/records/recordRepository.test.ts:144` CAT-8: two saves with one id make one record | Logikanya sudah lulus tes. |
| 8b | Sesudah "Catatan tersimpan", tekan tombol kembali HP | HP | Sebagian: `features/record-entry/SavedRecord.test.tsx:142` CAT-8: the back button of the phone opens Beranda and not the form | Logikanya sudah lulus tes. |
| 8c | Ketuk dua kali cepat pada simpan transfer, penyesuaian, dompet baru, Lewati, dan Pulihkan | HP | Sebagian: `data/records/recordRepository.test.ts:235` CAT-8: two saves make one transfer and one fee; `features/wallets/AdjustBalance.test.tsx:88` CAT-8: two fast taps make one adjustment; `features/wallets/NewWallet.test.tsx:122` makes one wallet from two fast taps; `features/onboarding/FirstWallet.test.tsx:127` CAT-8: two fast taps on "Lewati" make one wallet; `features/trash/TrashScreen.test.tsx:124` CAT-8: two fast taps restore one time | Logikanya sudah lulus tes untuk kelima tombol. |

### CAT-9 Tanpa internet. Uji HP

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 9a | Mode pesawat: catat Rp 25.500 dari Rp 100.000, ubah menjadi Rp 20.000, hapus, pulihkan | HP | Belum ada tes | Kode tidak memanggil jaringan. Angkanya sama dengan langkah 3, 7, 8, dan 9 di cerita utama. |
| 9b | Tutup aplikasi segera sesudah "Catatan tersimpan", buka lagi | HP | Sebagian: `data/migrations/runMigrations.test.ts:54` CAT-9: keeps the rows that refer to a table that a migration makes again; `data/migrations/runMigrations.test.ts:62` CAT-9: refuses a migration that breaks a reference and changes nothing | Tes hanya mencakup data yang tetap ada sesudah pembaruan aplikasi. |
| 9c | Matikan mode pesawat | HP | Belum ada tes |  |

### CAT-10 Kartu kredit

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 10a | Kartu terutang Rp 500.000. Belanja Rp 100.000 dengan kartu | Tes | `data/records/recordRepository.test.ts:274` CAT-10: the payment of a credit card makes no second expense; `data/records/recordTotals.test.ts:73` CAT-4, KAY-1: the month totals have a fee and a purchase with a card; `features/home/HomeScreen.test.tsx:192` UMUM-1: a purchase with a credit card changes "Keluar" and not "Saldo pribadi" |  |
| 10b | Transfer Rp 600.000 dari Rekening Utama Rp 1.000.000 ke kartu | Tes | `data/records/recordRepository.test.ts:274` CAT-10: the payment of a credit card makes no second expense |  |
| 10c | Tiga dompet berjumlah Rp 28.400.000. Tambah kartu dengan "Saldo awal terutang" Rp 500.000, lalu belanja Rp 100.000 dengan kartu | Tes | `data/wallets/walletTotals.test.ts:73` KAY-1: a purchase with a credit card changes the owed amount only; `domain/wallets/personalBalance.test.ts:16` KAY-1: does not include a credit card |  |
| 10d | Kartu terutang Rp 500.000. Transfer Rp 550.000 ke kartu | Tes | `features/wallets/WalletsScreen.test.tsx:118` CAT-10: a credit card with too much money shows it; `features/wallets/WalletDetail.test.tsx:121` shows how much a credit card is overpaid; `components/WalletPicker.test.tsx:36` CAT-10: shows a card with the balance %d as "%s"; `data/records/recordRepository.test.ts:274` CAT-10: the payment of a credit card makes no second expense | Tes teks memakai saldo kartu yang sudah jadi, bukan sesudah transfer Rp 550.000. |

### CAT-11 Nama wajib

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 11a | Ketik "Kopi susu" | Tes | `domain/records/entryForm.test.ts:68` R-3.1: changes only the name when the user selects a favorite |  |
| 11b | Isi tiga spasi, ketuk Simpan. Ulangi di Pemasukan dan Transfer | Tidak cocok | Terkait: `features/record-entry/SaveRecord.test.tsx:97` U-7: the example of an empty name follows the type; `features/record-entry/Transfer.test.tsx:149` CAT-2: shows the errors together and keeps the two wallets; `features/record-history/ChangeRecordScreen.test.tsx:248` U-7: the example of an empty name for an %s; `features/record-history/ChangeRecordScreen.test.tsx:188` CAT-11: refuses the name "%s" and keeps the amount | Ditolak dengan benar, tetapi contohnya mengikuti jenis: "misalnya Gaji" dan "misalnya Tarik tunai". Kriteria menulis "misalnya Kopi" untuk semua. |
| 11c | Isi "Belanja bulanan keluarga di Pasar Minggu dan Depok" (50 huruf) | Tes | `features/record-entry/SaveRecord.test.tsx:121` CAT-2: refuses a name of 51 characters and keeps all its text; `data/records/recordRepository.test.ts:133` CAT-11: accepts a name of 50 characters and refuses a name of 51 |  |
| 11d | Isi "Belanja bulanan keluarga di Pasar Minggu dan Blok M" (51 huruf) | Tes | `features/record-entry/SaveRecord.test.tsx:121` CAT-2: refuses a name of 51 characters and keeps all its text; `data/records/recordRepository.test.ts:133` CAT-11: accepts a name of 50 characters and refuses a name of 51 |  |
| 11e | Ulangi 11c dan 11d untuk nama dompet, kategori, dan favorit | Tes | `data/wallets/walletRepository.test.ts:101` decision 71: accepts a name of 50 characters and refuses 51; `components/WalletFields.test.tsx:82` CAT-2: shows the error %s next to the name; `data/categories/categoryRepository.test.ts:156` CAT-2: refuses an empty name and a name of 51 characters; `features/categories/SaveCategory.test.tsx:70` CAT-4: shows what is wrong with the name and keeps the input; `data/favorites/favoriteRepository.test.ts:44` CAT-11: accepts a name of 50 characters and refuses 51 characters and no name; `features/favorites/FavoritesScreen.test.tsx:117` U-22: accepts 50 characters, and keeps the text of 51 characters |  |

### CAT-12 Ganti jenis dari judul

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 12a | Ketuk judul | Tes | `features/record-entry/NewRecordScreen.test.tsx:113` CAT-12: gives a mark to the current type and keeps the amount and the name | Ikon tidak diperiksa tes. Di kode, ketiga jenis punya ikon (`features/record-entry/TypeMenu.tsx:49`). |
| 12b | Isi Rp 18.000, "Kopi", 19 Des, lalu pilih Pemasukan | Tes | `domain/records/entryForm.test.ts:36` CAT-12: keeps the amount, the name and the date and clears the category for %s; `features/record-entry/NewRecordScreen.test.tsx:113` CAT-12: gives a mark to the current type and keeps the amount and the name |  |
| 12c | Pilih Transfer | Tes | `features/record-entry/Transfer.test.tsx:87` CAT-12: shows two wallets and the fee in place of the category |  |

### CAT-13 Kategori wajib

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| 13a | Isi Rp 5.000.000 dan "Gaji" di Pemasukan, ketuk Simpan tanpa kategori | Tes | `features/record-entry/SaveRecord.test.tsx:88` CAT-2: shows all errors together next to the fields; `features/record-entry/SaveRecord.test.tsx:106` CAT-2: keeps the input, and a correction removes only its error; `data/records/recordRepository.test.ts:118` CAT-13: refuses an income without a category, and only that |  |
| 13b | Pilih satu kategori | Tes | `features/record-entry/NewRecordScreen.test.tsx:177` CAT-13: a category changes only the category; `components/CategoryPanel.test.tsx:28` CAT-13: gives one category after a tap |  |
| 13c | Buka pilihan lalu tutup | Tes | `components/CategoryPanel.test.tsx:36` CAT-13: changes nothing after a close; `features/record-entry/NewRecordScreen.test.tsx:222` closes a panel without a change |  |

### Dompet terpilih dan halaman hasil (nomor 65 dan 66)

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| H-1 | Simpan pengeluaran "Kopi" Rp 18.000 | Tes | `features/record-entry/SavedRecord.test.tsx:53` AKSES-6: an expense |  |
| H-2 | Simpan pemasukan "Gaji" Rp 5.000.000 | Tes | `features/record-entry/SavedRecord.test.tsx:67` AKSES-6: an income |  |
| H-3 | Simpan transfer Rp 50.000 dengan biaya Rp 2.500 | Tes | `features/record-entry/SavedRecord.test.tsx:81` AKSES-6: a transfer has two wallets and the fee, and no category |  |
| H-4 | Catat pengeluaran dari Tunai dan pemasukan ke Rekening Utama. Buka lagi kedua isian | Tes | `features/record-entry/NewRecordScreen.test.tsx:94` CAT-1: selects the last wallet of each type; `data/records/defaultWallets.test.ts:56` PRD 2.1: gives the last wallet of each type, and the first wallet without a record |  |
| H-5 | Buka Pengeluaran saat belum ada catatan pengeluaran | Tes | `features/record-entry/NewRecordScreen.test.tsx:83` CAT-1: opens a new expense with its start values; `data/records/defaultWallets.test.ts:56` PRD 2.1: gives the last wallet of each type, and the first wallet without a record |  |

### Tanggal dan saldo awal (nomor 57 dan 60)

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| S-1 | Pada 21 Des, buka pilihan tanggal | Tes | `components/DatePicker.test.tsx:24` TGL-1: gives the local date of the selected day after the confirmation; `components/DatePicker.test.tsx:33` TGL-1: does not select a day after the current day; `components/DatePicker.test.tsx:88` TGL-1: opens a new current day when the day changes; `data/records/openingBalanceMove.test.ts:25` TGL-1: accepts the current day and refuses the next day |  |
| S-2 | Ulangi S-1 di Pemasukan, Transfer, dan Ubah transaksi | Kode | Belum cukup: `components/DatePicker.test.tsx:33` TGL-1: does not select a day after the current day | Keempat isian memakai kalender yang sama, tetapi tidak ada tes yang membukanya dari Pemasukan, Transfer, atau Ubah transaksi lalu memeriksa 22 Des. Percobaan QA: benar. |
| S-3 | Dompet Rp 100.000 dengan saldo awal 21 Des. Catat keluar Rp 25.500 pada 19 Des, ketuk Simpan | Tes | `features/record-entry/SaveRecord.test.tsx:196` PRD 4.4: moves the opening balance and keeps the balance; `data/records/openingBalanceMove.test.ts:36` PRD 4.4: asks before it moves the opening balance, and saves nothing |  |
| S-4 | Dari S-3, pilih majukan | Tes | `features/record-entry/SaveRecord.test.tsx:196` PRD 4.4: moves the opening balance and keeps the balance; `data/records/openingBalanceMove.test.ts:58` keeps the balance when it moves for %s |  |
| S-5 | Dari S-3, pilih ganti tanggal | Tes | `features/record-entry/SaveRecord.test.tsx:227` PRD 4.4: opens the calendar and keeps the input |  |
| S-6 | Seperti S-3, tetapi pemasukan Rp 50.000 | Tes | `data/records/openingBalanceMove.test.ts:58` keeps the balance when it moves for %s; `features/record-entry/SaveRecord.test.tsx:214` PRD 4.4: moves the opening balance for an income |  |
| S-7 | Rekening Utama Rp 1.000.000 dan Tunai Rp 200.000, saldo awal 21 Des. Transfer Rp 50.000 dengan biaya Rp 2.500 pada 19 Des, lalu majukan | Tes | `features/record-entry/Transfer.test.tsx:225` PRD 4.4: moves the opening balance of the two wallets; `components/OpeningBalanceQuestion.test.tsx:52` asks about two wallets with the same date in one text; `data/records/openingBalanceMove.test.ts:73` moves the two wallets of a transfer with a fee |  |
| S-8 | Kartu terutang Rp 500.000 dengan saldo awal 21 Des. Belanja Rp 100.000 pada 19 Des, lalu majukan | Tes | `data/records/openingBalanceMove.test.ts:110` decreases the owed opening balance of a credit card for an old purchase |  |
| S-9 | Catat pada tanggal yang sama dengan saldo awal | Tes | `features/record-entry/SaveRecord.test.tsx:262` PRD 4.4: does not ask on the day of the opening balance |  |

### Aturan dompet (nomor 58 dan 69)

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| W-1 | Sudah ada "BCA". Tambah dompet " bca " | Tes | `features/wallets/NewWallet.test.tsx:106` asks for a name, and refuses the name of an active and of an archived wallet; `components/WalletFields.test.tsx:82` CAT-2: shows the error %s next to the name; `data/wallets/walletRepository.test.ts:110` decision 69: refuses the name of an active or archived wallet |  |
| W-2 | Ganti nama "BCA" menjadi "Bca" | Tes | `features/wallets/ChangeWallet.test.tsx:146` CAT-2: refuses the name of a different wallet, also in the archive; `data/wallets/walletRepository.test.ts:120` decision 69: changes only the capital letters of a name |  |
| W-3 | Arsipkan "BCA", lalu tambah "BCA" lagi | Tes | `features/wallets/NewWallet.test.tsx:106` asks for a name, and refuses the name of an active and of an archived wallet; `features/wallets/ChangeWallet.test.tsx:146` CAT-2: refuses the name of a different wallet, also in the archive; `data/wallets/walletRepository.test.ts:110` decision 69: refuses the name of an active or archived wallet |  |
| W-4 | Ubah GoPay dari Rekening bank ke Dompet digital | Tes | `features/wallets/ChangeWallet.test.tsx:110` PRD 2.1: changes the type between ordinary types only |  |
| W-5 | Coba ubah Tunai menjadi Kartu kredit, dan kartu menjadi dompet biasa | Tes | `features/wallets/ChangeWallet.test.tsx:110` PRD 2.1: changes the type between ordinary types only; `features/wallets/ChangeWallet.test.tsx:123` CAT-10: a card shows its owed amount and keeps its type; `components/WalletFields.test.tsx:123` does not permit a change of an ordinary wallet to a credit card; `components/WalletFields.test.tsx:133` does not permit a change of the type of a credit card |  |
| W-6 | Di Ubah dompet, ganti tanggal saldo awal dari 21 Des ke 1 Des | Tes | `features/wallets/ChangeWallet.test.tsx:69` CAT-5: a new balance date keeps the balance and is in the calculation |  |
| W-7 | Ketuk saldo dompet | Tes | `features/wallets/WalletDetail.test.tsx:87` CAT-1: a tap on the balance opens the calculation; `features/wallets/Balance.test.tsx:36` CAT-1: shows the opening balance, the change and the record; `features/wallets/Balance.test.tsx:54` decision 75: shows an adjustment in its own row |  |
| W-8 | Sesudah Lewati, catat keluar Rp 25.500. Lalu isi saldo awal Tunai Rp 100.000 | Tes | `features/wallets/ChangeWallet.test.tsx:136` decision 54: the opening balance of the skipped wallet comes later |  |
| W-9 | Arsipkan "Uang harian" yang bersaldo Rp 0 dan punya catatan lama "Kopi" | Tes | `features/wallets/ArchiveWallet.test.tsx:71` AKSES-6: asks first, and Batal keeps the wallet; `features/wallets/ArchiveWallet.test.tsx:84` PRD 2.1: archives an empty wallet and keeps its records | Data dan daftarnya benar. Halaman sesudah arsip: lihat QA-1. |
| W-10 | Buka Diarsipkan, aktifkan lagi | Tes | `features/wallets/ArchiveWallet.test.tsx:194` PRD 2.1: puts the wallet back in the list and in the choices; `data/wallets/walletArchive.test.ts:39` PRD 2.1: archives an empty wallet and activates it again |  |
| W-11 | Arsipkan Tunai bersaldo Rp 1.450.000 | Tes | `features/wallets/ArchiveWallet.test.tsx:96` PRD 2.1: a wallet with money stays and opens the transfer of its balance; `data/wallets/walletArchive.test.ts:27` PRD 2.1: refuses a wallet with %s |  |
| W-12 | Dari W-11, pindahkan lewat transfer | Tes | `features/wallets/ArchiveWallet.test.tsx:96` PRD 2.1: a wallet with money stays and opens the transfer of its balance; `features/record-entry/Transfer.test.tsx:170` CAT-7: opens with the balance of the wallet that must become empty; `data/wallets/walletArchive.test.ts:39` PRD 2.1: archives an empty wallet and activates it again |  |
| W-13 | Dari W-11, sesuaikan saldo menjadi Rp 0 | Tes | `features/wallets/ArchiveWallet.test.tsx:113` PRD 2.1: an adjustment to Rp 0 makes the archive possible |  |
| W-14 | Arsipkan dompet bersaldo −Rp 15.500 | Tes | `features/wallets/ArchiveWallet.test.tsx:131` PRD 2.1: tells how to empty a wallet that is $state; `data/wallets/walletArchive.test.ts:27` PRD 2.1: refuses a wallet with %s |  |
| W-15 | Arsipkan kartu yang terutang Rp 500.000 | Tes | `features/wallets/ArchiveWallet.test.tsx:131` PRD 2.1: tells how to empty a wallet that is $state; `data/wallets/walletArchive.test.ts:27` PRD 2.1: refuses a wallet with %s |  |
| W-16 | "Uang harian" diarsipkan dengan Rp 0 dan punya catatan "Kopi" Rp 18.000. Hapus "Kopi" | Tes | `features/record-history/RecordDetailScreen.test.tsx:251` PRD 4.2: tells that a wallet of the archive is active again; `data/records/trash.test.ts:178` decision 72: a deletion that gives an archived wallet a balance activates it |  |
| W-17 | Dari W-16, pulihkan "Kopi" | Tes | `data/records/trash.test.ts:178` decision 72: a deletion that gives an archived wallet a balance activates it |  |
| W-18 | Dompet bersaldo awal 1 Des, catatan pertamanya 19 Des. Ganti tanggal saldo awal ke 20 Des | Tes | `features/wallets/ChangeWallet.test.tsx:83` PRD 4.4: refuses a date after the first record and keeps the input; `data/wallets/walletRepository.test.ts:150` decision 73: refuses a balance date after the first record; `components/WalletFields.test.tsx:113` shows the latest day when the balance date is after the first record |  |
| W-19 | Dari W-18, pilih 19 Des | Tes | `features/wallets/ChangeWallet.test.tsx:83` PRD 4.4: refuses a date after the first record and keeps the input; `data/wallets/walletRepository.test.ts:150` decision 73: refuses a balance date after the first record; `components/DatePicker.test.tsx:97` does not select a day after the latest day of the screen |  |
| W-20 | Buka detail "Penyesuaian saldo" | Tes | `features/record-history/RecordDetailScreen.test.tsx:146` PRD 4.4: shows the two balances and can only be repeated; `features/record-history/RecordDetailScreen.test.tsx:240` CAT-6: an adjustment to %d has the correct direction; `features/record-history/ChangeRecordScreen.test.tsx:319` decision 74: an adjustment opens its detail and not the change page |  |
| W-21 | Hapus catatan 19 Des, pindahkan tanggal saldo awal ke 21 Des, lalu pulihkan catatan itu | Tes | `data/records/trash.test.ts:200` decision 73: a restore moves the balance date back and keeps the opening balance |  |

### R-3.1 sampai R-3.3 Favorit

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| R-3.1a | Isi Rp 18.000, Makan & Minum, Tunai, 19 Des, lalu ketuk "Kopi" | Tes | `features/favorites/UseFavorite.test.tsx:48` R-3.1: a tap goes back to the form and fills only the name; `features/record-entry/EntryFavorites.test.tsx:129` R-3.1: a tap fills only the name |  |
| R-3.1b | Ubah namanya menjadi "Kopi susu", simpan | Kode | Belum cukup: `features/favorites/UseFavorite.test.tsx:48` R-3.1: a tap goes back to the form and fills only the name; `data/favorites/favoriteRepository.test.ts:75` R-3.2: a change and a deletion keep the names of old records | Tidak ada tes yang mengganti nama sesudah memilih favorit lalu menyimpan. Percobaan QA: benar. |
| R-3.2a | Catat "Kopi", lalu ubah favoritnya menjadi "Kopi pagi" | Tes | `features/favorites/FavoritesScreen.test.tsx:191` R-3.2: a new name does not change an old record; `data/favorites/favoriteRepository.test.ts:75` R-3.2: a change and a deletion keep the names of old records |  |
| R-3.2b | Hapus favorit "Kopi" | Tes | `features/favorites/FavoritesScreen.test.tsx:218` AKSES-6: a deletion asks first and does not change an old record; `features/favorites/UseFavorite.test.tsx:88` R-3.2: a deleted favorite is not on the form |  |
| R-3.3a | Buat sepuluh favorit pengeluaran | Tes | `features/record-entry/EntryFavorites.test.tsx:101` R-3.3: shows two rows at most, and "Tambah" is the last button; `features/favorites/UseFavorite.test.tsx:75` R-3.3: "Tambah" adds a favorite, and the form keeps its input |  |
| R-3.3b | Buat sepuluh favorit transfer | Tes | `features/record-entry/EntryFavorites.test.tsx:109` R-3.3: shows one row at most for a transfer; `features/record-entry/favoriteOrder.test.ts:30` R-3.3: $count of the widths $widths fit in $rows rows |  |
| R-3.3c | Buat Kopi di Pengeluaran, Gaji di Pemasukan, Tarik tunai di Transfer | Tes | `features/record-entry/EntryFavorites.test.tsx:86` R-3.3: shows only the favorites of the type and keeps the name; `features/favorites/FavoritesScreen.test.tsx:73` R-3.3: shows only the favorites of the type, the last used one first; `data/favorites/favoriteRepository.test.ts:25` R-3.3: keeps one list for each record type |  |
| R-3.3d | Buka Favorit di aplikasi baru | Tes | `features/favorites/FavoritesScreen.test.tsx:53` UMUM-3: an empty page explains the next step; `features/record-entry/EntryFavorites.test.tsx:81` R-3.3: shows only the button "Tambah" without favorites |  |
| R-3.3e | Simpan favorit tanpa nama | Tes | `features/favorites/FavoritesScreen.test.tsx:96` U-7: refuses the empty name "%s"; `data/favorites/favoriteRepository.test.ts:44` CAT-11: accepts a name of 50 characters and refuses 51 characters and no name | Untuk pengeluaran cocok. Di Pemasukan dan Transfer contohnya "Gaji" dan "Tarik tunai", sama seperti 11b. |
| R-3.3f | Urutannya Kopi, Bensin, Parkir. Ketuk Parkir, simpan, lalu buka isian baru | Tes | `features/record-entry/EntryFavorites.test.tsx:156` R-3.3f: the last used favorite is first at the next start of the form; `data/favorites/favoriteRepository.test.ts:54` R-3.3: puts a selected and a new favorite first, also at the same time |  |
| R-3.3g | Ketuk Parkir, lalu lihat tombolnya sebelum menyimpan | Tes | `features/record-entry/EntryFavorites.test.tsx:156` R-3.3f: the last used favorite is first at the next start of the form |  |
| R-3.3h | Ketik "Bensin" sendiri tanpa memilih favorit, simpan | Kode | Belum cukup: `features/record-entry/EntryFavorites.test.tsx:170` R-3.3h: a typed name does not change the order | Tes hanya mengetik nama, tidak sampai menyimpan. Percobaan QA: benar. |
| R-3.3i | Tambah " kopi " di daftar pengeluaran, lalu di daftar pemasukan | Tes | `features/favorites/FavoritesScreen.test.tsx:130` U-21: refuses an equal name in the same list only; `data/favorites/favoriteRepository.test.ts:36` R-3.3: refuses a name that is in the same list only |  |

### R-4.1 dan R-4.2 Bagi kategori

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| R-4.1a | Tunai Rp 500.000. Belanja Rp 100.000: Makan & Minum Rp 70.000, Rumah Rp 30.000 | Tes | `features/record-entry/SplitExpense.test.tsx:73` R-4.1: saves one record with its parts and changes the balance one time; `data/records/splitRecords.test.ts:24` R-4.1: saves each part exactly and changes the balance one time; `data/records/recordList.test.ts:144` R-4.1: a category shows only its part of a split |  |
| R-4.1b | Buka pilihan kategori pemasukan | Tes | `components/CategoryPanel.test.tsx:44` R-4.1: opens the split only from the panel of an expense; `data/types.test.ts:17` R-4.1: only an expense has parts |  |
| R-4.2a | Bagi Rp 60.000 dan Rp 30.000, ketuk Simpan | Tes | `components/SplitEditor.test.tsx:51` R-4.2: refuses $left and $right of 100000; `domain/records/entryAmount.test.ts:15` R-4.2: accepts only a complete split; `data/records/splitRecords.test.ts:40` R-4.2: refuses %s |  |
| R-4.2b | Bagi Rp 60.000 dan Rp 39.999 | Tes | `components/SplitEditor.test.tsx:51` R-4.2: refuses $left and $right of 100000; `domain/records/entryAmount.test.ts:15` R-4.2: accepts only a complete split; `data/records/splitRecords.test.ts:40` R-4.2: refuses %s |  |
| R-4.2c | Bagi Rp 70.000 dan Rp 40.000 | Tes | `components/SplitEditor.test.tsx:51` R-4.2: refuses $left and $right of 100000; `domain/records/entryAmount.test.ts:15` R-4.2: accepts only a complete split; `data/records/splitRecords.test.ts:40` R-4.2: refuses %s |  |
| R-4.2d | Setelah dibagi, ubah nominal menjadi Rp 120.000 | Tes | `features/record-entry/SplitExpense.test.tsx:118` R-4.2: refuses the save after a change of the amount and keeps the parts; `components/SplitEditor.test.tsx:100` R-4.2: keeps the parts when the amount of the expense changed; `features/record-history/ChangeRecordScreen.test.tsx:495` R-4.2: refuses a new amount with the old split, and saves the correct split |  |
| R-4.2e | Nominal masih Rp 0, ketuk "Bagi ke beberapa kategori" | Tes | `features/record-entry/SplitExpense.test.tsx:146` R-4.1: an amount of Rp 0 does not open the split |  |
| R-4.2f | Bagi Rp 100.000 hanya ke Makan & Minum, ketuk Simpan. Lalu tambah bagian dan pilih Makan & Minum lagi | Tes | `components/SplitEditor.test.tsx:85` R-4.2: refuses one category; `components/SplitEditor.test.tsx:107` adds a part, and a category of a different part is not possible; `features/record-entry/SplitExpense.test.tsx:110` R-4.2: refuses an incomplete split and stays open |  |
| R-4.2g | Bagi sampai pas, ketuk Simpan di Bagi kategori | Tes | `features/record-entry/SplitExpense.test.tsx:73` R-4.1: saves one record with its parts and changes the balance one time |  |
| R-4.2h | Isi Rp 100.000, pilih Belanja Harian, lalu buka Bagi kategori | Tes | `features/record-entry/SplitExpense.test.tsx:96` R-4.1: the category of the form is the first part with no amount |  |
| R-4.2i | Dari dua bagian, hapus satu, lalu ketuk Simpan | Kode | Belum cukup: `components/SplitEditor.test.tsx:153` R-4.2: deletes one of two parts, and then refuses one category; `components/SplitEditor.test.tsx:162` shows the delete button for each part | Tes memeriksa penolakan dan tombol hapus secara terpisah, bukan sesudah satu bagian dihapus. Percobaan QA: benar. |

### Kriteria daftar, pencarian, dan koreksi saldo

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| D-1 | Catat keluar Rp 50.000 dan transfer Rp 500.000 pada 17 Des | Tes | `data/records/recordList.test.ts:69` PRD 2.1, CAT-3: groups the records by day with the newest first; `features/record-history/RecordsScreen.test.tsx:73` PRD 2.1, CAT-3, CAT-4: groups the rows by day, with the expenses of the day |  |
| D-2 | Cari "kopi" saat ada Kopi Rp 18.000 dan Kopi susu Rp 22.000 | Tes | `features/record-history/RecordsScreen.test.tsx:152` PRD 2.1: finds the names with no difference of capital letters; `data/records/recordList.test.ts:118` PRD 2.1: finds a text in a name without a difference in capital letters |  |
| D-3 | Cari Kopi dan pilih dompet Tunai | Tes | `features/record-history/RecordsScreen.test.tsx:257` PRD 2.1, AKSES-1: the wallet works together with the search; `components/Chip.test.tsx:9` AKSES-1: is 48 in height, and shows its state with a mark and not only with a colour |  |
| D-4 | Pilih November | Tes | `features/record-history/RecordsScreen.test.tsx:216` PRD 2.1: shows one month or all months |  |
| D-5 | Cari yang tidak ada | Tes | `features/record-history/RecordsScreen.test.tsx:189` UMUM-3: a search without a result can go back to all records; `features/record-history/RecordsScreen.test.tsx:314` PRD 2.1: "Hapus filter" goes back to the current month |  |
| D-6 | Buka bulan ini tanpa catatan | Tes | `features/record-history/RecordsScreen.test.tsx:137` UMUM-3: an empty month gives one next step |  |
| D-7 | Buka catatan dari hasil cari, lalu kembali | Kode | Belum cukup: `features/record-history/RecordsScreen.test.tsx:177` PRD 2.1: stays after a return from the detail | Tes hanya memeriksa pencarian, bukan saringan. Percobaan QA dengan saringan dompet dan kategori: benar. |
| D-8 | Saldo tercatat Rp 1.450.000, isi sebenarnya Rp 1.440.000 | Tes | `features/wallets/AdjustBalance.test.tsx:46` AKSES-6: shows a lower balance before the save and saves it as a record; `data/records/adjustment.test.ts:26` PRD 4.4: a %s real balance gives the real balance; `data/records/adjustment.test.ts:68` is not in the totals of a month or of a wallet; `features/home/HomeScreen.test.tsx:135` UMUM-1, CAT-3, PRD 4.4: totals have no transfer and no adjustment |  |
| D-9 | Isi angka yang sama dengan saldo tercatat | Tes | `features/wallets/AdjustBalance.test.tsx:80` PRD 4.4: makes no record without a difference; `data/records/adjustment.test.ts:62` makes no record for a difference of Rp 0 |  |
| D-10 | Isi Rp 0 | Tes | `features/wallets/AdjustBalance.test.tsx:71` PRD 4.4: accepts Rp 0; `data/records/adjustment.test.ts:26` PRD 4.4: a %s real balance gives the real balance |  |
| D-11 | Catat masuk Rp 5.000.000 dan keluar Rp 25.500 pada hari yang sama | Tes | `features/record-history/RecordsScreen.test.tsx:73` PRD 2.1, CAT-3, CAT-4: groups the rows by day, with the expenses of the day; `features/record-history/RecordsScreen.test.tsx:119` PRD 2.1: a day with only an income has no total; `features/home/HomeScreen.test.tsx:156` UMUM-1, AKSES-1: "Hari ini" has the total and the signs of Transaksi |  |
| D-12 | Belanja Rp 100.000 dibagi Makan & Minum Rp 70.000 dan Rumah Rp 30.000. Saring Makan & Minum | Tes | `data/records/recordList.test.ts:144` R-4.1: a category shows only its part of a split; `features/record-history/RecordsScreen.test.tsx:285` PRD 2.1, R-4.1: a category shows only its part of a split |  |
| D-13 | Buka pilihan saringan sesudah satu dompet dan satu kategori diarsipkan | Tes | `features/record-history/RecordsScreen.test.tsx:301` PRD 2.1: an archived wallet or category is not a choice, but its records stay |  |

### Kriteria perkenalan, Beranda, dan pintu masuk

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| B-1 | Buka aplikasi baru, ikuti tiga langkah, buat "Uang harian" Rp 500.000 | Tes | `features/onboarding/FirstWallet.test.tsx:32` UMUM-2: makes the wallet, opens Beranda and does not come again; `features/onboarding/IntroductionPages.test.tsx:65` UMUM-2: no page asks for a permission of the phone; `data/settings/introduction.test.ts:33` makes the first wallet and completes the introduction without the warning |  |
| B-2 | Ketuk Lewati di langkah 1, 2, atau 3 | Tes | `features/onboarding/FirstWallet.test.tsx:97` decision 54: "Lewati" on %s makes one wallet "Tunai" with Rp 0; `features/onboarding/FirstWallet.test.tsx:112` decision 54: "Lewati" does not use the input of page 3; `data/settings/introduction.test.ts:49` CAT-8: two calls of "Lewati" make one wallet "Tunai" with Rp 0; `features/home/HomeScreen.test.tsx:99` PRD 5.1: after "Lewati" the warning opens the page of the account |  |
| B-3 | Buka aplikasi lagi | Tes | `test/routes.test.tsx:99` UMUM-2: opens Beranda when the introduction is complete; `features/onboarding/FirstWallet.test.tsx:32` UMUM-2: makes the wallet, opens Beranda and does not come again |  |
| B-4 | Lihat Beranda sesudah cerita utama | Tes | `test/mainStory.test.tsx:66` main story: shows the correct numbers after each step; `features/home/HomeScreen.test.tsx:219` UMUM-7, UMUM-3: marks "Beranda" and shows no part of a later stage |  |
| B-5 | Ganti bulan di tes | Tes | `features/home/HomeScreen.test.tsx:180` UMUM-1: a new month starts at Rp 0 while Beranda is open; `data/records/recordTotals.test.ts:55` CAT-3: the month totals do not have a transfer |  |
| B-6 | Buka Beranda tanpa catatan | Tes | `features/home/HomeScreen.test.tsx:68` UMUM-2, UMUM-3: shows the first wallet, one explanation and one hint |  |
| B-7 | Hari ini kosong, tetapi hari lain ada catatan | Tes | `features/home/HomeScreen.test.tsx:169` UMUM-3: a day without records keeps "Hari ini" and explains the next step |  |
| B-8 | Ketuk Saldo pribadi, Hari ini, tombol tambah, dan ikon profil | Tes | `features/home/HomeScreen.test.tsx:200` UMUM-7: the %s %s opens %s |  |
| B-9 | Ketuk Anggaran, Tagihan, Laporan, kamera, Dompet bersama, Kekayaan, Masuk, dan baris Pengaturan tahap lain | Tes | `features/later-stage/LaterScreen.test.tsx:26` UMUM-3, UMUM-7: /later/%s names the part "%s" and shows no amount; `features/later-stage/LaterScreen.test.tsx:39` UMUM-7: "Kembali" number %d goes back to the page before; `features/record-entry/NewRecordScreen.test.tsx:158` opens the camera of a later stage and keeps the input; `features/settings/SettingsScreen.test.tsx:37` UMUM-3, UMUM-7: "%s" is of a later stage and opens its page; `features/onboarding/IntroductionPages.test.tsx:49` UMUM-7: the entrances of later parts open their page; `features/wallets/WalletsScreen.test.tsx:151` UMUM-7: opens a wallet and the parts of later stages |  |
| B-10 | Buka Pengaturan | Tes | `features/settings/SettingsScreen.test.tsx:31` UMUM-7: "Kategori" shows the number of active categories and opens the page; `features/settings/SettingsScreen.test.tsx:53` UMUM-3: shows no account and no false state |  |

### Angka, tanggal, dan keamanan data

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| UANG-1 | Sepuluh pengeluaran Rp 25.500 dari Rp 1.000.000 | Tes | `data/wallets/walletTotals.test.ts:67` UANG-1: ten equal expenses give an exact balance; `domain/money.test.ts:27` UANG-1: keeps the exact amount |  |
| UANG-2, UANG-3 | Baca nominal rupiah, yen, dan dinar Kuwait, lalu jumlahkan rupiah dan yen | Tes | `domain/money.test.ts:40` UANG-2: refuses two different currencies; `domain/money.test.ts:46` UANG-3: stores rupiah with two decimals; `domain/money.test.ts:50` UANG-3: knows the decimals of each currency |  |
| UANG-4 | Tampilkan Rp 25.500 dan saldo dengan 75 sen | Tes | `domain/money.test.ts:97` UANG-4: shows %j as %s |  |
| UANG-5 | Bagi Rp 10,01 dan −Rp 10,01 dengan 2 | Tes | `domain/money.test.ts:68` UANG-5: rounds %j x %d / %d away from zero to %d |  |
| UANG-7 | Dompet Rp 24.800.000, Rp 2.150.000, dan Rp 1.450.000. Lalu tiga dompet sama besar | Tes | `domain/wallets/walletShares.test.ts:14` UANG-7: %j gives %j; `features/wallets/WalletsScreen.test.tsx:78` UANG-7, AKSES-7: the shares of %j have the texts %j |  |
| TGL-1 | Catat 31 Des pukul 23.30 di Jakarta, lalu pindah ke zona Jayapura | HP | Sebagian: `data/records/recordTotals.test.ts:100` TGL-1: a change of the time zone moves no record; `domain/localDate.test.ts:69` TGL-1: gives the date of the phone at 00.30; `data/openData.test.ts:47` TGL-1: gives the local date of the phone at 00.30 | Logikanya sudah lulus tes. |
| UMUM-4 | Data contoh sama di Android dan iPhone | HP | Belum ada tes | Butuh Android dan iPhone. |
| UMUM-5 | Ubah Rp 18.000 menjadi Rp 20.000, baca riwayat tersimpan | Tes | `data/records/changeRecord.test.ts:70` UMUM-5: keeps the id, the time of the record and the values before and after; `data/records/trash.test.ts:100` UMUM-5: stores the time and the values of a deletion and a restore; `data/wallets/walletRepository.test.ts:137` UMUM-5: stores the values before and after a change |  |
| UMUM-6 | Pasang bahasa kedua di tes | Kode | Belum cukup: `data/categories/categoryRepository.test.ts:125` UMUM-6: a second language changes only the names of the built-in categories | Tes hanya mengganti bahasa nama kategori bawaan. Teks aplikasi baru punya satu bahasa (`i18n/translate.ts`), jadi penggantiannya belum terbukti. |
| PRIV-1 | Gagalkan penyimpanan "Kopi" Rp 18.000, baca galat dan log | HP | Sebagian: `test/failedWrites.test.ts:240` PRIV-1: an error has no name and no amount; `data/wallets/walletRepository.test.ts:176` PRIV-1: gives an error without a name and without an amount; `data/database/openDatabase.test.ts:161` puts no key in the error | Isi galat sudah lulus tes. Log HP perlu laptop. |
| AMAN-1 | Versi jadi tanpa enkripsi. Versi uji di Expo Go | HP | Sebagian: `data/database/openDatabase.test.ts:87` AMAN-1: saves the key, sets it first, and then reads the file; `data/database/openDatabase.test.ts:136` AMAN-1: a release without encryption makes no file; `components/AppFrame.test.tsx:59` AMAN-1: with encryption %s, shows %d notices about the test version; `features/settings/SettingsScreen.test.tsx:63` shows the test notice when the data is encrypted: %s; `features/home/HomeScreen.test.tsx:229` PRD 5.1: only a test version says that the data has no encryption | Penolakan dan pemberitahuan sudah lulus tes. Berkas di HP perlu laptop dan versi khusus. |
| PRD 5.1 | Catat dengan internet menyala, lihat data yang dikirim | HP | Belum ada tes | Kode tidak memanggil jaringan. Pembuktiannya perlu HP dan laptop. |
| A-1 | Buat data tidak bisa dibuka di tes, lalu buka aplikasi | Tes | `components/AppFrame.test.tsx:78` shows the message for %s and no data; `components/AppFrame.test.tsx:93` decision 62: "Coba lagi" opens the data again; `data/database/openDatabase.test.ts:114` stops and changes nothing when the key %s; `hooks/useAppStart.test.ts:90` decision 62: opens the same data again |  |
| A-2 | Ketuk mulai baru, lalu Batal | Tes | `components/AppFrame.test.tsx:100` decision 62: asks and explains before it starts with new data |  |
| A-3 | Ketuk mulai baru, lalu setujui | Tes | `data/database/openDatabase.test.ts:172` decision 62: starts with an empty file, keeps the old file, and stays on the new file; `hooks/useAppStart.test.ts:98` decision 62: starts with new data |  |

### Bisa dibaca dan dipakai semua orang

| Kode | Uji | Status | Bukti | Catatan |
|---|---|---|---|---|
| AKSES-1 | HP dibuat abu-abu | HP | Sebagian: `domain/money.test.ts:113` AKSES-1: shows the sign that the screen asks for; `components/RecordRow.test.tsx:53` AKSES-1, AKSES-5: %s; `components/Chip.test.tsx:9` AKSES-1: is 48 in height, and shows its state with a mark and not only with a colour; `components/ChoiceSheet.test.tsx:27` AKSES-1: gives the selected row the state "selected" and a mark; `components/Notice.test.tsx:20` AKSES-1: shows an error with a mark and with the role "alert" | Tanda, centang, dan ikon sudah lulus tes. |
| AKSES-2 | Ukur kontras di mode terang dan gelap | Tes | `theme/colors.test.ts:41` AKSES-2: %s on %s has a contrast of 4.5 or more; `theme/colors.test.ts:48` AKSES-2: the light %s icon has a contrast of 4.5 or more on %s; `theme/colors.test.ts:58` AKSES-2: the text is readable on %s; `theme/colors.test.ts:62` the border on %s has a contrast of 3 or more |  |
| AKSES-3 | Teks HP 200% | HP | Sebagian: `components/ListRow.test.tsx:31` AKSES-3: with the text size %s, the amount has the side %s |  |
| AKSES-5 | Pakai TalkBack atau VoiceOver untuk mencatat | HP | Sebagian: `test/screenAccess.test.tsx:101` AKSES-1, AKSES-5: each control has a name and each amount has a sign or a word; `test/screenAccess.test.tsx:115` AKSES-5: each control of the introduction has a name; `components/Notice.test.tsx:9` AKSES-5: the screen reader reads a new notice of the kind "%s" | Nama dan peran tombol sudah lulus tes di semua layar. |
| AKSES-6 | Hapus, arsipkan, hapus favorit, dan sesuaikan saldo | Tes | `features/record-history/RecordDetailScreen.test.tsx:180` AKSES-6: asks first, and "Batal" changes nothing; `features/wallets/ArchiveWallet.test.tsx:71` AKSES-6: asks first, and Batal keeps the wallet; `features/categories/ArchiveCategory.test.tsx:59` AKSES-6: asks first, and Batal keeps the category; `features/favorites/FavoritesScreen.test.tsx:218` AKSES-6: a deletion asks first and does not change an old record; `features/wallets/AdjustBalance.test.tsx:46` AKSES-6: shows a lower balance before the save and saves it as a record |  |
| AKSES-7 | Lihat batang porsi dompet dan bagi kategori | Tes | `features/wallets/WalletsScreen.test.tsx:78` UANG-7, AKSES-7: the shares of %j have the texts %j; `components/SplitEditor.test.tsx:51` R-4.2: refuses $left and $right of 100000 |  |
