# Layar tahap 2 di fitur-1-3.figcraft

Dibuat 28 Desember 2026, diperbarui 29 Desember 2026 sesudah tinjauan. Berkas utama tetap satu: `figcraft/fitur-1-3.figcraft`. Satu nomor berlaku untuk terang dan gelap: versi gelap memakai mode variabel Semantic = Dark. Gambar di folder ini adalah ekspor dari berkas itu, dengan nama `-terang.png` dan `-gelap.png`. Data contoh saja.

Masuk dan Keluar berisi nomor layar dari tautan ketuk, tanpa tautan di bilah status dan judul. "keadaan saja" berarti tidak ada tombol biasa yang menuju ke sana. Di prototype, layar itu dibuka dengan mengetuk judul layar sebelumnya.

## Yang berubah sesudah tinjauan

50 layar baru dan 17 layar yang diubah. Tanda **(baru)** dan (diubah) ada di tabel layar.

| Perubahan | Layar | Kode PRD |
| --- | --- | --- |
| Lepas HP: kata sandi, kode baru, ketik ulang sebagian, selesai | Baru: 36F sampai 36N. Diubah: 36, 36A sampai 36E, 36Z | SINK-23 |
| Kata sandi sebelum membuka catatan di HP baru | Baru: 33F, 33G. Diubah: 33C, 32A | SINK-16, AMAN-4 |
| Kabar di HP lain: HP ditambahkan, dilepas, keluar sendiri, kode diganti | Baru: 38 sampai 38C | SINK-23 |
| Hapus akun: simpan atau hapus catatan di HP ini | Baru: 19A sampai 19G, 19Z, 20A sampai 20E. Diubah: 19, 20 | DATA-4 |
| Nama seperti "Tunai (2)" sesudah digabung, dan cara menggantinya | Baru: 14A sampai 14C. Diubah: 14 | SINK-7 |
| Pilihan versi untuk dompet, kategori, dan favorit, serta tiga versi | Baru: 11D sampai 11F, 12A sampai 12H, 13A, 12Z | SINK-5, SINK-6 |
| Persetujuan dengan daftar lengkap yang terlihat server | Diubah: 10, 10Z | SINK-2, SINK-14 |
| Teks mengikuti specs, dan kata sandi sebelum tindakan besar | Baru: 16A, 16B, 34E. Diubah: 15B, 16, 34A | SINK-9, SINK-10, SINK-18 |
| Isian nominal pada huruf 200% di 360 x 640 dp | Baru: 39 sampai 39B | AKSES-3 |

"HP ini" dan urutan HP dipakai di daftar HP. Baris "Terakhir aktif" dihapus, karena specs melarang waktu yang tidak diketahui aplikasi.

## Semua layar tahap 2

### 0.05 Sinkronisasi

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 72085 | 14A / Data sudah digabung **(baru)** | SINK-7 | 14, 14B, 14C | 11, 14B, 03 |
| 72170 | 14B / Ganti nama Tunai (2) **(baru)** | SINK-7, CAT-1 | 14A | 14A, 14C |
| 72260 | 14C / Nama sudah diganti **(baru)** | SINK-7 | 14B | 14A, 03 |

### 0.06 Keluar dan hentikan sinkronisasi

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 72345 | 16A / Kata sandi sebelum berhenti **(baru)** | SINK-10, AMAN-4 | 16, 16B | 16, 05, 11 |
| 72439 | 16B / Belum bisa dihentikan **(baru)** | SINK-10 | keadaan saja | 16, 16A, 11 |

### 0.08 Hapus akun dan data

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 2726 | 19 / Hapus akun (diubah) | DATA-4, DATA-5 | 17, 19A, 19B, 19Z | 17, 19A |
| 2746 | 20 / Konfirmasi ulang, catatan disimpan (diubah) | DATA-4 | 21, 19D, 19E, 20D | 19D, 20A, 17 |
| 72537 | 19A / Pilih untuk catatan di HP ini **(baru)** | DATA-4 | 19, 19C, 19F | 19, 19C, 19F, 19B, 17 |
| 72574 | 19B / Belum memilih **(baru)** | DATA-4 | 19A | 19, 19C, 19F, 17 |
| 72615 | 19C / Simpan catatan di HP ini **(baru)** | DATA-4 | 19A, 19B, 19D, 19F | 19A, 19F, 19D, 17 |
| 72653 | 19D / Kata sandi sebelum hapus akun **(baru)** | DATA-4, AMAN-4 | 20, 19C, 19E | 19C, 20, 17 |
| 72747 | 19E / Kata sandi salah **(baru)** | DATA-4, AMAN-4 | keadaan saja | 19D, 20 |
| 72878 | 20A / Akun sudah dihapus **(baru)** | DATA-4 | 20 | 03 |
| 72931 | 19F / Hapus catatan di HP ini juga **(baru)** | DATA-4, UMUM-5 | 19A, 19B, 19C, 19G | 19A, 19C, 19G, 17 |
| 72973 | 19G / Kata sandi sebelum hapus semuanya **(baru)** | DATA-4, AMAN-4 | 19F, 20B, 19Z | 19F, 20B, 17 |
| 73067 | 20B / Konfirmasi ulang, catatan dihapus **(baru)** | DATA-4 | 19G | 19G, 20C, 17 |
| 73105 | 20C / Akun dan catatan sudah dihapus **(baru)** | DATA-4 | 20B | 01 |
| 73158 | 20D / Belum ada yang dihapus **(baru)** | DATA-4 | keadaan saja | 17, 20 |
| 73211 | 20E / HP lain diberi tahu **(baru)** | DATA-4 | keadaan saja | 03 |

### 0.15 Bukti email

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 68836 | 30 / Buka tautan di emailmu | SINK-22 | 08, 08B, 30A, 30B, 30C, 30D | 03, 30B, 30A |
| 68875 | 30A / Tautan dikirim lagi | SINK-22 | 30, 30C, 30D | 30, 30B, 30D |
| 68919 | 30B / Email sudah terbukti | SINK-22 | 30, 30A | 30, 10, 03 |
| 68953 | 30C / Tautan tidak berlaku | SINK-22 | keadaan saja | 30, 30A, 03 |
| 69004 | 30D / Email belum terkirim | SINK-22 | 30A | 30, 30A, 03 |

### 0.16 Kode pemulihan pertama

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 69062 | 31 / Simpan kode pemulihan | SINK-15 | 10, 31A, 31B, 31C, 31D, 31E | 10, 31B, 31A |
| 69103 | 31A / Kode tersalin | SINK-15 | 31 | 31, 31B |
| 69149 | 31B / Ketik ulang sebagian kode | SINK-15 | 31, 31A, 31C | 31, 31C |
| 69238 | 31C / Kode terisi | SINK-15 | 31B, 31D, 31F | 31B, 11A, 31 |
| 69327 | 31D / Kode belum cocok | SINK-15 | keadaan saja | 31C, 11A, 31 |
| 69416 | 31E / Sinkronisasi belum menyala | SINK-15 | keadaan saja | 03, 31 |
| 69459 | 31F / 40 catatan menunggu internet | SINK-15, SINK-8 | keadaan saja | 31C, 03, 11A |

### 0.17 HP baru masih terkunci

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 69520 | 32 / Catatanmu masih terkunci | SINK-16 | 09, 09A, 32A, 32C, 32D, 34 (+2) | 09, 32A, 32D, 34, 03 |
| 69583 | 32A / Pindai QR ini (diubah) | SINK-16 | 32, 32B, 32D, 32Z, 32Y | 32, 32D |
| 69605 | 32B / QR tidak berlaku lagi | SINK-16 | keadaan saja | 32A, 32D |
| 69631 | 32C / Perlu internet untuk membuka | SINK-16 | keadaan saja | 32, 32G |
| 69674 | 32D / Ketik kode pemulihan | SINK-16 | 32, 32A, 32B, 32E | 32, 32E, 32A |
| 69763 | 32E / Kode terisi | SINK-16 | 32D, 32F, 32G | 32D, 32G |
| 69850 | 32F / Kode belum cocok | SINK-16 | keadaan saja | 32E, 32G |
| 69937 | 32G / Membuka catatanmu | SINK-16 | 32C, 32E, 32F, 32H, 32Y | 32E, 32H |
| 69990 | 32H / Catatanmu sudah terbuka | SINK-16, SINK-7 | 32G | 32G, 03, 14 |

### 0.18 Hubungkan HP baru dari HP lama

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 70058 | 33 / Pindai QR di HP baru | SINK-16 | 33A, 33B, 33C, 33E, 36, 36A (+4) | 33C, 36 |
| 70085 | 33A / Kamera belum diizinkan | SINK-16 | keadaan saja | 33, 36 |
| 70115 | 33B / QR tidak cocok | SINK-16 | keadaan saja | 33, 36 |
| 70166 | 33C / Buka catatan di Redmi 13? (diubah) | SINK-16 | 33, 33D, 33E, 33F | 33, 33F, 36 |
| 70206 | 33D / Redmi 13 terhubung | SINK-16 | 33F, 33G | 33C, 36 |
| 70267 | 33E / HP baru belum terhubung | SINK-16 | keadaan saja | 33C, 33, 36 |
| 73264 | 33F / Kata sandi sebelum membuka **(baru)** | SINK-16, AMAN-4 | 33C, 33G | 33C, 33D, 36 |
| 73358 | 33G / Kata sandi salah **(baru)** | SINK-16, AMAN-4 | keadaan saja | 33F, 33D |

### 0.19 Semua HP dan kode hilang

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 70325 | 34 / HP dan kode hilang | SINK-18 | 32, 34A, 34B, 34E, 32Z, 34Z | 32, 34A |
| 70371 | 34A / Hapus salinan terkunci? (diubah) | SINK-18 | 34, 34B, 34C | 34, 32, 34E |
| 70430 | 34B / Belum bisa mulai baru | SINK-18 | keadaan saja | 34A, 34C, 34 |
| 70473 | 34C / Akunmu siap dimulai lagi | SINK-18 | 34B, 34E, 34Z | 34A, 10, 03 |
| 70528 | 34D / HP lama diberi tahu | SINK-18 | keadaan saja | 03, 32 |
| 73452 | 34E / Kata sandi sebelum mulai baru **(baru)** | SINK-18, AMAN-4 | 34A | 34, 34C |

### 0.20 Kode pemulihan baru

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 70584 | 35 / Kode pemulihan | SINK-19 | 11, 11A, 11B, 11C, 35A, 36E (+4) | 11, 35A |
| 70622 | 35A / Masukkan kata sandi | SINK-19, AMAN-4 | 35, 35B, 35C, 36M | 35, 35C |
| 70714 | 35B / Kata sandi salah | SINK-19, AMAN-4 | keadaan saja | 35A, 35C |
| 70808 | 35C / Simpan kode baru | SINK-19 | 35A, 35B, 35D, 35F | 35A, 35D |
| 70846 | 35D / Ketik ulang kode baru | SINK-19 | 35C, 35E, 35F | 35C, 35E |
| 70935 | 35E / Kode baru sudah berlaku | SINK-19 | 35D | 35D, 11, 36 |
| 71001 | 35F / Kode belum diganti | SINK-19 | keadaan saja | 35D, 35C, 11 |

### 0.21 HP di akunmu

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 71059 | 36 / HP di akunmu (diubah) | SINK-23, AMAN-4, SINK-16 | 11, 11A, 11B, 11C, 33, 33A (+19) | 11, 36A, 33 |
| 71098 | 36A / Lepas Redmi 13? (diubah) | SINK-23 | 36, 36C, 36K, 36F, 36N, 36Z | 36, 33, 36F |
| 71150 | 36B / Redmi 13 sudah dilepas (diubah) | SINK-23 | 36I, 36J | 36, 36N |
| 71187 | 36C / Redmi 13 belum dilepas (diubah) | SINK-23 | keadaan saja | 36, 36A, 36F |
| 71229 | 36D / Di HP yang dilepas (diubah) | SINK-23 | keadaan saja | 03, 09 |
| 71284 | 36E / Hanya satu HP (diubah) | SINK-23, SINK-16 | keadaan saja | 11, 33, 35 |
| 73584 | 36K / Dua HP bernama sama **(baru)** | SINK-23 | keadaan saja | 11, 36A, 33 |
| 73674 | 36F / Kata sandi sebelum melepas **(baru)** | SINK-23, AMAN-4 | 36A, 36C, 36G, 36H, 36L | 36A, 36H, 36 |
| 73768 | 36G / Kata sandi salah **(baru)** | SINK-23, AMAN-4 | keadaan saja | 36F, 36H |
| 73862 | 36H / Simpan kode baru **(baru)** | SINK-23, SINK-19 | 36F, 36G, 36I, 36J | 36F, 36I |
| 73903 | 36I / Ketik ulang sebagian **(baru)** | SINK-23, SINK-19 | 36H | 36H, 36B |
| 73992 | 36J / Kode belum cocok **(baru)** | SINK-23, SINK-19 | keadaan saja | 36H, 36B |
| 74147 | 36N / Daftar setelah dilepas **(baru)** | SINK-23 | 36B, 36M | 11, 36A, 33 |
| 74220 | 36L / Sambungan terputus **(baru)** | SINK-23 | keadaan saja | 36, 36F |
| 74272 | 36M / Sudah dilepas dari HP lain **(baru)** | SINK-23 | keadaan saja | 36, 36N, 35A |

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
| 71636 | 10Z / Aktifkan sinkronisasi, teks 200% (diubah) | SINK-2, SINK-14, PRIV-7 | 31Z | 03, 31Z |
| 71679 | 11Z / Sinkronisasi, teks 200% | SINK-8 | 36Z | 03, 11A, 35, 36Z |
| 71712 | 25Z / Login dibatasi, teks 200% | AMAN-4 | keadaan saja | 09 |
| 71730 | 31Z / Simpan kode, teks 200% | SINK-15 | 10Z, 31Y | 10Z, 31Y |
| 71774 | 31Y / Ketik ulang kode, teks 200% | SINK-15 | 31Z | 31Z, 11A |
| 71796 | 32Z / HP baru terkunci, teks 200% | SINK-16 | 32Y | 09, 32A, 32Y, 34, 03 |
| 71821 | 32Y / Ketik kode, teks 200% | SINK-16 | 32Z | 32Z, 32G, 32A |
| 71843 | 34Z / Hapus salinan, teks 200% | SINK-18 | keadaan saja | 34, 34C |
| 71861 | 36Z / HP di akunmu, teks 200% (diubah) | SINK-23, SINK-16 | 11Z | 11Z, 36A, 33 |
| 74376 | 12Z / Pilih versi, teks 200% **(baru)** | SINK-5 | keadaan saja | 11B, 11D |
| 74413 | 19Z / Catatan di HP ini, teks 200% **(baru)** | DATA-4 | keadaan saja | 19, 19G, 17 |

### 0.24 Data yang perlu dipilih

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 74476 | 11D / Lima data perlu dipilih **(baru)** | SINK-5, SINK-6 | 12Z, 11E, 11F, 12A, 12B, 12C (+6) | 11B, 12E, 12A, 12B, 12D, 12G |
| 74537 | 11E / Tanda di Transaksi **(baru)** | SINK-5, SINK-6, AKSES-1 | keadaan saja | 11D, 12E, 12G |
| 74596 | 11F / Tanda di Dompet **(baru)** | SINK-5, AKSES-1 | keadaan saja | 11D, 12A |
| 74654 | 12A / Saldo awal dompet **(baru)** | SINK-5 | 11D, 11F | 11D |
| 74701 | 12B / Nama kategori **(baru)** | SINK-5 | 11D | 11D |
| 74752 | 12C / Nama baru atau arsip **(baru)** | SINK-5 | keadaan saja | 11D |
| 74803 | 12D / Nama favorit **(baru)** | SINK-5 | 11D | 11D |
| 74848 | 12E / Tiga versi catatan **(baru)** | SINK-5 | 11D, 11E | 11D, 12F |
| 74892 | 12F / Satu versi dipilih **(baru)** | SINK-5 | 12E | 11D |
| 74937 | 12G / Dua perubahan dan satu hapus **(baru)** | SINK-6 | 11D, 11E | 11D |
| 74982 | 12H / Tiga versi dompet **(baru)** | SINK-5 | keadaan saja | 11D |
| 75027 | 13A / Favorit dihapus dan diubah **(baru)** | SINK-6 | keadaan saja | 11D |

### 0.25 Pemberitahuan di HP lain

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 75073 | 38 / HP ditambahkan **(baru)** | SINK-23, PRIV-1 | keadaan saja | 16D, 36, 03, 11B |
| 75155 | 38A / HP dilepas dan kode diganti **(baru)** | SINK-23, PRIV-1 | keadaan saja | 16D, 36, 03, 11B |
| 75237 | 38B / Kode pemulihan diganti **(baru)** | SINK-23, PRIV-1 | keadaan saja | 16D, 36, 03, 11B |
| 75319 | 38C / HP keluar sendiri **(baru)** | SINK-23, PRIV-1 | keadaan saja | 16D, 36, 03, 11B |

### 0.26 Isian nominal di layar kecil, teks 200%

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 75403 | 39 / Nominal terlihat, 360 x 640 **(baru)** | AKSES-3, CAT-13 | keadaan saja | 39A, 39B |
| 75457 | 39A / Digulir ke kategori dan dompet **(baru)** | AKSES-3, CAT-13 | 39 | 11G, 39B |
| 75516 | 39B / Kategori wajib dipilih **(baru)** | AKSES-3, CAT-13 | 39, 39A | tidak ada |

## 25 layar lama yang disesuaikan

| Node | Layar | Yang berubah |
| --- | --- | --- |
| 2507 | 10 / Aktifkan sinkronisasi? · SINK-2 SINK-14 PRIV-7 | Teks persetujuan baru, daftar lengkap yang terlihat dan tidak terlihat oleh server, dan cadangan paling lama 30 hari. Izinkan dan sinkronkan menuju 31. |
| 2614 | 14 / Gabungkan data? · SINK-7 | Keterangan bahwa nama yang sama tidak ditimpa. Gabungkan menuju 14A. |
| 28692 | 15B / Keluar dan hapus data HP · SINK-9 | "Kunci API" dihapus dari daftar, karena belum ada di tahap 2. |
| 2659 | 16 / Hentikan sinkronisasi · SINK-10 | Keterangan cadangan paling lama 30 hari. Tombol utama menuju kata sandi, 16A. |
| 2726 | 19 / Hapus akun · DATA-4 DATA-5 | Disusun ulang: apa yang dihapus dan apa yang tetap ada. Lanjut menuju pilihan, 19A. |
| 2746 | 20 / Konfirmasi ulang, catatan disimpan · DATA-4 | Disusun ulang: konfirmasi terakhir untuk pilihan simpan. |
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
| 5-hubungkan-dari-hp-lama-1, -2 | 33 sampai 33G |
| 6-hp-dan-kode-hilang-1, -2 | 34 sampai 34E |
| 7-kode-pemulihan-baru-1, -2 | 35 sampai 35F |
| 8-hp-di-akunmu-1, -2, -3 | 36 sampai 36N, menurut urutan alur Lepas |
| 9-sinkronisasi-bermasalah | 37 sampai 37C |
| 10-teks-200-1, -2, -3 | 10Z, 11Z, 12Z, 19Z, 25Z, 31Z, 31Y, 32Z, 32Y, 34Z, 36Z |
| 11-layar-lama-disesuaikan-1, -2, -3 | Buat akun, Masuk, Login dibatasi, Keluar dan hapus, lupa kata sandi |
| 12-gabungkan-data | 14 sampai 14C |
| 13-hentikan-sinkronisasi | 15B, 16, 16A, 16B |
| 14-hapus-akun-1, -2, -3 | 19 sampai 19G, 20 sampai 20E |
| 15-data-perlu-dipilih-1, -2, -3 | 11D sampai 11F, 12A sampai 12H, 13A |
| 16-pemberitahuan-di-hp-lain | 38 sampai 38C |
| 17-isian-nominal-teks-200 | 39 sampai 39B |
| komponen-baru-terang | Komponen 28 Desember. Sinkron/Yang terlihat server di gambar ini sudah diganti |
| komponen-baru-2-terang | Komponen 29 Desember |

## Pesan yang tidak digambar sebagai layar sendiri

| Keadaan | Teks |
| --- | --- |
| Pengaturan, sinkronisasi belum menyala | Baris Akun tidak boleh menulis "Sinkronisasi aktif" |
| Terlalu banyak salah saat membuat kode baru | Pakai layar 25 dengan jam boleh mencoba lagi (AMAN-4) |
| Aplikasi terlalu lama untuk sinkronisasi | Teks yang meminta pembaruan aplikasi. Catatan di HP tetap bisa dipakai |
| Hapus akun dari HP yang masih terkunci | Pakai layar 19 sampai 20E |
| Buat akun dari foto struk | Pakai layar 30, lalu kembali ke izin foto struk (SINK-22, tahap 7) |

## Isian nominal pada huruf 200% di 360 x 640 dp

Layar 39 sampai 39B adalah acuan untuk QA-5 dan QA-6. Susunannya:

- Bilah atas berisi tutup, kamera, dan favorit, dan tetap di tempatnya, 0 sampai 72 dp. Judul halaman tidak dipakai.
- Jenis catatan, nominal, dan isian lain ada di area yang bisa digulir, 72 sampai 276 dp. Tingginya 204 dp, jadi jenis dan nominal terlihat utuh saat papan angka terbuka (39).
- Papan angka memakai tombol setinggi 48 dp, dan Simpan 56 dp, 276 sampai 592 dp. Angka harus muat di tombol itu.
- Navigasi sistem, 592 sampai 640 dp.
- Bila isian belum lengkap, aplikasi menggulir ke isian itu dan menulis pesannya di dekat isian (39B).

## Nilai yang sudah diputuskan

| Hal | Nilai |
| --- | --- |
| Cadangan server sesudah salinan dihapus | Paling lama 30 hari |
| Melepas satu HP | Masuk tahap 2, keputusan 140, SINK-23 |
| Tautan bukti email | 24 jam |
| QR | 5 menit, sekali pakai |
| Atur ulang kata sandi | Mengakhiri tunggu 15 menit |
| Kode pemulihan lama | Berhenti berlaku setelah sebagian kode baru diketik ulang |
| Panjang nama, termasuk "Tunai (2)" dan nama HP | Paling banyak 50 karakter |

Bentuk kode mengikuti rancangan server: 28 karakter dalam 7 kelompok, tanpa I, L, O, dan U. Semua kode di gambar adalah contoh.

## Belum ada di PRD

- SINK-19 menulis bahwa kode lama "langsung tidak berlaku". Layar mengikuti keputusan teknis: langsung sesudah kode baru diketik ulang.
- Favorit yang dipakai di satu HP dan dihapus di HP lain belum digambar.
