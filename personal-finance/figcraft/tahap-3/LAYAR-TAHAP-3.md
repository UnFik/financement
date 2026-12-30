# Layar tahap 3 di fitur-1-3.figcraft

Dibuat 29 Desember 2026 untuk tugas 1.1 sampai 1.6 dari perubahan `add-budgets`. Berkas utama tetap satu: `figcraft/fitur-1-3.figcraft`. Satu nomor berlaku untuk terang dan gelap: versi gelap memakai mode variabel Semantic = Dark. Gambar di folder ini adalah ekspor dari berkas itu, dengan nama `-terang.png` dan `-gelap.png`. Data contoh saja.

Masuk dan Keluar berisi nomor layar dari tautan ketuk, tanpa tautan di bilah status dan judul. Angka dalam kurung adalah nomor bagian lain. "keadaan saja" berarti tidak ada tombol biasa yang menuju ke sana. Di prototype, layar itu dibuka dengan mengetuk judul layar sebelumnya.

## Ringkasan

98 layar baru dan 4 layar lama yang diubah. Koreksi pada hari yang sama menambah 33G, 33H, 11J, dan 14G, serta mengubah teks di 10, 10Z, 12E, 12F, dan 22A. Tambahan 30 Desember 2026: 12 layar untuk batas yang dipilih bersama dan dua versi dana kembali (40B, 41D sampai 41H, 44E, 44F, 41DZ, 41FZ, 44EZ, 44FZ).

| Tugas | Isi | Layar |
| --- | --- | --- |
| 1.1 | Pengembalian dana | 1.30 sampai 1.33: 30 sampai 33H |
| 1.2 | Peringatan di aplikasi | 2.10: 12 sampai 12G |
| 1.3 | Data yang perlu dipilih | 0.27: 40 sampai 45C, 40Z, 41Z, dan tambahan 7.1: 40B, 41D sampai 41H, 44E, 44F |
| 1.4 | Anggaran, Beranda, dan Pengaturan tanpa tagihan | 2.09: 11 sampai 11J. 0.28: 46 sampai 47A. Diubah: 22A di 1.09 |
| 1.5 | Persetujuan dan judul "Awal bulan" | Diubah: 10 dan 10Z di F0, serta 06 di 0.03 |
| 1.6 | Hapus batas | 2.11: 13 sampai 13C |
| Semua | Teks 200% untuk layar yang padat | 2.12: 14 sampai 14G. 0.27: 40Z, 41Z, 41DZ, 41FZ, 44EZ, 44FZ |

## Skenario "in work" dan teks pastinya

Ada 17 tanda "(text in work)" atau "(screen in work)" di specs. Semua kutipan dicocokkan dengan isi berkas desain.

| Tugas | Skenario | Layar | Teks pasti |
| --- | --- | --- | --- |
| 1.1 | refunds: layar pengembalian dana | 30 sampai 30F, 31, 31A | 30: "Catat pengembalian dana", 31A: "Pengembalian dana" |
| 1.1 | refunds: Two refunds | 32 | "Paling banyak Rp 200.000. Rp 100.000 sudah kembali." |
| 1.1 | refunds: Nothing is left | 32B | "Semua dana belanja ini sudah kembali." |
| 1.1 | refunds: Make the expense smaller | 32C | "Rp 100.000 sudah kembali. Isi paling sedikit Rp 100.000." |
| 1.1 | refunds: A later date | 32D | "Dana kembali 12 Des. Pilih paling lambat 12 Des." |
| 1.1 | refunds: A restore that is too much | 32E | "Belum dipulihkan. Untuk Sepatu, hanya Rp 150.000 yang masih bisa kembali." |
| 1.1 | refunds: More than the part | 33C | "Paling banyak Rp 30.000 untuk Rumah." |
| 1.1 | refunds: Change the parts after a refund | 33E, 33F | 33E: "Rp 20.000 sudah kembali untuk Rumah. Isi paling sedikit Rp 20.000.", 33F: "Rumah tidak bisa dihapus. Rp 20.000 sudah kembali untuk Rumah." |
| 1.4 | refunds: Only a refund in the period | 11B, 11C | "Rp 200.000 kembali", "0%", "Sisa Rp 700.000" |
| 1.4 | budgets: Archive a category with a limit | 11A | "42%", "Diarsipkan" |
| 1.2 | budget-warnings: The first warning | 12 (juga 12A, 12B, 12C, 12G) | 12: "Hiburan sudah 80%", "Sisa Rp 200.000 sampai 24 Des.", "Lihat kategori", "Tutup", 12C: "2 kategori hampir habis" |
| 1.4 | app-navigation: Signed in, but the sync is not active | 47 | "Sinkronisasi belum aktif" |
| 1.4 | home: Only a refund in the month | 46B | "Rp 200.000 kembali", "Rp 0" |
| 1.5 | sync-consent: Read the consent | 10, 10Z | "40 catatan dan saldonya, batas anggaran, awal bulan, serta pengembalian dana", "Nominal, nama, kategori, dompet, tanggal, isi catatan tambahan, batas anggaran, awal bulan, dan pengembalian dana" |
| 1.3 | budget-sync: Two different amounts | 41, 45 (sesudah memilih: 45A) | 41: "Pakai Rp 3.000.000 dari HP ini", "Pakai Rp 2.300.000 dari HP lain", 45: "90%", "Sisa Rp 230.000", "Perlu dipilih" |
| 1.3 | budget-sync: The list of decisions | 40 | "2 data perlu dipilih", "Batas anggaran, 2 jumlah" |
| 1.3 | budget-sync: Two refunds that are too much | 44, 44A | "Tidak dihitung dulu" |

## Skenario lain yang ikut digambar

| Tugas | Keadaan | Layar | Teks |
| --- | --- | --- | --- |
| 1.1 | Cari menurut kategori, dana kembali ikut terlihat | 31E | "Pengembalian dana" |
| 1.1 | Hapus belanja yang punya dana kembali | 31F, 31G | "Dana kembali Rp 100.000 ikut masuk Tempat sampah. Saldo Tunai bertambah Rp 200.000. Bisa dipulihkan bersama selama 30 hari." |
| 1.1 | Dompet yang diarsipkan aktif lagi | 30F | "Dompet Uang harian aktif lagi" |
| 1.1 | Membagi belanja yang punya dana kembali, tetapi bagiannya terlalu kecil | 33G | "Rp 40.000 sudah kembali untuk Belanja Harian. Isi paling sedikit Rp 40.000." |
| 1.1 | Mengganti kategori bagian yang punya dana kembali | 33H | "Kategori Rumah tidak bisa diganti. Rp 20.000 sudah kembali untuk Rumah." |
| 1.2 | Satu catatan melewati 80% dan 100% | 12B, lalu 12E | "Terlewati transaksi yang sama", "Tidak ditampilkan" |
| 1.2 | Pindah batas melewati 80% | 12F | "Batasnya dipindah", "Tidak ditampilkan" |
| 1.3 | Batas baru di dua HP, dan tiga jumlah | 41A, 41B | Setiap tombol menyebut jumlah dan HP asalnya |
| 1.3 | Hapus lawan ubah batas | 41C | "Batas Hiburan Rp 1.000.000 diubah di HP ini dan dihapus di HP lain saat tanpa internet. Transaksi dan saldo tetap ada." |
| 1.3 | Pindah batas lawan ubah batas | 42 | "Dua HP mengubah batas Hiburan saat tanpa internet. Hanya satu perubahan yang bisa dipakai." |
| 1.3 | Dua pindah batas untuk kategori yang sama | 42A | "Kelebihan Rp 180.000 di Makan & Minum ditutup di dua HP saat tanpa internet. Cukup satu yang dipakai." |
| 7.1 | budget-sync: A move uses two limits that are not shown | 41D, 41E, 41DZ | "Mana yang benar?", "Batas Hiburan dan Transportasi, 25 Nov – 24 Des, berbeda di dua HP. Keduanya dipilih bersama karena ada pindah batas.", "Jumlahnya sudah menghitung pindah batas. Sampai kamu memilih, semua HP memakai pilihan 1.", "Pakai pilihan 1", "Pakai pilihan 2" |
| 7.1 | budget-sync: One selection for the categories of a move | 41F, 41FZ, sesudah memilih 41H | 41F: "berbeda di tiga HP", 41H: "Batas dipilih", "Hiburan dan Transportasi" |
| 7.1 | Dua kategori bertanda sebelum dipilih | 41G | "Perlu dipilih" di kartu Transportasi dan Hiburan |
| 7.1 | Satu dana kembali, dua jumlah | 44E, 44EZ | "Dana kembali untuk Sepatu, 21 Des. Sebelumnya Rp 100.000, lalu diubah di dua HP saat tanpa internet.", "Sampai kamu memilih, saldo dan anggaran memakai Rp 80.000.", "Pakai Rp 120.000 dari HP ini", "Pakai Rp 80.000 dari HP lain" |
| 7.1 | Satu dana kembali, diubah dan dihapus | 44F, 44FZ | "Pertahankan dananya?", "Dana kembali Rp 100.000 untuk Tiket konser diubah di HP ini dan dihapus di HP lain saat tanpa internet. Belanjanya tetap ada.", "Rp 120.000 tidak akan hilang sebelum kamu memilih.", "Pertahankan Rp 120.000", "Hapus di semua HP" |
| 1.3 | Dua tanggal awal bulan | 43, 45B, 45C | "Awal bulan diubah di dua HP saat tanpa internet. Tanggal transaksimu tidak berubah." |
| 1.3 | Dana kembali lawan hapus belanja | 44B | "Sepatu dihapus di HP lain. HP ini mencatat Rp 40.000 kembali untuk belanja itu saat tanpa internet." |
| 1.3 | Dana kembali lawan belanja yang lebih kecil | 44C, 44D | "Tiket konser diubah dari Rp 100.000 jadi Rp 50.000 di HP lain. HP ini mencatat Rp 80.000 kembali saat tanpa internet." |
| 1.4 | Kelebihan yang tidak bisa ditutup kategori mana pun | 11D, 11E | "Belum ada kategori lain yang sisanya cukup untuk menutup Rp 180.000. Kamu tetap bisa mencatat seperti biasa." |
| 1.4 | Batas Rp 0 lalu ada belanja | 11G | Kartu bertanda "!" dan "Lebih" |
| 1.4 | Dua kali pindah batas, satu baris untuk setiap pindah | 11J, 14G | "Rp 180.000 dari Hiburan, hanya periode ini.", "Rp 20.000 dari Hiburan, hanya periode ini." |
| 1.4 | Kategori di halaman Diarsipkan | 22A | "Batasnya tetap terlihat sampai periode ini selesai. Kategori ini tidak bisa dipilih untuk catatan atau batas baru. Riwayat dan laporan tetap menampilkan namanya." |
| 1.5 | Yang tetap terlihat oleh server | 10, 10Z | "Apakah akun ini memakai anggaran atau pengembalian dana, serta jumlah perubahannya, tetapi tidak isinya" |
| 1.6 | Hapus batas, konfirmasi, dan hasilnya | 13, 13A, 13B, 13C | "Batas untuk 25 Nov – 24 Des dihapus. Transaksi dan saldomu tetap ada." |
| 1.6 | Batas di periode yang sudah lewat | 11H, 11I | "Periode ini sudah selesai, jadi batasnya tidak bisa diubah atau dihapus." |

## 98 layar baru

### 0.27 Anggaran yang perlu dipilih

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 75920 | 40 / Dua data perlu dipilih | SINK-5, ANG-8 | keadaan saja | 47 (0.28), 12 (0.05), 41 |
| 76000 | 40A / Semua jenis pilihan anggaran | SINK-5, SINK-6, ANG-8, ANG-10 | 41, 41A, 41B, 41C, 42, 42A, 43, 44, 44B, 44C | 47 (0.28), 41, 41C, 42A, 43, 44, 44B |
| 76065 | 41 / Batas, dua jumlah | SINK-5, ANG-9 | 40, 40A, 45 | 40A, 45A |
| 76108 | 41A / Batas baru di dua HP | SINK-5, ANG-9 | keadaan saja | 40A, 45A |
| 76151 | 41B / Batas, tiga jumlah | SINK-5 | keadaan saja | 40A, 45A |
| 76196 | 41C / Batas dihapus dan diubah | SINK-6, ANG-12 | 40A | 40A, 45A |
| 76239 | 42 / Pindah batas dan ubah batas | SINK-5, ANG-10 | keadaan saja | 40A, 45A |
| 76285 | 42A / Dua sumber pindah batas | SINK-5, ANG-10 | 40A | 40A, 45A |
| 76337 | 43 / Awal bulan, dua tanggal | SINK-5, R-2.3, TGL-5 | 40A, 45B | 40A, 45C |
| 76383 | 44 / Dana kembali terlalu banyak | SINK-5, ANG-8 | 40A, 44A, 44D | 40A, 44D, 44A |
| 76422 | 44A / Detail belanja, satu tidak dihitung | SINK-5, ANG-8, AKSES-1 | 44 | 11 (1.05), 44, 13 (1.06) |
| 76496 | 44B / Belanja dihapus, dana kembali baru | SINK-6, ANG-8 | 40A | 40A, 11 (1.05) |
| 76535 | 44C / Belanja jadi lebih kecil | SINK-5, ANG-8 | keadaan saja | 40A, 44D, 13 (1.06), 11 (1.05) |
| 76575 | 44D / Perbaiki jumlah yang kembali | SINK-5, ANG-8 | 44, 44C | 44 |
| 76613 | 45 / Anggaran, satu batas perlu dipilih | SINK-5, AKSES-1 | keadaan saja | 41 |
| 76704 | 45A / Anggaran sesudah memilih | SINK-5 | 41, 41A, 41B, 41C, 42, 42A, 41Z | tidak ada |
| 76797 | 45B / Pengaturan, awal bulan perlu dipilih | SINK-5, TGL-5 | keadaan saja | 03B (0.12), 43, 28A (0.13), 22 (1.09) |
| 76876 | 45C / Awal bulan sesudah memilih | SINK-5, R-2.3 | 43 | 47 (0.28) |
| 76921 | 40Z / Data perlu dipilih, teks 200% | SINK-5, AKSES-3 | 41Z | 47 (0.28), 12 (0.05), 41Z, 11A (0.05) |
| 76943 | 41Z / Pilih batas, teks 200% | SINK-5, AKSES-3 | 40Z | 40Z, 45A |
| 80907 | 40B / Batas yang terhubung dan dana kembali | SINK-5, SINK-6, ANG-8, ANG-10 | 41D, 41E, 41F, 44E, 44F, 41DZ, 41FZ, 44EZ, 44FZ | 47 (0.28), 41D, 44E, 44F |
| 80948 | 41D / Batas dua kategori, dua pilihan | SINK-5, ANG-10 | 40B, 41E, 41G | 40B, 41E |
| 81001 | 41E / Batas dua kategori, pilihan kedua | SINK-5, ANG-10 | 41D | 40B, 41D, 41H |
| 81054 | 41F / Batas dua kategori, empat pilihan | SINK-5, ANG-10 | keadaan saja | 40B |
| 81139 | 41G / Anggaran, dua kategori perlu dipilih | SINK-5, AKSES-1 | keadaan saja | 41D |
| 81234 | 41H / Anggaran sesudah memilih dua kategori | SINK-5, ANG-10 | 41E | tidak ada |
| 81328 | 44E / Dana kembali, dua jumlah | SINK-5, ANG-8 | 40B | 40B |
| 81373 | 44F / Dana kembali diubah dan dihapus | SINK-6, ANG-8 | 40B | 40B |
| 81417 | 41DZ / Batas dua kategori, teks 200% | SINK-5, AKSES-3 | keadaan saja | 40B |
| 81466 | 41FZ / Empat pilihan, teks 200% | SINK-5, AKSES-3 | keadaan saja | 40B |
| 81545 | 44EZ / Dana kembali, dua jumlah, teks 200% | SINK-5, AKSES-3 | keadaan saja | 40B |
| 81571 | 44FZ / Dana kembali dihapus, teks 200% | SINK-6, AKSES-3 | keadaan saja | 40B |

### 0.28 Beranda dan Pengaturan tahap 3

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 76976 | 46 / Beranda, dua kategori perlu ditindak | UMUM-1, UMUM-3, ANG-11 | 12 (2.10), 12A (2.10), 12B (2.10), 12C (2.10), 14E (2.12) | 16 (1.07), 11 (2.09), 03 (2.01), 11 (1.05), 12 (1.05) |
| 77068 | 46A / Beranda, tidak ada yang perlu ditindak | UMUM-1, UMUM-3 | keadaan saja | 16 (1.07), 11 (1.05), 12 (1.05) |
| 77139 | 46B / Beranda, hanya dana kembali bulan ini | ANG-8, UMUM-1 | keadaan saja | 16 (1.07), 11 (1.05), 31A (1.31) |
| 77205 | 47 / Pengaturan, sinkronisasi belum aktif | SINK-8, UMUM-3, TGL-5 | 40 (0.27), 40A (0.27), 40B (0.27), 45C (0.27), 40Z (0.27) | 03B (0.12), 06 (0.03), 28A (0.13), 22 (1.09) |
| 77281 | 47A / Pengaturan tanpa akun | UMUM-3, TGL-5 | keadaan saja | 03B (0.12), 06 (0.03), 28A (0.13), 22 (1.09) |

### 1.30 Catat pengembalian dana

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 77360 | 30 / Detail belanja | ANG-8, CAT-5 | 30A, 30C, 14F (2.12) | 31 (1.31), 13 (1.06), 30A |
| 77419 | 30A / Formulir kosong | ANG-8 | 30, 30B, 30E, 30F | 30, 30D |
| 77457 | 30B / Isi jumlah | ANG-8, CAT-13 | keadaan saja | 30A, 30C |
| 77516 | 30C / Formulir terisi | ANG-8 | 30B, 30D | 30, 30D, 30E |
| 77554 | 30D / Pilih tanggal | ANG-8, TGL-1 | 30A, 30C, 31B (1.31), 32 (1.32), 32A (1.32), 33B (1.33), 33C (1.33) | 30C |
| 77659 | 30E / Tersimpan | ANG-8 | 30C, 31 (1.31), 31A (1.31), 31C (1.31), 31F (1.31), 32 (1.32), 32A (1.32), 32C (1.32), 32D (1.32) | 31 (1.31), 31A (1.31), 13 (1.06), 30A |
| 77736 | 30F / Dompet arsip jadi aktif | ANG-8, CAT-7 | keadaan saja | 31 (1.31), 31A (1.31), 13 (1.06), 30A |

### 1.31 Pengembalian dana di Transaksi

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 77815 | 31 / Transaksi | ANG-8 | 30 (1.30), 30E (1.30), 30F (1.30), 31D, 31E, 31G, 32B (1.32), 32E (1.32), 33 (1.33), 33D (1.33) | 03B (0.12), 31A, 12 (1.05), 30E (1.30) |
| 77876 | 31A / Detail pengembalian dana | ANG-8, CAT-6 | 46B (0.28), 30E (1.30), 30F (1.30), 31, 31B, 31C, 31E, 32B (1.32), 33D (1.33), 11C (2.09) | 30E (1.30), 31B |
| 77916 | 31B / Ubah pengembalian dana | ANG-8 | 31A, 31C | 31A, 30D (1.30) |
| 77954 | 31C / Hapus pengembalian dana | ANG-8, CAT-6 | keadaan saja | 30E (1.30), 31B, 31A, 31D |
| 78005 | 31D / Tempat sampah | ANG-8, CAT-6 | 31C | 31 |
| 78037 | 31E / Hasil kategori Hiburan | ANG-8, CAT-5 | keadaan saja | 11 (1.05), 31A, 12 (1.05), 31 |
| 78090 | 31F / Hapus belanja dan dana kembali | ANG-8, CAT-6 | keadaan saja | 30E (1.30), 13 (1.06), 31G |
| 78158 | 31G / Tempat sampah, belanja dan dana kembali | ANG-8, CAT-6 | 31F | 31 |

### 1.32 Pengembalian dana yang ditolak

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 78191 | 32 / Lebih dari sisa belanja | ANG-8 | keadaan saja | 30E (1.30), 30D (1.30) |
| 78232 | 32A / Jumlah nol | ANG-8 | keadaan saja | 30E (1.30), 30D (1.30) |
| 78273 | 32B / Semua sudah kembali | ANG-8 | keadaan saja | 31 (1.31), 31A (1.31), 13 (1.06) |
| 78352 | 32C / Belanja lebih kecil dari yang kembali | ANG-8, CAT-5, CAT-13 | keadaan saja | 30E (1.30) |
| 78415 | 32D / Tanggal belanja sesudah dana kembali | ANG-8, CAT-5, CAT-13 | keadaan saja | 30E (1.30) |
| 78476 | 32E / Pemulihan ditolak | ANG-8, CAT-6 | keadaan saja | 31 (1.31) |

### 1.33 Pengembalian dana untuk belanja yang dibagi

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 78514 | 33 / Detail belanja yang dibagi | ANG-8, R-4.1 | 33A | 31 (1.31), 13AA (1.20), 33A |
| 78557 | 33A / Pilih bagian | ANG-8, R-4.1 | 33, 33B, 33C, 33D | 33, 33B |
| 78591 | 33B / Jumlah untuk Rumah | ANG-8, R-4.1 | 33A | 33A, 30D (1.30), 33D |
| 78629 | 33C / Lebih dari bagiannya | ANG-8, R-4.1 | keadaan saja | 33A, 30D (1.30) |
| 78670 | 33D / Tersimpan untuk Rumah | ANG-8, R-4.1 | 33B, 33E, 33F, 33H | 31 (1.31), 31A (1.31), 13AA (1.20), 33A |
| 78731 | 33E / Bagian lebih kecil dari yang kembali | ANG-8, R-4.1 | keadaan saja | 33D, 13AI (1.20) |
| 78786 | 33F / Hapus bagian yang punya dana kembali | ANG-8, R-4.1 | keadaan saja | 33D, 13AI (1.20) |
| 80666 | 33G / Bagi belanja, bagian lebih kecil dari yang kembali | ANG-8, R-4.1 | keadaan saja | 13 (1.06), 13AI (1.20) |
| 80721 | 33H / Ganti kategori bagian yang punya dana kembali | ANG-8, R-4.1 | keadaan saja | 33D, 13AI (1.20) |

### 2.09 Anggaran tanpa tagihan

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 78843 | 11 / Anggaran | ANG-1, ANG-4, UMUM-3 | 46 (0.28), 12D (2.10), 12E (2.10), 12F (2.10), 12G (2.10), 13 (2.11), 13A (2.11), 14 (2.12) | 03 (2.01), 01C (2.05) |
| 78935 | 11A / Kategori diarsipkan | ANG-1, CAT-7 | keadaan saja | 03 (2.01), 01C (2.05) |
| 79028 | 11B / Hanya dana kembali | ANG-8 | 11C | 11C |
| 79093 | 11C / Belanja Harian, hanya dana kembali | ANG-8, ANG-1 | 11B | 11B, 31A (1.31), 13 (2.11) |
| 79131 | 11D / Tidak ada kategori yang cukup | ANG-10, ANG-4 | 11E | 11E |
| 79222 | 11E / Makan & Minum, tidak bisa ditutup | ANG-10, ANG-4 | 11D | 11D, 12 (1.05), 13 (2.11) |
| 79267 | 11F / Total melebihi batas | ANG-1, ANG-4, AKSES-1 | keadaan saja | tidak ada |
| 79341 | 11G / Batas Rp 0 lalu ada belanja | ANG-10, ANG-4 | keadaan saja | tidak ada |
| 79419 | 11H / Periode yang sudah lewat | ANG-7, ANG-12 | 11I | 11I |
| 79507 | 11I / Kategori di periode yang sudah lewat | ANG-7, ANG-12 | 11H | 11H, 12 (1.05) |
| 80574 | 11J / Anggaran, sesudah dua kali pindah batas | ANG-10, ANG-4 | keadaan saja | 03 (2.01) |

### 2.10 Peringatan di aplikasi

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 79544 | 12 / Hiburan 80% | ANG-2, ANG-4 | keadaan saja | 46 (0.28), 12D, 24 (1.01) |
| 79610 | 12A / Hiburan 100% | ANG-2, ANG-4 | keadaan saja | 46 (0.28), 12D, 24 (1.01) |
| 79676 | 12B / Makan & Minum lewat dua batas | ANG-3, ANG-4 | keadaan saja | 46 (0.28), 12E, 24 (1.01) |
| 79742 | 12C / Dua kategori sekaligus | ANG-2, R-4.1 | keadaan saja | 46 (0.28), 12D, 12C (1.17) |
| 79798 | 12D / Hiburan, sesudah 80% | ANG-2 | 12, 12A, 12C | 11 (2.09), 11 (1.05) |
| 79844 | 12E / Makan & Minum, 80% terlewati | ANG-3 | 12B | 11 (2.09), 11 (1.05) |
| 79891 | 12F / Transportasi, batas dipindah | ANG-11 | 12G | 11 (2.09), 11 (1.05) |
| 79938 | 12G / Batas diturunkan di bawah pemakaian | ANG-11, ANG-2 | keadaan saja | 12F, 11 (2.09), 01C (2.05) |

### 2.11 Hapus batas

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 80045 | 13 / Ubah batas | ANG-12, ANG-1 | 11C (2.09), 11E (2.09), 13A | 11 (2.09), 13A |
| 80093 | 13A / Yakin hapus batas | ANG-12, ANG-1 | 13 | 11 (2.09), 13, 13B |
| 80154 | 13B / Batas dihapus | ANG-12 | 13A | tidak ada |
| 80226 | 13C / Batas terakhir dihapus | ANG-12, UMUM-3 | keadaan saja | 01B (2.01) |

### 2.12 Anggaran, teks 200%

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 80300 | 14 / Anggaran, teks 200% | ANG-1, AKSES-3 | 14A, 14B, 14C, 14D, 14G | 11 (2.09), 14D, 14B |
| 80364 | 14A / Makan & Minum, teks 200% | ANG-1, AKSES-3 | 14E | 14, 12 (1.05), 14B |
| 80400 | 14B / Tambah batas, teks 200% | ANG-1, AKSES-3 | 14, 14A, 14C, 14G | 14, 14C |
| 80428 | 14C / Salin batas, teks 200% | ANG-7, AKSES-3 | 14B | 14B, 14 |
| 80463 | 14D / Pindah batas, teks 200% | ANG-10, AKSES-3 | 14 | 14 |
| 80506 | 14E / Peringatan, teks 200% | ANG-2, AKSES-3 | keadaan saja | 46 (0.28), 14A, 12C (1.17) |
| 80533 | 14F / Pengembalian dana, teks 200% | ANG-8, AKSES-3 | keadaan saja | 30 (1.30) |
| 80776 | 14G / Anggaran, dua kali pindah batas, teks 200% | ANG-10, AKSES-3 | keadaan saja | 14, 14B |

## 4 layar lama yang diubah

| Node | Layar | Yang berubah |
| --- | --- | --- |
| 2507 | 10 / persetujuan sinkronisasi | Data yang dikirim dan data yang tidak bisa dibaca server kini menyebut batas anggaran, awal bulan, dan pengembalian dana. Bagian "Tetap terlihat oleh server" punya satu baris baru tentang pemakaian anggaran dan pengembalian dana |
| 71636 | 10Z / persetujuan, teks 200% | Sama dengan layar 10 |
| 2411 | 06 / Awal bulan · TGL-5 | Judul halaman dan nama layar berubah dari "Awal periode" |
| 28223 | 22A / Diarsipkan | "Tidak muncul di anggaran" diganti dengan aturan yang benar: batas tetap terlihat sampai periode ini selesai |

## Gambar

| Gambar | Layar |
| --- | --- |
| 1-catat-pengembalian-dana-1 | 30, 30A, 30B, 30C |
| 1-catat-pengembalian-dana-2 | 30D, 30E, 30F |
| 2-pengembalian-dana-di-transaksi-1 | 31, 31A, 31B, 31C |
| 2-pengembalian-dana-di-transaksi-2 | 31D, 31E, 31F, 31G |
| 3-pengembalian-dana-ditolak-1 | 32, 32A, 32B |
| 3-pengembalian-dana-ditolak-2 | 32C, 32D, 32E |
| 4-belanja-yang-dibagi-1 | 33, 33A, 33B, 33C |
| 4-belanja-yang-dibagi-2 | 33D, 33E, 33F, 33G, 33H |
| 5-peringatan-di-aplikasi-1 | 12, 12A, 12B, 12C |
| 5-peringatan-di-aplikasi-2 | 12G, 12D, 12E, 12F |
| 6-data-perlu-dipilih-1 | 40, 40A, 41, 41A |
| 6-data-perlu-dipilih-2 | 41B, 41C, 42, 42A |
| 6-data-perlu-dipilih-3 | 43, 44, 44A, 44D |
| 6-data-perlu-dipilih-4 | 44B, 44C, 45, 45A |
| 6-data-perlu-dipilih-5 | 45B, 45C, 40Z, 41Z |
| 7-anggaran-tanpa-tagihan-1 | 11, 11A, 11B, 11C |
| 7-anggaran-tanpa-tagihan-2 | 11D, 11E, 11F, 11G |
| 7-anggaran-tanpa-tagihan-3 | 11H, 11I, 11J |
| 8-beranda-dan-pengaturan | 46, 46A, 46B, 47, 47A |
| 9-persetujuan-dan-awal-bulan | 10, 10Z, 06 |
| 10-hapus-batas | 13, 13A, 13B, 13C |
| 11-teks-200-1 | 14, 14A, 14B, 14C |
| 11-teks-200-2 | 14D, 14E, 14F, 14G |
| 12-kategori-diarsipkan | 22A |
| 13-batas-yang-terhubung-1 | 40B, 41D, 41E, 41F |
| 13-batas-yang-terhubung-2 | 41G, 41H |
| 13-batas-yang-terhubung-3 | 41DZ, 41FZ |
| 14-dana-kembali-dua-versi | 44E, 44F, 44EZ, 44FZ |
| komponen-baru-terang | 15 komponen dari 29 Desember. Dua set dari 30 Desember tidak ada di gambar ini |

## Keputusan untuk 8 perbedaan

| Nomor | Perbedaan | Keputusan |
| --- | --- | --- |
| 1 | "Tidak dikirim" di halaman peringatan | Menjadi "Tidak ditampilkan" di 12E dan 12F |
| 2 | Layar peringatan lama (04 dan 05) menulis "Dikirim" | Layar lama tetap. Tahap 3 memakai 12D sampai 12F |
| 3 | Hapus batas di proposal | Proposal sudah dibetulkan. Layar 13 sampai 13C berlaku |
| 4 | Kata "bulan" dan "periode" | "bulan" untuk pengaturan dan bulan utuh. "periode" untuk rentang tanggal di halaman |
| 5 | Layar Anggaran lama dengan tagihan | Layar lama tetap untuk tahap dengan tagihan. Tahap 3 memakai 2.09 |
| 6 | "Tidak muncul di anggaran" di halaman arsip kategori | Mengikuti specs. Teks 22A sudah diganti |
| 7 | "2 catatan perlu dipilih" di layar lama 11B (0.05) | 40 memakai "2 data perlu dipilih". Layar lama tetap |
| 8 | Tautan "Ubah batas" dari 11C dan 11E | Menuju 13 |

## Aturan untuk pilihan beberapa batas

- Komponen: "Sinkron/Pilihan beberapa batas" dan "Teks 200%/Pilihan beberapa batas". Setiap kategori adalah satu baris, jadi tiga kategori berarti tiga baris. Versi tiga kategori belum digambar.
- Setiap baris memuat jumlah akhir, HP asal, dan jamnya. Dalam satu pilihan, HP dan jam setiap baris bisa berbeda.
- Saat dibuka, pilihan yang sedang dipakai sudah terpilih. Tombol di bawah mengikuti pilihan itu. "HP lain" cukup jika hanya ada dua HP. Dengan tiga HP atau lebih, pakai nama HP.
- Jumlah di pilihan 3 dan 4 pada 41F adalah contoh tampilan, bukan angka dari skenario.

## Belum diuji

Layar belum dicoba di HP asli, emulator, atau dengan pembaca layar. 33G, 33H, 12E, 12F, dan 22A belum digambar dengan teks 200%.
