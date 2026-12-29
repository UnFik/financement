# Layar tahap 2 di fitur-1-3.figcraft

28 Desember 2026. Berkas utama tetap satu: `figcraft/fitur-1-3.figcraft`. Satu nomor berlaku untuk terang dan gelap: versi gelap memakai mode variabel Semantic = Dark. Gambar di folder ini adalah ekspor dari berkas itu, dengan nama `-terang.png` dan `-gelap.png`. Data contoh saja.

Masuk dan Keluar berisi nomor layar dari tautan ketuk, tanpa tautan di bilah status dan judul. "keadaan saja" berarti tidak ada tombol biasa yang menuju ke sana. Di prototype, layar itu dibuka dengan mengetuk judul layar sebelumnya.

E-1 adalah nomor temuan di `TINJAUAN-ENKRIPSI-E1-E6.md`, bukan kode PRD. Melepas satu HP belum punya kode di PRD.

## 58 layar baru

### 0.15 Bukti email

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 68836 | 30 / Buka tautan di emailmu | SINK-22 | 30C, 08B, 08, 30A, 30D, 30B | 03, 30B, 30A |
| 68875 | 30A / Tautan dikirim lagi | SINK-22 | 30C, 30, 30D | 30, 30B, 30D |
| 68919 | 30B / Email sudah terbukti | SINK-22 | 30, 30A | 30, 10, 03 |
| 68953 | 30C / Tautan tidak berlaku | SINK-22 | keadaan saja | 30, 30A, 03 |
| 69004 | 30D / Email belum terkirim | SINK-22 | 30A | 30, 30A, 03 |

### 0.16 Kode pemulihan pertama

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 69062 | 31 / Simpan kode pemulihan | SINK-15 | 31D, 10, 31E, 31B, 31A, 31C | 10, 31B, 31A |
| 69103 | 31A / Kode tersalin | SINK-15 | 31 | 31, 31B, 31A |
| 69149 | 31B / Ketik ulang sebagian kode | SINK-15 | 31, 31A, 31C | 31, 31C |
| 69238 | 31C / Kode terisi | SINK-15 | 31D, 31F, 31B | 31B, 11A, 31 |
| 69327 | 31D / Kode belum cocok | SINK-15 | keadaan saja | 31C, 11A, 31 |
| 69416 | 31E / Sinkronisasi belum menyala | SINK-15 | keadaan saja | 03, 31 |
| 69459 | 31F / 40 catatan menunggu internet | SINK-15, SINK-8 | keadaan saja | 31C, 03, 11A |

### 0.17 HP baru masih terkunci

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 69520 | 32 / Catatanmu masih terkunci | SINK-16 | 32C, 32A, 32D, 34, 09, 09A (+2) | 09, 32A, 32D, 34, 03 |
| 69583 | 32A / Pindai QR ini | SINK-16 | 32, 32Z, 32D, 32B, 32Y | 32, 32D |
| 69605 | 32B / QR tidak berlaku lagi | SINK-16 | keadaan saja | 32A, 32D |
| 69631 | 32C / Perlu internet untuk membuka | SINK-16 | keadaan saja | 32, 32G |
| 69674 | 32D / Ketik kode pemulihan | SINK-16 | 32, 32A, 32B, 32E | 32, 32E, 32A |
| 69763 | 32E / Kode terisi | SINK-16 | 32F, 32D, 32G | 32D, 32G |
| 69850 | 32F / Kode belum cocok | SINK-16 | keadaan saja | 32E, 32G |
| 69937 | 32G / Membuka catatanmu | SINK-16 | 32F, 32C, 32Y, 32H, 32E | 32E, 32H |
| 69990 | 32H / Catatanmu sudah terbuka | SINK-16, SINK-7 | 32G | 32G, 03, 14 |

### 0.18 Hubungkan HP baru dari HP lama

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 70058 | 33 / Pindai QR di HP baru | SINK-16 | 36Z, 33C, 36, 33A, 36B, 36A (+3) | 33C, 36 |
| 70085 | 33A / Kamera belum diizinkan | SINK-16 | keadaan saja | 33, 36 |
| 70115 | 33B / QR tidak cocok | SINK-16 | keadaan saja | 33, 36 |
| 70166 | 33C / Buka catatan di Redmi 13? | SINK-16 | 33D, 33, 33E | 33, 33D, 36 |
| 70206 | 33D / Redmi 13 terhubung | SINK-16 | 33C | 33C, 36 |
| 70267 | 33E / HP baru belum terhubung | SINK-16 | keadaan saja | 33C, 33, 36 |

### 0.19 Semua HP dan kode hilang

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 70325 | 34 / HP dan kode hilang | SINK-18 | 32, 32Z, 34Z, 34B, 34A | 32, 34A |
| 70371 | 34A / Hapus salinan terkunci? | SINK-18 | 34B, 34, 34C | 34, 32, 34A, 34C |
| 70430 | 34B / Belum bisa mulai baru | SINK-18 | keadaan saja | 34A, 34C, 34 |
| 70473 | 34C / Akunmu siap dimulai lagi | SINK-18 | 34Z, 34B, 34A | 34A, 10, 03 |
| 70528 | 34D / HP lama diberi tahu | SINK-18 | keadaan saja | 03, 32 |

### 0.20 Kode pemulihan baru

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 70584 | 35 / Kode pemulihan | SINK-19 | 11Z, 36E, 37, 11, 37A, 11C (+4) | 11, 35A |
| 70622 | 35A / Masukkan kata sandi | SINK-19, AMAN-4 | 35C, 35, 35B | 35, 35C |
| 70714 | 35B / Kata sandi salah | SINK-19, AMAN-4 | keadaan saja | 35A, 35C |
| 70808 | 35C / Simpan kode baru | SINK-19 | 35D, 35F, 35B, 35A | 35A, 35D, 35C |
| 70846 | 35D / Ketik ulang kode baru | SINK-19 | 35C, 35F, 35E | 35C, 35E |
| 70935 | 35E / Kode baru sudah berlaku | SINK-19 | 35D | 35D, 11, 36 |
| 71001 | 35F / Kode belum diganti | SINK-19 | keadaan saja | 35D, 35C, 11 |

### 0.21 HP di akunmu

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 71059 | 36 / HP di akunmu | E-1, AMAN-4, SINK-16 | 33C, 33D, 33A, 33, 36A, 33B (+9) | 11, 36A, 33 |
| 71098 | 36A / Lepas Redmi 13? | E-1 | 36Z, 36, 36B, 36C | 36, 36A, 33, 36B |
| 71150 | 36B / Redmi 13 sudah dilepas | E-1 | 36A | 36A, 33 |
| 71187 | 36C / Redmi 13 belum dilepas | E-1 | keadaan saja | 36A |
| 71229 | 36D / Di HP yang dilepas | E-1 | keadaan saja | 03, 09 |
| 71284 | 36E / Hanya satu HP | E-1, SINK-16 | keadaan saja | 11, 33, 35 |

### 0.22 Sinkronisasi bermasalah

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 71313 | 37 / Server belum terhubung | SINK-8 | keadaan saja | 03, 11A, 35, 36, 16, 15 |
| 71402 | 37A / Ada data yang ditolak | SINK-20 | keadaan saja | 03, 11A, 35, 36, 16, 15 |
| 71489 | 37B / Sebagian belum diterima | SINK-21 | keadaan saja | 03, 11A, 35, 36, 16, 15 |
| 71576 | 37C / Dihentikan dari HP lain | SINK-10 | keadaan saja | 03, 10 |

### 0.23 Teks 200%

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 71636 | 10Z / Aktifkan sinkronisasi, teks 200% | SINK-2, SINK-14, PRIV-7 | 31Z | 03, 31Z |
| 71679 | 11Z / Sinkronisasi, teks 200% | SINK-8 | 36Z | 03, 11A, 35, 36Z |
| 71712 | 25Z / Login dibatasi, teks 200% | AMAN-4 | keadaan saja | 09 |
| 71730 | 31Z / Simpan kode, teks 200% | SINK-15 | 10Z, 31Y | 10Z, 31Y, 31Z |
| 71774 | 31Y / Ketik ulang kode, teks 200% | SINK-15 | 31Z | 31Z, 11A |
| 71796 | 32Z / HP baru terkunci, teks 200% | SINK-16 | 32Y | 09, 32A, 32Y, 34, 03 |
| 71821 | 32Y / Ketik kode, teks 200% | SINK-16 | 32Z | 32Z, 32G, 32A |
| 71843 | 34Z / Hapus salinan, teks 200% | SINK-18 | keadaan saja | 34, 34C |
| 71861 | 36Z / HP di akunmu, teks 200% | E-1, SINK-16 | 11Z | 11Z, 36A, 33 |

## 20 layar lama yang disesuaikan

| Node | Layar | Yang berubah |
| --- | --- | --- |
| 2507 | 10 / Aktifkan sinkronisasi? · SINK-2 SINK-14 PRIV-7 | Teks persetujuan baru dan daftar yang tetap terlihat oleh server. Izinkan dan sinkronkan menuju 31. |
| 2527 | 11 / Sinkronisasi · SINK-8 UMUM-7 | Tombol Sinkronkan sekarang (atau Sedang mengirim), baris Kode pemulihan ke 35, baris HP di akunmu ke 36. |
| 15093 | 11A / Sedang mengirim · SINK-4, SINK-8 | Tombol Sinkronkan sekarang (atau Sedang mengirim), baris Kode pemulihan ke 35, baris HP di akunmu ke 36. |
| 15236 | 11C / Semua tersinkron · SINK-8 UMUM-7 | Tombol Sinkronkan sekarang (atau Sedang mengirim), baris Kode pemulihan ke 35, baris HP di akunmu ke 36. |
| 15154 | 11B / Ada yang perlu dipilih · SINK-5, SINK-6 | Tombol Sinkronkan sekarang (atau Sedang mengirim), baris Kode pemulihan ke 35, baris HP di akunmu ke 36. |
| 2846 | 25 / Login dibatasi · AMAN-4 | Judul Tunggu 15 menit, ya, dan jam boleh mencoba lagi. |
| 2463 | 08 / Buat akun · AMAN-4 SINK-12 | Buat akun menuju 30 Bukti email. |
| 31043 | 08B / Kata sandi mudah ditebak · SINK-12 | Buat akun menuju 30 Bukti email. |
| 2486 | 09 / Masuk · AMAN-4 SINK-11 | Teks menyebut HP lama atau kode pemulihan. Masuk menuju 32. |
| 14440 | 09B / Email atau kata sandi salah · AMAN-4 SINK-11 | Teks menyebut HP lama atau kode pemulihan. Masuk menuju 32. |
| 14343 | 09A / Masuk, sedang mengetik · AMAN-4 SINK-11 | Masuk menuju 32. |
| 28741 | 15C / Keluar dan hapus data HP, semua terkirim · SINK-9 | Teks menyebut catatan dibuka lagi dengan HP lain atau kode pemulihan. |
| 29129 | 09C / Lupa kata sandi · SINK-11 | Catatan baru: kata sandi baru memulihkan akun, bukan isi catatan (SINK-17). |
| 29305 | 09E / Kata sandi baru · SINK-11 SINK-12 | Catatan baru: kata sandi baru memulihkan akun, bukan isi catatan (SINK-17). |
| 29582 | 10H / Lupa kata sandi, dari foto struk · SINK-11 STRUK-15 | Catatan baru: kata sandi baru memulihkan akun, bukan isi catatan (SINK-17). |
| 29758 | 10J / Kata sandi baru, dari foto struk · SINK-11 STRUK-15 SINK-12 | Catatan baru: kata sandi baru memulihkan akun, bukan isi catatan (SINK-17). |
| 31232 | 09J / Kata sandi baru, mudah ditebak · SINK-12 | Catatan baru: kata sandi baru memulihkan akun, bukan isi catatan (SINK-17). |
| 39469 | 10T / Kata sandi baru, mudah ditebak, dari foto struk · SINK-12 STRUK-15 | Catatan baru: kata sandi baru memulihkan akun, bukan isi catatan (SINK-17). |
| 29393 | 09F / Kata sandi berhasil diganti · SINK-11 SINK-13 | Catatan baru: kata sandi baru memulihkan akun, bukan isi catatan (SINK-17). |
| 29846 | 10K / Kata sandi berhasil diganti, dari foto struk · SINK-11 STRUK-15 SINK-13 | Catatan baru: kata sandi baru memulihkan akun, bukan isi catatan (SINK-17). |

## Gambar

| Berkas | Isi |
| --- | --- |
| 1-persetujuan-dan-sinkronkan | 10, 11, 11A, 11B, 11C |
| 2-bukti-email | 30 sampai 30D |
| 3-kode-pemulihan-pertama-1, -2 | 31 sampai 31F |
| 4-hp-baru-terkunci-1, -2 | 32 sampai 32H |
| 5-hubungkan-dari-hp-lama-1, -2 | 33 sampai 33E |
| 6-hp-dan-kode-hilang | 34 sampai 34D |
| 7-kode-pemulihan-baru-1, -2 | 35 sampai 35F |
| 8-hp-di-akunmu-1, -2 | 36 sampai 36E |
| 9-sinkronisasi-bermasalah | 37 sampai 37C |
| 10-teks-200-1, -2 | 10Z, 11Z, 25Z, 31Z, 31Y, 32Z, 32Y, 34Z, 36Z |
| 11-layar-lama-disesuaikan-1, -2, -3 | Buat akun, Masuk, Login dibatasi, Keluar dan hapus, lupa kata sandi |
| komponen-baru-terang | Komponen baru di Hening Library |

## Pesan yang tidak digambar sebagai layar sendiri

| Keadaan | Teks |
| --- | --- |
| Pengaturan, sinkronisasi belum menyala | Baris Akun tidak boleh menulis "Sinkronisasi aktif" |
| Terlalu banyak salah saat membuat kode baru | Pakai layar 25 dengan jam boleh mencoba lagi (AMAN-4) |
| Buat akun dari foto struk | Pakai layar 30, lalu kembali ke izin foto struk (SINK-22, tahap 7) |

## Menunggu keputusan

- Lama cadangan server menyimpan salinan. Layar 10 dan 10Z menulis **30 hari**, usulan rancangan server yang belum dipastikan.
- Melepas satu HP dari akun belum ada di PRD. Bila ditolak, hapus 36A sampai 36D dan tombol Lepas.
- Lama tautan bukti email dan QR berlaku. Rancangan server mengusulkan 24 jam dan 5 menit. Layar tidak menyebut angka.
- Bentuk kode pemulihan. Layar mengikuti rancangan server: 28 karakter dalam 7 kelompok, tanpa I, L, O, dan U.
- Apakah atur ulang kata sandi menghentikan tunggu 15 menit. Rancangan server mengusulkan ya.
- Kode lama berhenti berlaku setelah kode baru diketik ulang (35D), bukan saat kode baru tampil.
