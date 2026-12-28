# Kriteria terima tahap 1: Catat uang

Tahap 1 selesai bila semua uji di bawah lulus di satu HP dengan data contoh. Aturan rinci untuk developer ada di change OpenSpec `add-money-records` di folder kode.

Sumber: `PRD.md` bagian 2.1, 2.5, 3, dan 4.2 sampai 4.4, `KEPUTUSAN.md` sampai nomor 100, dan desain.

## 1. Lingkup

**Masuk tahap 1:** dompet, uang masuk dan keluar, transfer beserta biayanya, koreksi saldo, kategori, favorit, bagi kategori, daftar dan pencarian transaksi, ubah dan hapus, tempat sampah, Beranda, perkenalan awal, dan Pengaturan.

**Di luar tahap 1:**

| Bagian | Tahap |
|---|---|
| Akun, masuk, cadangan, dan sinkronisasi | 2 |
| Anggaran, uang kembali (ANG-8), dan awal bulan | 3 |
| Tagihan, kategori dari tagihan, jatuh tempo, baris minggu di Beranda, dan transaksi rutin | 4 |
| Kekayaan, target, utang, dan investasi | 5 |
| Laporan | 6 |
| Impor transaksi | 7 |
| Foto struk dan AI | 8 |
| Dompet bersama | 9 |
| Kunci aplikasi, ekspor, dan hapus data | Belum punya tahap di PRD bagian 3. Tahap 10 hanya memeriksanya |

## 2. Cara membaca

- Nomor layar, misalnya 2863, adalah nomor di prototype. Buka dengan `prototype-html/index.html#s2863`.
- **Uji HP**: harus dicoba di HP sungguhan.
- Nomor 40824 ke atas belum ada di prototype HTML. Buka `figcraft/fitur-1-3.figcraft`. Daftarnya ada di `figcraft/tahap-1/LAYAR-TAHAP-1.md`.
- **Nomor** di judul atau kolom uji, misalnya (nomor 60), adalah nomor keputusan owner. Bagian 12 memuat semua pasangannya.
- **(U-n)**: teksnya masih usulan. Lihat bagian 11.
- Layar menulis uang dengan spasi, misalnya "Rp 18.000". Minus ditulis "−Rp 18.000".
- Semua uji memakai "hari ini" 21 Desember 2026. Bila tanggal HP berbeda, sesuaikan nama harinya.

## 3. Cerita utama

Mulai dari aplikasi baru, lalu jalankan berurutan. Masuk dan Keluar baru tampil sesudah ada catatan pertama. Bila satu angka salah, tahap 1 belum lulus.

| No. | Langkah | Tunai | Rekening Utama | Saldo pribadi | Masuk | Keluar |
|---|---|---|---|---|---|---|
| 1 | Perkenalan: buat "Tunai" dengan saldo awal Rp 100.000 | Rp 100.000 | belum ada | Rp 100.000 | belum tampil | belum tampil |
| 2 | Tambah dompet "Rekening Utama", Rekening bank, Rp 1.000.000 | Rp 100.000 | Rp 1.000.000 | Rp 1.100.000 | belum tampil | belum tampil |
| 3 | Catat keluar "Makan" Rp 25.500 dari Tunai, Makan & Minum | Rp 74.500 | Rp 1.000.000 | Rp 1.074.500 | Rp 0 | Rp 25.500 |
| 4 | Catat masuk "Gaji" Rp 5.000.000 ke Rekening Utama, kategori Gaji | Rp 74.500 | Rp 6.000.000 | Rp 6.074.500 | Rp 5.000.000 | Rp 25.500 |
| 5 | Transfer "Tarik tunai" Rp 50.000 dari Rekening Utama ke Tunai, biaya Rp 2.500 | Rp 124.500 | Rp 5.947.500 | Rp 6.072.000 | Rp 5.000.000 | Rp 28.000 |
| 6 | Catat keluar "Belanja dapur" Rp 100.000 dari Tunai, bagi Makan & Minum Rp 70.000 dan Rumah Rp 30.000 | Rp 24.500 | Rp 5.947.500 | Rp 5.972.000 | Rp 5.000.000 | Rp 128.000 |
| 7 | Ubah "Makan" menjadi Rp 20.000 | Rp 30.000 | Rp 5.947.500 | Rp 5.977.500 | Rp 5.000.000 | Rp 122.500 |
| 8 | Hapus "Belanja dapur" | Rp 130.000 | Rp 5.947.500 | Rp 6.077.500 | Rp 5.000.000 | Rp 22.500 |
| 9 | Pulihkan "Belanja dapur" | Rp 30.000 | Rp 5.947.500 | Rp 5.977.500 | Rp 5.000.000 | Rp 122.500 |
| 10 | Sesuaikan saldo Tunai menjadi Rp 25.000 | Rp 25.000 | Rp 5.947.500 | Rp 5.972.500 | Rp 5.000.000 | Rp 122.500 |
| 11 | Catat keluar "Parkir" Rp 5.000 dari Tunai pada 19 Des, Transportasi. Pilih "Majukan saldo awal ke 19 Des" | Rp 25.000 | Rp 5.947.500 | Rp 5.972.500 | Rp 5.000.000 | Rp 127.500 |
| 12 | Tambah dompet "Dompet lama" Rp 0, lalu arsipkan | Rp 25.000 | Rp 5.947.500 | Rp 5.972.500 | Rp 5.000.000 | Rp 127.500 |

Sesudah langkah 12, saldo awal Tunai adalah Rp 105.000 pada 19 Des, dan Dompet menampilkan "2 dompet". Di Transaksi, jumlah "Hari ini" adalah −Rp 122.500 dan jumlah 19 Des adalah −Rp 5.000. Tutup aplikasi lalu buka lagi: semua angka tetap sama.

## 4. Kriteria mencatat uang

### CAT-1 Saldo dihitung dari catatan
Layar 3406, 3433, 3340, dan 3381.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 1a | Buat dompet Rp 100.000, catat keluar Rp 25.500 | Saldo tepat Rp 74.500 |
| 1b | Ketuk angka saldo di halaman dompet | "Saldo sekarang" Rp 74.500, "Saldo awal, 21 Des" Rp 100.000, "Keluar" −Rp 25.500, dan catatannya |
| 1c | Dompet Rp 10.000, catat keluar Rp 25.500 | Tersimpan, saldo −Rp 15.500 |
| 1d | Buat dompet tanpa mengisi saldo | Tersimpan dengan Rp 0 |
| 1e | Buat dompet tanpa nama | Ditolak, pesan di kolom Nama (U-1), isian lain tetap |
| 1f | Buat tiga dompet, lalu buka Dompet | "3 dompet", urut sesuai pembuatan, lengkap dengan jenis dan saldo |

### CAT-2 Isian salah ditolak, isian lain tetap ada
Layar 3003, 13490, dan 13877.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 2a | Buka Pengeluaran baru, ketuk Simpan | "Isi nominal di atas nol", "Isi nama dulu, misalnya Kopi", dan "Wajib dipilih" muncul bersamaan. Tidak ada catatan baru |
| 2b | Isi "Kopi" dan Makan & Minum, nominal Rp 0, ketuk Simpan | Hanya pesan nominal. Nama, kategori, dompet, dan tanggal tetap |
| 2c | Isi nominal Rp 18.000 setelah 2b | Pesan hilang dan catatan bisa disimpan |
| 2d | Di Ubah transaksi, ubah Nominal menjadi Rp 0, ketuk Simpan perubahan | Ditolak dengan pesan nominal. Catatan lama tidak berubah. Huruf tidak bisa dimasukkan, karena Nominal hanya punya tombol angka |
| 2e | Ketuk 1, 8, 000, lalu tombol hapus | "Rp 18.000", lalu "Rp 1.800" |
| 2f | Isi Rp 999.999.999.999, lalu ketuk 9 | Nominal tidak berubah dan tetap satu baris |
| 2g | Buat penyimpanan gagal di tes, ketuk Simpan | "Belum tersimpan" dan "Isianmu masih ada.", dengan "Coba lagi" dan "Kembali ke catatan" (57412). Saldo tidak berubah |
| 2h | Cari cara mengetik sen di semua isian uang | Tidak ada tombol koma. Hanya rupiah bulat yang bisa diisi (nomor 71) |

### CAT-3 Transfer bukan uang masuk atau keluar
Layar 2967, 12097, 13785, 41799, 41891, dan 42167.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 3a | A Rp 1.000.000, B Rp 200.000. Transfer Rp 50.000 dari A ke B | A Rp 950.000, B Rp 250.000. Saldo pribadi, Masuk, dan Keluar di Beranda tetap |
| 3b | Dari berisi Rekening Utama. Buka Ke, ketuk Rekening Utama | Tidak bisa dipilih, dengan tulisan "Sudah dipakai di Dari". Isian tetap |
| 3c | Buka Transfer saat hanya ada satu dompet | "Transfer perlu dua dompet" dan "Tambah satu dompet dulu.". Tidak ada transfer yang tersimpan |
| 3d | Buka halaman dompet A dan B | Transfer ikut dihitung di Masuk dan Keluar dompet itu, dengan tulisan "termasuk transfer" |
| 3e | Buat transfer gagal di tengah lewat tes | Saldo A dan B tetap |
| 3f | Dari Tunai, Ke Rekening Utama. Ketuk Tukar Dari dan Ke | Dari Rekening Utama, Ke Tunai. Nominal, nama, tanggal, dan biaya tetap (nomor 90) |

### CAT-4 Hanya biaya transfer yang menjadi pengeluaran
Layar 13785, 45187 sampai 45463, dan 47525.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 4a | A Rp 1.000.000, B Rp 200.000. Transfer Rp 50.000 dengan biaya Rp 2.500 | Sebelum simpan terlihat "Total berkurang Rp 52.500". Sesudahnya A Rp 947.500, B Rp 250.000, Keluar bertambah Rp 2.500 |
| 4b | Buka Transaksi | Dua baris: transfer Rp 50.000 tanpa minus dan "Biaya transfer" −Rp 2.500 |
| 4c | Saring kategori Biaya admin | "Biaya transfer" muncul, transfernya tidak |
| 4d | Biarkan biaya "Tidak ada" | Tidak ada catatan biaya |
| 4e | Ketuk baris "Biaya transfer" di Transaksi | Detail transfernya terbuka dengan biaya Rp 2.500. Biaya tidak punya tombol ubah atau hapus sendiri (nomor 61) |
| 4f | Dari hasil 4a, ubah biaya menjadi Rp 5.000. Lalu buka lagi dan ketuk "Hapus biaya" | A Rp 945.000, lalu A Rp 950.000 dan baris "Biaya transfer" hilang |
| 4g | Ganti nama Biaya admin menjadi "Biaya bank" dan arsipkan. Lalu transfer dengan biaya Rp 2.500 | Tersimpan, dan biayanya berkategori Biaya bank (nomor 70) |

### CAT-5 Semua angka mengikuti perubahan
Layar 3267 dan 3242. Pengeluaran dan pemasukan 48341 sampai 49399, transfer 49977 sampai 50795, yang dibagi 51396 sampai 51805.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 5a | Tunai Rp 82.000 setelah "Kopi" Rp 18.000. Ubah menjadi Rp 20.000 | Tunai Rp 80.000, Keluar dan jumlah harian bertambah Rp 2.000 |
| 5b | Pindahkan "Kopi" Rp 18.000 dari Tunai ke Dompet digital Rp 100.000 | Tunai Rp 100.000, Dompet digital Rp 82.000 |
| 5c | Ubah tanggal 1 Des menjadi 30 Nov | Pindah ke November. Keluar Desember berkurang, saldo tetap. Bila saldo awal dompet sesudah 30 Nov, muncul pertanyaan seperti S-3 |
| 5d | Ubah kategori menjadi Hiburan | Muncul di saringan Hiburan, hilang dari yang lama |
| 5e | Ubah transfer Rp 50.000 menjadi Rp 60.000 | A turun Rp 10.000 lagi, B naik Rp 10.000 lagi |
| 5f | Ubah saldo awal Rp 1.500.000 menjadi Rp 1.600.000 | Saldo dompet dan Saldo pribadi naik Rp 100.000 |
| 5g | Ubah isian, kembali tanpa menyimpan, lalu pilih Buang | "Buang isian ini?" muncul dulu (nomor 94). Tidak ada yang berubah |
| 5i | Buka Ubah transaksi, lalu kembali tanpa mengubah apa pun | Langsung tertutup, tanpa pertanyaan (nomor 94) |
| 5j | Catatan bertanggal sesudah hari ini karena zona waktu HP mundur. Ubah nominalnya | Tersimpan dengan tanggal yang sama. Tanggal baru sesudah hari ini tetap tidak bisa dipilih (nomor 95) |
| 5h | Buka Ubah transaksi untuk pengeluaran, pemasukan, dan transfer | Tidak ada pilihan untuk mengganti jenis (nomor 71) |

Bagian anggaran dari CAT-5 diuji di tahap 3.

### CAT-6 Hapus dan pulihkan
Layar 3298, 3318, 5809, 47696 sampai 47900, dan 47968.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 6a | Ketuk hapus di "Kopi" Rp 18.000 | "Hapus Kopi?" dan "Rp 18.000 kembali ke saldo Tunai. Bisa dipulihkan selama 30 hari." |
| 6b | Ketuk Batal | Tidak ada yang berubah |
| 6c | Ketuk Hapus | Tempat sampah terbuka dengan "Sisa 30 hari". Saldo naik Rp 18.000 dan catatan hilang dari Transaksi dan Beranda |
| 6d | Ketuk Pulihkan | Semua angka sama dengan sebelum dihapus, dan halaman Transaksi terbuka |
| 6e | Hapus pada 21, 18, dan 14 Des, lihat pada 21 Des | Sisa 30, 27, dan 23 hari |
| 6f | Majukan 30 hari di tes, buka aplikasi | Catatan hilang permanen dan saldo tetap |
| 6g | Dari hasil 4a, hapus transfernya, lalu pulihkan | Rp 1.000.000, Rp 200.000, dan Keluar turun Rp 2.500. Tempat sampah berisi satu baris. Sesudah dipulihkan: A Rp 947.500, B Rp 250.000, dan biayanya kembali (nomor 61) |

### CAT-7 Kategori
Layar 3506, 3533, dan 6025. Tambah dan ganti nama 53410 sampai 54343, arsip 54427 sampai 54812.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 7a | Buka aplikasi baru, lihat Kategori | Pengeluaran "9 aktif": Makan & Minum, Belanja Harian, Transportasi, Hiburan, Rumah, Kesehatan, Pendidikan, Biaya admin, Lainnya. Pemasukan "4 aktif": Gaji, Bonus, Hadiah, Lainnya |
| 7b | Arsipkan Belanja Harian yang pernah dipakai | Ada pertanyaan dulu. Lalu hilang dari pilihan, tetapi transaksi lama tetap menampilkan namanya |
| 7c | Buka Diarsipkan, aktifkan lagi | "Belanja Harian aktif lagi" dan bisa dipilih lagi |
| 7d | Tambah "Olahraga" di Pengeluaran | "10 aktif", muncul di pilihan pengeluaran, tidak di pemasukan. Ikon dipilih dari kumpulan yang tersedia |
| 7e | Ganti nama Hiburan menjadi Hobi | Pilihan dan catatan lama menampilkan Hobi, jumlah kategori tetap (nomor 63) |
| 7f | Simpan kategori tanpa nama | Ditolak: "Isi nama kategori dulu, misalnya Olahraga" |
| 7g | Cari "Olahraga" sebelum dibuat | "Tidak ada hasil" dan tombol "Hapus pencarian" |
| 7h | Tambah " hiburan " di Pengeluaran | Ditolak: "Kategori Hiburan sudah ada. Pakai nama lain." (nomor 70) |
| 7i | Arsipkan Hiburan, lalu tambah "Hiburan" lagi di Pengeluaran | Ditolak dengan pesan yang sama |
| 7j | Tambah "Hiburan" di Pemasukan | Tersimpan, karena jenisnya berbeda |
| 7k | Arsipkan Bonus, Hadiah, dan Lainnya di Pemasukan, lalu arsipkan Gaji | Gaji ditolak dengan penjelasan (U-23) dan tetap aktif |
| 7l | Ganti nama "Hiburan" menjadi "HIBURAN" | Tersimpan, karena ini kategorinya sendiri |
| 7m | Arsipkan Biaya admin | Boleh. Transfer dengan biaya tetap bisa disimpan, seperti 4g |

### CAT-8 Dua ketukan cepat, satu catatan. Uji HP
Layar 3553.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 8a | Tunai Rp 100.000. Ketuk Simpan dua kali cepat untuk Rp 18.000 | Satu catatan, saldo Rp 82.000 |
| 8b | Sesudah "Catatan tersimpan", tekan tombol kembali HP | Beranda terbuka. Isian lama tidak muncul lagi |
| 8c | Ketuk dua kali cepat pada simpan transfer, penyesuaian, dompet baru, Lewati, dan Pulihkan | Masing-masing hanya terjadi sekali |

### CAT-9 Tanpa internet. Uji HP

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 9a | Mode pesawat: catat Rp 25.500 dari Rp 100.000, ubah menjadi Rp 20.000, hapus, pulihkan | Rp 74.500, Rp 80.000, Rp 100.000, Rp 80.000. Tidak ada pesan jaringan |
| 9b | Tutup aplikasi segera sesudah "Catatan tersimpan", buka lagi | Catatan ada satu kali |
| 9c | Matikan mode pesawat | Tidak ada catatan yang hilang atau ganda |

Bagian sinkronisasi dari CAT-9 diuji di tahap 2.

### CAT-10 Kartu kredit
Layar 58330 untuk membuat kartu, 58379 untuk melihatnya, dan 2967 untuk membayar.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 10a | Kartu terutang Rp 500.000. Belanja Rp 100.000 dengan kartu | Terutang Rp 600.000, Keluar bertambah Rp 100.000 |
| 10b | Transfer Rp 600.000 dari Rekening Utama Rp 1.000.000 ke kartu | Terutang Rp 0, Rekening Utama Rp 400.000, Keluar tetap |
| 10c | Tiga dompet berjumlah Rp 28.400.000. Tambah kartu dengan "Saldo awal terutang" Rp 500.000, lalu belanja Rp 100.000 dengan kartu | "Terutang Rp 500.000", lalu "Terutang Rp 600.000". Saldo pribadi tetap Rp 28.400.000 (nomor 59) |
| 10d | Kartu terutang Rp 500.000. Transfer Rp 550.000 ke kartu | Tersimpan, dan kartu menunjukkan kelebihan Rp 50.000 (U-27) |
| 10e | Dari 10d, buka Sesuaikan saldo | "Lebih bayar tercatat" Rp 50.000 tanpa tanda minus. Detail penyesuaiannya memakai kata yang sama (nomor 99) |
| 10f | Naikkan utang kartu Rp 50.000 lewat Sesuaikan saldo, lalu buka catatannya | Detail menulis "Rp 50.000" tanpa tanda dan "Utang naik". Di Transaksi barisnya tetap "−Rp 50.000" (nomor 100) |

### CAT-11 Nama wajib
Layar 11634.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 11a | Ketik "Kopi susu" | Hanya nama yang berubah |
| 11b | Isi tiga spasi, ketuk Simpan. Ulangi di Pemasukan dan Transfer | Ditolak: "Isi nama dulu, misalnya Kopi". Contohnya "Gaji" di Pemasukan dan "Tarik tunai" di Transfer |
| 11c | Isi "Belanja bulanan keluarga di Pasar Minggu dan Depok" (50 huruf) | Tersimpan lengkap |
| 11d | Isi "Belanja bulanan keluarga di Pasar Minggu dan Blok M" (51 huruf) | Ditolak dengan pesan (U-22). Tulisannya tetap ada dan tidak dipotong |
| 11e | Ulangi 11c dan 11d untuk nama dompet, kategori, dan favorit | Hasilnya sama. Spasi di tepi tidak dihitung |

### CAT-12 Ganti jenis dari judul
Layar 11760, 11943, dan 12097.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 12a | Ketuk judul | Pengeluaran, Pemasukan, dan Transfer, masing-masing dengan ikon. Jenis sekarang ditandai |
| 12b | Isi Rp 18.000, "Kopi", 19 Des, lalu pilih Pemasukan | Nominal, nama, dan tanggal tetap. Kategori kosong karena daftarnya berbeda |
| 12c | Pilih Transfer | Ada Biaya transfer, Dari, dan Ke. Tidak ada kategori |

### CAT-13 Kategori wajib
Layar 24663, 30043, dan 25575.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| 13a | Isi Rp 5.000.000 dan "Gaji" di Pemasukan, ketuk Simpan tanpa kategori | "Wajib dipilih". Nominal dan nama tetap |
| 13b | Pilih satu kategori | Kembali ke isian yang sama, hanya kategori yang terisi |
| 13c | Buka pilihan lalu tutup | Kategori tidak berubah |

### Dompet terpilih dan halaman hasil (nomor 65 dan 66)
Layar 40824, 41118, 41526, 3113, dan 57875. Halaman hasil pemasukan 61845 dan transfer 61902.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| H-1 | Simpan pengeluaran "Kopi" Rp 18.000 | "Catatan tersimpan", nominal, nama, tanggal, dompet, dan kategori |
| H-2 | Simpan pemasukan "Gaji" Rp 5.000.000 | Halaman yang sama dengan "Pemasukan", dompet, dan kategori |
| H-3 | Simpan transfer Rp 50.000 dengan biaya Rp 2.500 | Halaman yang sama dengan Dari, Ke, dan biaya. Tidak ada kategori |
| H-4 | Catat pengeluaran dari Tunai dan pemasukan ke Rekening Utama. Buka lagi kedua isian | Pengeluaran memilih Tunai, Pemasukan memilih Rekening Utama |
| H-5 | Buka Pengeluaran saat belum ada catatan pengeluaran | Dompet pertama di daftar yang terpilih |
| H-6 | Buka Rekening Utama, lalu ketuk Catat transaksi di sana | Rekening Utama terpilih untuk ketiga jenis catatan (nomor 96) |

### Tanggal dan saldo awal (nomor 57 dan 60)
Layar 43175 sampai 44375, 57524 sampai 57818.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| S-1 | Pada 21 Des, buka pilihan tanggal | 21 Des bisa dipilih, 22 Des dan sesudahnya tidak. Ada "Pilih hari ini atau hari sebelumnya." |
| S-2 | Ulangi S-1 di Pemasukan, Transfer, dan Ubah transaksi | Hasilnya sama |
| S-3 | Dompet Rp 100.000 dengan saldo awal 21 Des. Catat keluar Rp 25.500 pada 19 Des, ketuk Simpan | "Sebelum saldo awal" dengan "Majukan saldo awal ke 19 Des" dan "Ganti tanggal catatan". Belum ada yang tersimpan |
| S-4 | Dari S-3, pilih majukan | Saldo awal Rp 125.500 pada 19 Des. Saldo tetap Rp 100.000 |
| S-5 | Dari S-3, pilih ganti tanggal | Pilihan tanggal terbuka, isian lain tetap |
| S-6 | Seperti S-3, tetapi pemasukan Rp 50.000 | Saldo awal Rp 50.000 pada 19 Des. Saldo tetap Rp 100.000 |
| S-7 | Rekening Utama Rp 1.000.000 dan Tunai Rp 200.000, saldo awal 21 Des. Transfer Rp 50.000 dengan biaya Rp 2.500 pada 19 Des, lalu majukan | Saldo awal Rp 1.052.500 dan Rp 150.000. Saldo tetap Rp 1.000.000 dan Rp 200.000 (U-28) |
| S-8 | Kartu terutang Rp 500.000 dengan saldo awal 21 Des. Belanja Rp 100.000 pada 19 Des, lalu majukan | Saldo awal terutang Rp 400.000. Kartu tetap "Terutang Rp 500.000" |
| S-9 | Catat pada tanggal yang sama dengan saldo awal | Tidak ada pertanyaan. Saldo berubah seperti biasa |

### Aturan dompet (nomor 58 dan 69)
Layar 58100 sampai 58890.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| W-1 | Sudah ada "BCA". Tambah dompet " bca " | Ditolak dengan pesan (U-20) |
| W-2 | Ganti nama "BCA" menjadi "Bca" | Tersimpan, karena ini dompetnya sendiri |
| W-3 | Arsipkan "BCA", lalu tambah "BCA" lagi | Ditolak dengan pesan yang sama |
| W-4 | Ubah GoPay dari Rekening bank ke Dompet digital | Tersimpan, saldo tetap |
| W-5 | Coba ubah Tunai menjadi Kartu kredit, dan kartu menjadi dompet biasa | Tidak bisa dipilih |
| W-6 | Di Ubah dompet, ganti tanggal saldo awal dari 21 Des ke 1 Des | Tersimpan, saldo tetap |
| W-7 | Ketuk saldo dompet | Rincian hitungannya terbuka, seperti 1b. Baris "Penyesuaian" muncul hanya bila dompet punya penyesuaian (nomor 75) |
| W-8 | Sesudah Lewati, catat keluar Rp 25.500. Lalu isi saldo awal Tunai Rp 100.000 | Saldo Rp 74.500 (nomor 54) |
| W-9 | Arsipkan "Uang harian" yang bersaldo Rp 0 dan punya catatan lama "Kopi" | "Arsipkan Uang harian?", lalu hilang dari daftar dan pilihan. "Kopi" tetap ada dengan nama dompetnya |
| W-10 | Buka Diarsipkan, aktifkan lagi | Kembali ke daftar dan bisa dipilih |
| W-11 | Arsipkan Tunai bersaldo Rp 1.450.000 | "Tunai masih punya saldo" dengan "Pindahkan lewat transfer" dan "Sesuaikan saldo". Tunai tetap di daftar |
| W-12 | Dari W-11, pindahkan lewat transfer | Transfer terbuka dengan Rp 1.450.000 dari Tunai. Sesudah disimpan, Tunai Rp 0 dan bisa diarsipkan |
| W-13 | Dari W-11, sesuaikan saldo menjadi Rp 0 | Tunai Rp 0 dan bisa diarsipkan |
| W-14 | Arsipkan dompet bersaldo −Rp 15.500 | Ditolak dengan penjelasan (U-25) |
| W-15 | Arsipkan kartu yang terutang Rp 500.000 | Ditolak dengan penjelasan (U-26) |
| W-16 | "Uang harian" diarsipkan dengan Rp 0 dan punya catatan "Kopi" Rp 18.000. Hapus "Kopi" | "Kopi" masuk Tempat sampah. "Uang harian" kembali ke daftar dengan Rp 18.000, dan app memberi tahu (U-30) |
| W-17 | Dari W-16, pulihkan "Kopi" | "Uang harian" kembali Rp 0 dan tetap aktif sampai diarsipkan lagi |
| W-18 | Dompet bersaldo awal 1 Des, catatan pertamanya 19 Des. Ganti tanggal saldo awal ke 20 Des | Ditolak dengan batas 19 Des (U-29). Isian lain tetap |
| W-19 | Dari W-18, pilih 19 Des | Tersimpan, saldo tetap |
| W-20 | Buka detail "Penyesuaian saldo" | Ada "Sesuaikan saldo lagi" dan hapus. Tidak ada "Ubah transaksi" |
| W-21 | Hapus catatan 19 Des, pindahkan tanggal saldo awal ke 21 Des, lalu pulihkan catatan itu | Tanggal saldo awal kembali 19 Des, jumlahnya tetap, dan saldo sama seperti sebelum dihapus |

## 5. Kriteria favorit dan bagi kategori

### R-3.1 sampai R-3.3 Favorit
Layar 2863, 11442, 3084, 12325, 3113, dan 5773.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| R-3.1a | Isi Rp 18.000, Makan & Minum, Tunai, 19 Des, lalu ketuk "Kopi" | Hanya nama yang terisi |
| R-3.1b | Ubah namanya menjadi "Kopi susu", simpan | Catatan bernama Kopi susu, favorit tetap Kopi |
| R-3.2a | Catat "Kopi", lalu ubah favoritnya menjadi "Kopi pagi" | Catatan lama tetap Kopi |
| R-3.2b | Hapus favorit "Kopi" | "Hapus favorit Kopi?" muncul dulu. Catatan lama tetap Kopi |
| R-3.3a | Buat sepuluh favorit pengeluaran | Paling banyak dua baris, yang terakhir dipakai di depan, tombol terakhir "Tambah" |
| R-3.3b | Buat sepuluh favorit transfer | Paling banyak satu baris, seperti desain |
| R-3.3c | Buat Kopi di Pengeluaran, Gaji di Pemasukan, Tarik tunai di Transfer | Tiap jenis hanya menampilkan favoritnya sendiri |
| R-3.3d | Buka Favorit di aplikasi baru | "Belum ada favorit" dan tombol "Tambah favorit". Tidak ada favorit contoh |
| R-3.3e | Simpan favorit tanpa nama | Ditolak dengan pesan (U-7) |
| R-3.3f | Urutannya Kopi, Bensin, Parkir. Ketuk Parkir, simpan, lalu buka isian baru | Parkir, Kopi, Bensin (nomor 67) |
| R-3.3g | Ketuk Parkir, lalu lihat tombolnya sebelum menyimpan | Urutan tidak bergeser selama isian terbuka |
| R-3.3h | Ketik "Bensin" sendiri tanpa memilih favorit, simpan | Urutan favorit tidak berubah |
| R-3.3i | Tambah " kopi " di daftar pengeluaran, lalu di daftar pemasukan | Yang pertama ditolak (U-21), yang kedua tersimpan |

### R-4.1 dan R-4.2 Bagi kategori
Layar 3034, 3059, dan 45778 sampai 46430.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| R-4.1a | Tunai Rp 500.000. Belanja Rp 100.000: Makan & Minum Rp 70.000, Rumah Rp 30.000 | "Semua sudah dibagi". Tunai Rp 400.000, Keluar Rp 100.000, satu baris di Transaksi |
| R-4.1b | Buka pilihan kategori pemasukan | Tidak ada "Bagi ke beberapa kategori" |
| R-4.2a | Bagi Rp 60.000 dan Rp 30.000, ketuk Simpan | Ditolak: "Sisa Rp 10.000 belum dibagi" |
| R-4.2b | Bagi Rp 60.000 dan Rp 39.999 | Ditolak: "Sisa Rp 1 belum dibagi", walau persentasenya terbaca 60% dan 40% |
| R-4.2c | Bagi Rp 70.000 dan Rp 40.000 | Ditolak: "Lebih Rp 10.000 dari belanja" |
| R-4.2d | Setelah dibagi, ubah nominal menjadi Rp 120.000 | "Pembagian belum sesuai. Periksa lagi." Tidak bisa disimpan sampai diperbaiki |
| R-4.2e | Nominal masih Rp 0, ketuk "Bagi ke beberapa kategori" | "Isi nominal di atas nol". Halaman bagi tidak terbuka (nomor 68) |
| R-4.2f | Bagi Rp 100.000 hanya ke Makan & Minum, ketuk Simpan. Lalu tambah bagian dan pilih Makan & Minum lagi | Ditolak dengan penjelasan (U-24). Kategori yang sama tidak bisa dipilih dua kali |
| R-4.2g | Bagi sampai pas, ketuk Simpan di Bagi kategori | Kembali ke isian dengan "2 kategori". Catatan baru ada sesudah Simpan di isian (nomor 71) |
| R-4.2h | Isi Rp 100.000, pilih Belanja Harian, lalu buka Bagi kategori | Belanja Harian menjadi bagian pertama dengan nominal kosong. Tanpa kategori, halamannya mulai tanpa bagian (nomor 76) |
| R-4.2i | Dari dua bagian, hapus satu, lalu ketuk Simpan | Bagian itu hilang, tombol hapus tetap ada di bagian terakhir, dan Simpan ditolak dengan "Pilih minimal dua kategori" (nomor 85) |

Pemakaian bagian oleh anggaran diuji di tahap 3.

## 6. Kriteria daftar, pencarian, dan koreksi saldo

PRD 2.1 dan 4.4. Layar 3208, 15949, 5737, 5755, dan 3480. Pilihan saringan 52360 sampai 52924.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| D-1 | Catat keluar Rp 50.000 dan transfer Rp 500.000 pada 17 Des | "Kam, 17 Des" berjumlah −Rp 50.000. Transfer tidak ikut |
| D-2 | Cari "kopi" saat ada Kopi Rp 18.000 dan Kopi susu Rp 22.000 | "2 transaksi" dan −Rp 40.000. Huruf besar dan kecil sama saja |
| D-3 | Cari Kopi dan pilih dompet Tunai | Keduanya berlaku bersama. Saringan aktif punya tanda centang |
| D-4 | Pilih November | Hanya catatan November |
| D-5 | Cari yang tidak ada | "Tidak ada hasil" dan "Hapus filter", yang kembali ke bulan ini |
| D-6 | Pengguna baru membuka Transaksi | "Belum ada transaksi", "Catat pemasukan atau pengeluaran pertamamu.", dan "Catat transaksi". Pencarian, saringan, dan tempat sampah tetap ada (nomor 87) |
| D-6b | Hanya bulan lalu yang punya catatan. Buka Transaksi | "Belum ada transaksi bulan ini." dan "Catat transaksi" (nomor 98) |
| D-7 | Buka catatan dari hasil cari, lalu kembali | Pencarian dan saringan tetap |
| D-8 | Saldo tercatat Rp 1.450.000, isi sebenarnya Rp 1.440.000 | Sebelum simpan terlihat −Rp 10.000 dan "Saldo turun". Sesudahnya ada catatan "Penyesuaian saldo". Masuk, Keluar, dan jumlah harian tetap |
| D-9 | Isi angka yang sama dengan saldo tercatat | Tidak ada catatan baru |
| D-10 | Isi Rp 0 | Diterima, saldo Rp 0 |
| D-11 | Catat masuk Rp 5.000.000 dan keluar Rp 25.500 pada hari yang sama | Jumlah hari itu −Rp 25.500. Pemasukan tampil di barisnya sebagai +Rp 5.000.000 (nomor 64) |
| D-12 | Belanja Rp 100.000 dibagi Makan & Minum Rp 70.000 dan Rumah Rp 30.000. Saring Makan & Minum | Jumlahnya −Rp 70.000, bukan −Rp 100.000 (nomor 68) |
| D-13 | Buka pilihan saringan sesudah satu dompet dan satu kategori diarsipkan | Keduanya tidak ada di pilihan. Catatan lamanya tetap ada di "Semua dompet" dan "Semua kategori" |
| D-14 | Pada 2 Jan 2027, buka catatan 1 Jan dan 31 Des | "Jum, 1 Jan" dan "Kam, 31 Des 2026". Tahun juga tampil di isian, Tempat sampah, dan saldo awal (nomor 97) |
| D-15 | Cari cara mengisi saldo awal atau saldo sebenarnya di bawah Rp 0 | Tidak ada tombol minus (nomor 89) |

## 7. Kriteria perkenalan, Beranda, dan pintu masuk

| Uji | Kode | Langkah | Hasil yang benar | Layar |
|---|---|---|---|---|
| B-1 | UMUM-2 | Buka aplikasi baru, ikuti tiga langkah, buat "Uang harian" Rp 500.000 | Beranda menampilkan Rp 500.000. Tidak ada permintaan akun, PIN, atau izin | 2229, 7785, 2249, 7845 |
| B-2 | UMUM-2 | Ketuk Lewati di langkah 1, 2, atau 3 | Dompet "Tunai" Rp 0 dan peringatan data tanpa akun. Isian langkah 3 tidak dipakai | 7891 |
| B-3 | UMUM-2 | Buka aplikasi lagi | Langsung ke Beranda | 7845 |
| B-4 | UMUM-1 | Lihat Beranda sesudah cerita utama | Saldo pribadi, Masuk, Keluar, dan catatan hari ini benar. Belum ada anggaran, tagihan, atau baris minggu | 59211 |
| B-5 | UMUM-1 | Ganti bulan di tes | Masuk dan Keluar Rp 0, saldo tetap | 2276 |
| B-6 | UMUM-3 | Buka Beranda tanpa catatan | "Belum ada catatan" dan "Ketuk + untuk catatan pertama". Tidak ada data contoh | 7845 |
| B-7 | UMUM-3 | Hari ini kosong, tetapi hari lain ada catatan | "Hari ini" dengan "Belum ada catatan hari ini" dan "Ketuk + untuk mencatat." | 59327 |
| B-8 | UMUM-7 | Ketuk Saldo pribadi, Hari ini, tombol tambah, dan ikon profil | Dompet, Transaksi, Catat transaksi, dan Pengaturan | 2276 |
| B-9 | UMUM-7 | Ketuk Anggaran, Tagihan, Laporan, kamera, Dompet bersama, Kekayaan, Masuk, dan baris Pengaturan tahap lain | "Bagian ini dibuat di tahap berikutnya", tanpa angka. Tombol kembali bekerja dan isian tidak hilang | 59778, 59814, 59850 |
| B-10 | UMUM-3 | Buka Pengaturan | "Kategori 13 aktif". "Belum ada akun" dan "Data hanya ada di HP ini". Tidak ada email, "Sinkronisasi aktif", atau "Tanggal 25" | 59610, 59691 |

## 8. Angka, tanggal, dan keamanan data

| Kode | Uji | Hasil yang benar | Cara |
|---|---|---|---|
| UANG-1 | Sepuluh pengeluaran Rp 25.500 dari Rp 1.000.000 | Tepat Rp 745.000 | Tes |
| UANG-2, UANG-3 | Baca nominal rupiah, yen, dan dinar Kuwait, lalu jumlahkan rupiah dan yen | Desimal 2, 0, dan 3. Penjumlahan beda mata uang ditolak | Tes |
| UANG-4 | Tampilkan Rp 25.500 dan saldo dengan 75 sen | "Rp 25.500" dan "Rp 25.500,75" | Tes |
| UANG-5 | Bagi Rp 10,01 dan −Rp 10,01 dengan 2 | Rp 5,01 dan −Rp 5,01 | Tes |
| UANG-7 | Dompet Rp 24.800.000, Rp 2.150.000, dan Rp 1.450.000. Lalu tiga dompet sama besar | 87%, 8%, 5%. Lalu 34%, 33%, 33% | Tes, layar 3340 |
| TGL-1 | Catat 31 Des pukul 23.30 di Jakarta, lalu pindah ke zona Jayapura | Tetap 31 Des dan tetap masuk Desember | Tes dan Uji HP |
| UMUM-4 | Data contoh sama di Android dan iPhone | Semua angka sama | Uji HP |
| UMUM-5 | Ubah Rp 18.000 menjadi Rp 20.000, baca riwayat tersimpan | Ada waktu, nilai lama, dan nilai baru. Id tetap | Tes, tanpa layar |
| UMUM-6 | Pasang bahasa kedua di tes | Teks aplikasi berganti, catatan pengguna tetap | Tes |
| PRIV-1 | Gagalkan penyimpanan "Kopi" Rp 18.000, baca galat dan log | Tidak ada nama, nominal, atau dompet | Tes dan Uji HP |
| AMAN-1 | Versi jadi tanpa enkripsi. Versi uji di Expo Go | Versi jadi menolak membuka data (59886). Expo Go menampilkan pemberitahuan (59211). APK uji terenkripsi, jadi pemberitahuan tidak muncul | Tes dan Uji HP |
| PRD 5.1 | Catat dengan internet menyala, lihat data yang dikirim | Tidak ada catatan yang keluar dari HP | Uji HP |

**Data di HP tidak bisa dibuka (nomor 62).** Bagian ini sudah dibangun di fondasi. Uji lagi bersama tahap 1. Layar 59886 dan 59922.

| Uji | Langkah | Hasil yang benar |
|---|---|---|
| A-1 | Buat data tidak bisa dibuka di tes, lalu buka aplikasi | Pilihan "Coba lagi" atau mulai baru. Tidak ada angka yang ditampilkan |
| A-2 | Ketuk mulai baru, lalu Batal | Ada penjelasan bahwa data lama tidak bisa dibuka. Sesudah Batal, tidak ada yang berubah |
| A-3 | Ketuk mulai baru, lalu setujui | Aplikasi mulai dari data kosong. Berkas lama masih ada di HP |

## 9. Bisa dibaca dan dipakai semua orang

Berlaku untuk semua layar tahap 1.

| Kode | Uji | Hasil yang benar | Cara |
|---|---|---|---|
| AKSES-1 | HP dibuat abu-abu | Masuk, keluar, pilihan aktif, dan galat tetap terbedakan | Uji HP |
| AKSES-2 | Ukur kontras di mode terang dan gelap | Teks biasa minimal 4,5:1, teks besar minimal 3:1 | Tes |
| AKSES-3 | Teks HP 200% | Tidak ada teks terpotong. Tombol angka dan Simpan tetap terlihat | Uji HP |
| AKSES-5 | Pakai TalkBack atau VoiceOver untuk mencatat | Nama tombol, nominal, tanda, pilihan, dan galat dibacakan | Uji HP |
| AKSES-6 | Hapus, arsipkan, hapus favorit, dan sesuaikan saldo | Selalu bisa diperiksa atau dibatalkan dulu | Tes |
| AKSES-7 | Lihat batang porsi dompet dan bagi kategori | Angkanya juga ada sebagai teks | Tes |

## 10. Kode PRD yang belum penuh

| Kode | Alasan |
|---|---|
| UANG-6 | Cicilan dibuat di tahap 4. Hitungannya sudah dites di fondasi |
| AKSES-4 | Khusus halaman web hapus akun, bukan aplikasi HP |
| CAT-5, R-4.1, UMUM-1, UANG-7 | Bagian anggaran di tahap 3. Jatuh tempo UMUM-1 di tahap 4 |
| CAT-9, UMUM-5, AMAN-1 | Bagian sinkronisasi dan pengiriman data di tahap 2 |
| UMUM-7 | Pintu masuk tahap lain membuka halaman sederhana dulu |

## 11. Teks usulan

**Belum ada di desain.** UI/UX Designer 2 boleh mengubahnya. Developer memakai teks akhir dari desain.

| No. | Tempat | Usulan |
|---|---|---|
| U-1 | Dompet tanpa nama | "Isi nama dompet dulu, misalnya Uang harian" |
| U-7 | Favorit tanpa nama | "Isi nama dulu, misalnya Kopi". Contohnya "Gaji" untuk Pemasukan dan "Tarik tunai" untuk Transfer |
| U-20 | Nama dompet sudah ada | "Dompet BCA sudah ada. Pakai nama lain." |
| U-21 | Nama favorit sudah ada | "Favorit Kopi sudah ada. Pakai nama lain." |
| U-22 | Nama lebih dari 50 huruf | "Nama paling panjang 50 huruf" |
| U-23 | Kategori aktif terakhir di satu jenis | "Gaji satu-satunya kategori pemasukan yang aktif. Aktifkan atau tambah kategori lain dulu." |
| U-24 | Bagi kategori dengan satu kategori | "Pilih minimal dua kategori" |
| U-25 | Arsipkan dompet yang minus | "Saldo Dompet digital masih −Rp 15.500. Jadikan Rp 0 dulu, baru dompet ini bisa diarsipkan." |
| U-26 | Arsipkan kartu yang masih terutang | "Kartu pribadi masih terutang Rp 500.000. Lunasi dulu, baru dompet ini bisa diarsipkan." |
| U-27 | Kartu dibayar berlebih | "Lebih bayar Rp 50.000" |
| U-28 | Majukan saldo awal dua dompet | "Saldo awal Rekening Utama dan Tunai dicatat 21 Des. Kalau dimajukan ke 19 Des, saldo sekarang tetap sama." |
| U-29 | Tanggal saldo awal terlalu akhir | "Paling akhir 19 Des, tanggal catatan pertama dompet ini." |
| U-30 | Dompet arsip aktif lagi | "Uang harian aktif lagi" dan "Saldonya sekarang Rp 18.000." |

Isian tanggal saldo awal di Ubah dompet ada di layar 62951 sampai 63107.

**Sudah ada di desain.** Pakai teks dari layar ini, bukan usulan lama.

| No. | Tempat | Layar |
|---|---|---|
| U-2 | Gagal menyimpan | 57412 |
| U-4 | Baru punya satu dompet | 42167 |
| U-5 | Kategori tanpa nama | 53823 |
| U-6 | Hapus favorit | 58025 |
| U-8, U-9 | Pembagian berlebih, dan nominal berubah sesudah dibagi | 46120, 46332 |
| U-10 | Hari ini kosong | 59327 |
| U-11 | Bagian tahap lain | 59778 |
| U-12, U-13 | Data tidak bisa dibuka, dan versi uji | 59886, 59211 |
| U-14 | Penyesuaian naik | 58801 |
| U-15 | Kartu akun di Pengaturan | 59610 |
| U-16 | Diarsipkan kosong | 54696 |
| U-17 | Kalimat Tempat sampah | 3318, 47968 |
| U-18, U-19 | Hapus pemasukan dan transfer | 47696, 47764 |

U-3 tidak dipakai lagi, karena dompet yang sama tidak bisa dipilih untuk Dari dan Ke.

## 12. Pertanyaan yang sudah dijawab

Nomor T-n sama dengan Q-n di `proposal.md`. Kalimat lengkapnya ada di `KEPUTUSAN.md`.

| No. | Keputusan owner | Jawaban singkat | Uji |
|---|---|---|---|
| T-1 | 54 | Lewati membuat dompet Tunai Rp 0 | B-2, W-8 |
| T-2 | 55 | Favorit terpisah untuk tiap jenis | R-3.3c |
| T-3, T-7 | 56 | 13 kategori bawaan. Biaya transfer masuk Biaya admin | 7a, 4c |
| T-4 | 57 | Tanggal setelah hari ini tidak bisa dipilih | S-1, S-2 |
| T-5 | 58 | Dompet diarsipkan hanya saat Rp 0 | W-9 sampai W-15 |
| T-6 | 59 | Kartu kredit tidak mengurangi Saldo pribadi | 10a, 10c |
| T-9 | 60 | Ganti tanggal, atau majukan saldo awal | S-3 sampai S-9 |
| T-8 | 61 | Biaya mengikuti transfernya | 4e, 4f, 6g |
| Tanpa T | 62 | Data tidak bisa dibuka: coba lagi atau mulai baru | A-1 sampai A-3 |
| T-19 | 63 | Catatan lama ikut nama kategori yang baru | 7e |
| T-11 | 64 | Jumlah harian hanya pengeluaran | D-1, D-11 |
| T-13 | 65 | Halaman hasil sama untuk ketiga jenis | H-1 sampai H-3 |
| T-12 | 66 | Dompet terakhir untuk jenis catatan itu | H-4, H-5 |
| T-16 | 67 | Favorit yang terakhir dipakai di depan. Nama sama ditolak | R-3.3a, R-3.3f sampai R-3.3i |
| T-15 | 68 | Nominal dulu, minimal dua kategori, saringan menghitung bagiannya | R-4.2e, R-4.2f, D-12 |
| T-18 | 69 | Aturan nama, jenis, tanggal saldo, dan rincian saldo dompet | 1b, W-1 sampai W-7 |
| T-17, T-20, T-21 | 70 | Aturan nama, ikon, dan arsip kategori. Biaya admin boleh diubah | 7d, 7h sampai 7m, 4g |
| T-10, T-14 | 71 | Nama 50 huruf, rupiah bulat, Simpan kembali ke isian, jenis tetap | 11c sampai 11e, 2f, 2h, R-4.2g, 5h |
| T-22 | 72 | Dompet arsip yang saldonya berubah aktif lagi, dan pengguna diberi tahu | W-16, W-17 |
| T-23 | 73 | Tanggal saldo awal paling akhir sama dengan tanggal catatan pertama | W-18, W-19, W-21 |
| T-24 | 74 | Penyesuaian tersimpan tidak bisa diubah | W-20 |
| Tanpa T | 75 | Baris Penyesuaian di hitungan saldo | W-7 |
| Tanpa T | 85 | Tombol hapus selalu ada di Bagi kategori | R-4.2i |
| Tanpa T | 87 | Transaksi kosong tetap punya pencarian, saringan, dan tempat sampah | D-6 |
| Tanpa T | 88 | Kategori dari belanja yang dibagi membuka pilihan kategori dulu | Tes di `ChangeRecordScreen.test.tsx` |
| Tanpa T | 89 | Saldo awal dan saldo sebenarnya tidak bisa di bawah Rp 0 | D-15 |
| Tanpa T | 90 | Tombol tukar Dari dan Ke | Tes di `Transfer.test.tsx` dan `ChangeRecordScreen.test.tsx` |
| Tanpa T | 92 | Nama dompet yang sama dengan jenisnya ditulis sekali | Tes di `walletDetail.test.ts` |
| Tanpa T | 94 | Tanya dulu sebelum membuang isian | 5g, 5i |
| Tanpa T | 95 | Catatan bertanggal sesudah hari ini tetap bisa diubah | 5j |
| Tanpa T | 96 | Dompet yang dibuka langsung terpilih | H-6 |
| Tanpa T | 97 | Tahun ditulis bila bukan tahun ini | D-14 |
| Tanpa T | 98 | Teks bulan yang masih kosong | D-6b |
| Tanpa T | 99 | "Lebih bayar tercatat" untuk kartu | 10e |
| Tanpa T | 100 | Detail penyesuaian kartu tanpa tanda | 10f |

Tidak ada pertanyaan tahap 1 yang masih terbuka.

## 13. Perbedaan PRD, keputusan, dan desain

| Bagian | Perbedaan | Yang dipakai sekarang |
|---|---|---|
| Halaman Favorit (nomor 55) | Layar 3084 masih satu daftar untuk semua jenis | Keputusan 55. Tiap jenis punya daftar sendiri |
| Data tidak bisa dibuka (nomor 62) | Kalimat di aplikasi yang sudah dibangun berbeda dari layar 59886 dan 59922 | Sudah sama. Aplikasi memakai teks layar 59886 dan 59922 |
| Pemberitahuan versi uji | Kalimat di aplikasi yang sudah dibangun berbeda dari layar 59211 | Sudah sama. Beranda dan Pengaturan memakai teks 59211, Catat memakai kalimat pendek di `design.md` |
| Impor (nomor 60, IMP-9) | Keputusan punya dua pilihan. PRD sebelumnya juga punya pilihan melewati baris | Ketiganya tertulis di PRD. Diuji di tahap 7 |
| Contoh bagi kategori | PRD memakai rumah, desain memakai Belanja Harian | Keduanya sah. Uji memakai Rumah seperti PRD |
| Pengaturan dan Dompet lama | Layar 2380 dan 3340 menampilkan email, sinkronisasi, awal bulan, dan dompet bersama contoh | Layar 59610 dan 58100, tanpa keadaan atau angka yang belum ada |
| Kunci aplikasi, ekspor, hapus data | PRD bagian 3 tidak menyebut tahap pembuatannya | Di luar tahap 1. Tahapnya perlu ditentukan |
