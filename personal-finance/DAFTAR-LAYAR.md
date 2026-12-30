# Daftar layar per fitur (dari PRD draf 3)

Disusun System Analysist, 21 Desember 2026. Sumber: `PRD.md`. Kode dalam kurung adalah kriteria terima yang harus terlihat di layar.
PRD disetujui owner pada 23 Desember 2026. Data contoh saja. Status [ADA] = sudah ada di page 01 Hening (terkunci).

## 0. Fondasi dan umum
- Sambutan dan buat dompet pertama + saldo awal (UMUM-2)
- Beranda tahap 1: tanpa anggaran dan tagihan; berisi catatan, belum ada catatan hari ini, dan kosong (UMUM-1, UMUM-3)
- Beranda: total saldo pribadi, masuk/keluar bulan ini, anggaran perlu perhatian, jatuh tempo terdekat (UMUM-1); kartu saldo membuka Dompet; ikon profil di kanan atas membuka Pengaturan (UMUM-7)
- Halaman kosong untuk setiap daftar: satu langkah berikutnya, tanpa data palsu (UMUM-3)
- Kunci app: PIN dan biometrik (AMAN-3)
- Hanya versi uji: pemberitahuan data belum dienkripsi di Beranda, Pengaturan, dan Catat; halaman "Bagian ini dibuat di tahap berikutnya" untuk tab dan baris milik tahap lain
- Data belum bisa dibuka: coba lagi, atau mulai baru dengan konfirmasi (AMAN-1)
- Halaman belum bisa dibuka: satu halaman gagal, catatan tetap ada, Coba lagi (AMAN-1)
- Pengaturan: awal bulan / tanggal gajian (R-2, TGL-5), notifikasi, Kategori, Transaksi rutin, Impor transaksi (UMUM-7), Fitur AI, Simpan foto struk, keamanan, tentang data
- Simpan foto struk: bawaan mati, berlaku untuk struk berikutnya (STRUK-16)
- Fitur AI: server aplikasi, kunci API sendiri, atau belum dipilih (AI-1, AI-2)
- Kunci API sendiri: isi alamat, model, dan kunci; memeriksa sambungan; sambungan gagal (AI-3, AI-4)
- Kunci tersimpan: tersamar, ganti, hapus dengan konfirmasi (AI-3, AI-5)
- Server terpilih dengan kunci tersimpan: kunci tetap terlihat, bisa dipakai lagi atau dihapus (AI-8)
- Akun: buat akun, masuk, persetujuan kirim data ke server, keluar dari semua perangkat (AMAN-4)
- Lupa kata sandi: minta tautan, periksa email (berlaku 1 jam, sekali pakai), kata sandi baru, berhasil, tautan tidak berlaku (SINK-11)
- Syarat kata sandi: minimal 15 karakter, saran memakai kalimat, tanpa simbol wajib, dan ditolak karena mudah ditebak, di Buat akun dan Kata sandi baru (SINK-12)
- HP lain setelah ganti kata sandi: diminta masuk lagi, catatan tetap ada, perubahan yang belum terkirim menunggu (SINK-13)
- Status sinkronisasi: waktu terakhir, perubahan belum terkirim (SINK-8); baris Hentikan sinkronisasi dan Keluar akun (UMUM-7)
- Konflik: pilih versi (SINK-5), hapus atau pertahankan (SINK-6)
- Masuk di HP berisi data: gabungkan atau batal (SINK-7)
- Keluar akun dengan perubahan belum terkirim, semua terkirim, dan konfirmasi hapus data HP (SINK-9); hentikan sinkronisasi (SINK-10)
- Persetujuan sebelum sinkronisasi: catatan dikunci di HP, apa yang tetap terlihat server, dan lama penyimpanan (SINK-2, SINK-14, PRIV-7)
- Bukti email: buka tautan, kirim lagi, berhasil, tidak berlaku, gagal terkirim (SINK-22)
- Kode pemulihan: simpan, salin, ketik ulang sebagian, salah ketik, ditunda (SINK-15); buat kode baru setelah kata sandi (SINK-19)
- HP baru: catatan masih terkunci, tampilkan QR, pindai QR dari HP lama, ketik kode pemulihan, kode salah, tanpa internet (SINK-16)
- Atur ulang kata sandi menjelaskan bahwa hanya akun yang pulih (SINK-17); semua HP dan kode hilang, coba lagi atau mulai baru (SINK-18)
- Sinkronisasi bermasalah: server belum terhubung (SINK-8), data ditolak (SINK-20), perubahan dari HP lain hilang (SINK-21), dihentikan dari HP lain (SINK-10)
- Tombol Sinkronkan sekarang (SINK-8); HP di akunmu dan melepas HP (SINK-23); tunggu 15 menit setelah 5 kali salah (AMAN-4)
- Ekspor data + peringatan data sensitif (DATA-1, DATA-3)
- Hapus akun / hapus data di HP, dengan konfirmasi ulang; kunci API ikut terhapus dari HP (DATA-4, DATA-6, AI-5)

## 1. Catat uang
- Catat transaksi: keluar, masuk, transfer, biaya transfer [ADA: keluar] (CAT-2, CAT-3, CAT-4, CAT-8, CAT-11, CAT-13)
- Ikon kamera di Pengeluaran membuka Izin foto struk (STRUK-17)
- Panel Pilih kategori: belum terpilih, sudah terpilih, dan Bagi ke beberapa kategori (CAT-7, R-4.1)
- Panel kategori pemasukan: belum terpilih, terisi, dan ganti (CAT-7, CAT-13)
- Panel Pilih dompet: pengeluaran, pemasukan, transfer Dari dan Ke, dan Ubah transaksi; Tambah dompet kembali ke formulir; dompet di sisi lain transfer tidak bisa dipilih; transfer dengan satu dompet (CAT-1, CAT-3)
- Panel Tanggal: hari ini, tanggal lain, dan bulan lain, tanpa tanggal setelah hari ini (CAT-5)
- Tanggal sebelum saldo awal: majukan saldo awal atau ganti tanggal (4.4, IMP-9)
- Biaya transfer: isi, ubah, dan hapus, dengan Total berkurang (CAT-4)
- Gagal disimpan: isian tetap ada dan Coba lagi (CAT-8, UMUM-5)
- Pilihan jenis catatan dari judul: Pengeluaran, Pemasukan, Transfer (CAT-12)
- Bagi ke beberapa kategori + sisa yang belum dibagi: tambah, ganti kategori, ubah nominal, dan hapus bagian; berlebih; nominal berubah setelah dibagi (R-4.1, R-4.2)
- Pilih, tambah, dan kelola favorit, isinya hanya nama, dengan konfirmasi hapus (R-3.1, R-3.2, R-3.3)
- Transaksi berulang: daftar "menunggu konfirmasi" dan atur jadwal (R-1.1, R-1.2)
- Daftar transaksi: cari dan saring; panel bulan, dompet, dan kategori, satu pilihan ditambah Semua
- Detail transaksi: ubah, hapus (CAT-5); tanpa baris catatan; pengeluaran, pemasukan, transfer dengan biaya, yang dibagi, dan penyesuaian saldo, masing-masing dengan teks hapus (CAT-4, CAT-6)
- Ubah transaksi: pengeluaran, pemasukan, transfer dengan biaya, dan yang dibagi; pilih dompet, tanggal, kategori, dan biaya (CAT-5)
- Tempat sampah dan pulihkan, dengan sisa hari dari 30 hari (CAT-6)
- Dompet: daftar (gaya 05 Lapis), detail, tambah/ubah, penyesuaian saldo (CAT-1, 4.4); baris Dompet bersama di luar saldo pribadi (KEL-14); baris Kekayaan pribadi (UMUM-7); varian dari Catat transaksi, dari Pemasukan, dan setelah keluar dari dompet bersama
- Dompet tahap 1: arsipkan saat Rp 0, masih punya saldo, daftar diarsipkan, kartu kredit dengan Terutang, dan halaman dompet tanpa catatan (CAT-1, KAY-1)
- Kategori: 13 bawaan, cari, tambah, ganti nama, pilih ikon, nama kosong, nama sudah dipakai, tidak ada hasil, diarsipkan kosong (CAT-7)
- Kategori: kelola dan arsip (CAT-7); daftar diarsipkan dan aktifkan lagi menjadi kategori biasa (TAG-20)

## 2. Anggaran
- Anggaran bulanan [ADA] (ANG-1, ANG-4)
- Tambah batas dan ubah batas per kategori, salin dari bulan lalu (ANG-7); pos yang sudah punya batas membuka Ubah batas (ANG-9)
- Bagian Dari tagihan: belum dibayar terpakai Rp 0 dengan jatuh tempo, sudah dibayar terpakai (TAG-12)
- Detail pos dari tagihan, termasuk cicilan: angka pos dan angka laporan (TAG-12, TAG-13)
- Detail kategori anggaran: transaksi yang memakai anggaran
- Peringatan 80% dan 100% (ANG-2, ANG-3); 80% tidak dikirim bila hanya batasnya yang berubah (ANG-11)
- Pindah batas: pilih kategori sumber, batas sebelum dan sesudah beserta persentase barunya, Batal, dan keadaan Anggaran, detail kategori, Ubah batas, serta Beranda sesudahnya untuk setiap kategori sumber (ANG-10, ANG-11)

## 3. Tagihan dan pengingat
- Daftar tagihan [ADA] (TAG-4)
- Tambah/ubah tagihan: nominal tetap atau berubah, pengulangan, cicilan N kali, waktu pengingat, pos anggaran (TAG-1, TAG-7, TAG-10, TAG-14)
- Panel Jadwal: Sekali, Bulanan, Tahunan (TAG-19); contoh tahunan masuk anggaran penuh di periode jatuh tempo (TAG-14)
- Panel Nominal: tetap dengan papan angka, atau berubah dan diisi saat membayar (TAG-6, TAG-18)
- Perkiraan untuk tagihan baru yang nominalnya berubah, bulanan dan tahunan: diisi (pos bertanda Perkiraan) atau dilewati (pos belum ada batas) (TAG-18)
- Panel Jatuh tempo: tanggal 1 sampai 31, tanggal dan bulan, atau satu tanggal di kalender (TAG-1, TAG-19)
- Panel Pengingat dari formulir tagihan: tanpa pengingat, hari jatuh tempo, 1, 3, atau 7 hari sebelumnya (TAG-9, TAG-21)
- Sekali bayar: pos diarsipkan otomatis setelah periodenya lewat dan lunas (TAG-20); baris Pengingat, pilihan yang tanggalnya sudah lewat tidak bisa dipilih (TAG-21)
- Cicilan motor: penuh, dibayar sebagian, bayar sisa, cicilan ke-4 lunas (TAG-7, TAG-8)
- Pilih pos anggaran: pos baru, pos yang ada, atau kartu kredit tanpa pos (TAG-11, TAG-15)
- Masuk pos yang sudah punya batas: tambah batas atau tetap, dari Tambah maupun Ubah tagihan (TAG-11)
- Hentikan tagihan: pos dan riwayat tetap ada (TAG-16)
- Detail tagihan (Listrik, Internet, Cicilan motor) dengan tombol Ubah tagihan: riwayat bayar, bayar sebagian, sisa cicilan (TAG-4, TAG-7, TAG-8)
- Sudah dibayar: pilih dompet, pos sudah terisi, batalkan tanda bayar (TAG-2, TAG-3, TAG-10)
- Cakupan ubah: periode ini saja atau seterusnya (TAG-6)
- Izin notifikasi ditolak + penjelasan (TAG-5); contoh notifikasi tanpa nominal (TAG-9)

## 4. Kekayaan
- Total kekayaan + rincian, bisa dibuka sampai catatan asal; dompet bersama terpisah (KAY-1, KEL-14)
- Target tabungan: daftar, detail, sisihkan uang (KAY-2, KAY-3)
- Utang dan piutang: daftar, detail, bayar cicilan pokok + bunga (KAY-4, KAY-5, KAY-8)
- Investasi: daftar, perbarui nilai, tanda nilai lama (KAY-6, KAY-7)

## 5. Laporan
- Laporan bulan: masuk, keluar, selisih, rentang periode tertulis (LAP-1, LAP-4)
- Per kategori + perbandingan bulan lalu, label "baru" (LAP-3); cicilan hanya bunga mulai tahap 5, di tahap 4 dihitung penuh (TAG-13, keputusan 149)
- Tren 6 bulan, "belum ada catatan" (LAP-5)
- Transaksi asal dari angka yang ditekan (LAP-6)
- Versi teks/angka untuk setiap grafik (AKSES-7)

## 6. Impor berkas
- Pilih berkas dan dompet tujuan
- Petakan kolom, tanya format tanggal/angka yang meragukan (IMP-3)
- Pratinjau: siap, bermasalah, mungkin ganda (IMP-1, IMP-4, IMP-5)
- Tawaran pasangkan transfer; peringatan tanggal sebelum saldo awal (IMP-10, IMP-9)
- Hasil impor dan batalkan impor (IMP-6, IMP-7)

## 7. Foto struk
- Perlu akun atau kunci API: buat akun, masuk, pakai kunci sendiri, isi manual (STRUK-15); setelah masuk kembali ke izin foto struk; lupa kata sandi dari foto struk (SINK-11); mengetik dan kata sandi ditolak dari foto struk (SINK-12)
- Pilih jalur AI saat punya akun tetapi belum memilih: server aplikasi atau kunci API sendiri; isi kunci, memeriksa, dan gagal dari pilihan ini (AI-9)
- Izin jalur server: tujuan, siapa yang membaca (SumoPod, model DeepSeek), bisa di luar Indonesia, lama simpan (STRUK-9, STRUK-13)
- Izin jalur kunci sendiri: alamat penyedia, dikirim langsung, lama simpan ikut penyedia (STRUK-9, AI-6)
- Ambil foto atau pilih satu gambar (STRUK-10)
- Sedang membaca
- Draf hasil dengan tanda bagian meragukan; simpan foto mengikuti Pengaturan (STRUK-1, STRUK-3, STRUK-4, STRUK-6, STRUK-16)
- Gagal, tanpa internet, isi manual (STRUK-5, STRUK-12)
- Kunci ditolak, saldo penyedia habis, model tidak bisa membaca gambar (AI-7)
- Batas pemakaian di jalur server: 50 foto per akun per bulan, dan batas semua akun (STRUK-14)

## 8. Dompet bersama
- Penjelasan perlu akun (KEL-1)
- Buat dompet bersama
- Undang anggota dan pilih peran, berlaku 7 hari (KEL-2)
- Terima undangan: pratinjau data yang dibagikan (KEL-2, PRIV-5)
- Dompet bersama: saldo, transaksi dengan nama pembuat, laporan sendiri (KEL-3, KEL-6, LAP-8)
- Anggota dilihat Pencatat: daftar, arti peran, dan keluar, tanpa undang atau atur peran (PRD 2.10)
- Anggota, dompet, dan laporan dilihat Pemilik: undang, ubah peran, cabut akses + pesan batas (KEL-2, KEL-9, KEL-17)
- Keluar dari dompet, tombolnya di bagian bawah Anggota / pemilik memilih pengganti, Pencatat atau Pembaca, yang harus menyetujui (KEL-10, KEL-12)
- Sesudah pengganti menerima peran: Belanja Rumah dan Anggota dengan dua orang, saldo tetap, catatan pemilik lama bertanda sudah keluar (KEL-10, KEL-12)
- Tutup dompet: konfirmasi, hanya bisa dilihat selama 30 hari dengan tanggal hapus, batalkan penutupan (Pemilik), ekspor (Pemilik dan anggota) (KEL-12)
- Anggota penuh, 6 dari 6 orang: tombol undang tidak bisa dipakai beserta alasannya (KEL-18)
- Setoran dari dompet pribadi, oleh Pemilik dan oleh Pencatat (KEL-4)
- **Belum digambar, untuk tahap 9.** Cocokkan kode keamanan antaranggota, dan pemberitahuan saat kodenya berubah (KEL-21)

## Status layar wajib di design system
Kosong, memuat, galat, tanpa internet, belum tersinkron, terlambat, melebihi batas, hanya baca (peran Pembaca), dan nonaktif.

## Tambahan 28 Desember 2026: celah tahap 1
Kode dan nomor layar di `figcraft/fitur-1-3.figcraft`. Rincian pintu masuk dan keluar ada di `figcraft/tahap-1/LAYAR-TAHAP-1.md`.
- Bagi kategori, mulai dan hapus (R-4.1, R-4.2): 05J 60996, 05K 61044, 05L 61092, 05M 61140, 05N 61380, 05O 61428
- Bagi kategori, Simpan ditolak (R-4.2): 06D 61188, 06E 61236, 06F 61284, 06G 61332
- Catatan tersimpan, pemasukan dan transfer (CAT-8): 24H 61845, 24I 61902
- Favorit pemasukan (R-3.3): 07B 61978, 07C 62028, 08B 62090, 08C 62154
- Favorit transfer (R-3.3): 07D 62213, 07E 62263, 08D 62325, 08E 62389, 07F 62448
- Nama favorit ditolak: sudah ada, kosong, terlalu panjang (R-3.3): 07G 62478, 07H 62540, 07I 62602
- Ubah dompet, tanggal saldo dan batas paling akhir (4.4): 17C 62870, 20D 62912, 20E 62951, 20F 62990, 20G 63029, 20H 63068, 20I 63107, 20J 63146
- Hitungan saldo, baris Penyesuaian hanya bila ada (4.4): 19A 63185, 17D 63216, 19B 63280, 19C 63311
- Nama dompet ditolak: kosong, sudah ada, terlalu panjang (CAT-1): 18O 63342, 18P 63391, 18Q 63440
- Kartu kredit: ubah, lebih bayar, sesuaikan, pindahkan (CAT-1, 4.4): 20K 64001, 16I 64199, 21B 64251, 03T 64636
- Arsip ditolak: saldo di bawah nol, terutang, lebih bayar, kategori terakhir (CAT-1, CAT-7): 20L 64040, 20M 64093, 20N 64146, 22AF 64276, 21C 64611
- Saldo awal dua dompet dimajukan (CAT-3, IMP-9): 03S 64306, 24J 64539
- Dompet arsip aktif lagi setelah memulihkan catatan (CAT-6): 15B 64398
- Halaman yang gagal dibuka, Coba lagi (AMAN-1): 29B 64780
- Tidak dibuat: 16A 28433 dan 16C 28565. Pintu masuknya sudah diganti panel Pilih dompet. Menunggu tinjauan sebelum dihapus.

## Tambahan 28 Desember 2026: selaras keputusan 87 sampai 90
- Transfer, tombol Tukar Dari dan Ke: sudah ditukar, dan teks besar (CAT-3): 03U 66551, 03V 66643
- Ubah transfer, Dari dan Ke ditukar (CAT-3, CAT-5): 13AP 66777
- Ubah yang dibagi: pilih kategori dulu, kembali ke satu kategori, detail hasilnya (R-4.1, CAT-5): 13AQ 66227, 13AR 66287, 12E 66347
- Catatan tersimpan, transfer tanpa biaya (CAT-8, CAT-4): 24K 66877
- Favorit pemasukan kosong (R-3.3): 07J 66933
- Kartu kredit: halaman dan hitungan, tanpa dan dengan penyesuaian (CAT-1, 4.4): 17E 66994, 19D 67058, 17F 67121, 19E 67185

## Tambahan 28 Desember 2026: nama jenis (keputusan 92) dan kartu lebih bayar
- Hitungan saldo Uang harian: belum ada catatan, satu catatan (CAT-1, 4.4): 19G 67511, 19H 67543
- Transfer tanpa biaya: detail dan hapus (CAT-3, CAT-6): 12F 67603, 14E 67642
- Kartu kredit lebih bayar: halaman, hitungan, sesuaikan, hasilnya, ubah dompet (CAT-1, 4.4): 17G 67730, 19F 67794, 21D 67849, 17H 67874, 19I 67949, 20O 68017

## Tambahan 28 Desember 2026: selaras keputusan 94 dan 97 sampai 100
- Tutup catatan yang sudah diisi: Buang isian ini? (AKSES-6, CAT-2): 01AR 68074
- Tanggal tahun lain memakai tahun: Transaksi dan Tempat sampah (TGL-1, CAT-5, CAT-6): 11L 68243, 15C 68330
- Bulan baru yang masih kosong (UMUM-3, CAT-5): 11M 68186
- Kartu kredit lebih bayar: Sesuaikan saldo tanpa minus, dan detail penyesuaian tanpa tanda (CAT-10, 4.4): 21D 67849, 12G 68387

## Tambahan 28 Desember 2026: tahap 2
Gambar terang dan gelap serta pintu masuk tiap layar ada di `figcraft/tahap-2/LAYAR-TAHAP-2.md`.
- Bukti email, baris 0.15 (SINK-22): 30 68836, 30A 68875, 30B 68919, 30C 68953, 30D 69004
- Kode pemulihan pertama, baris 0.16 (SINK-15, SINK-8): 31 69062, 31A 69103, 31B 69149, 31C 69238, 31D 69327, 31E 69416, 31F 69459
- HP baru masih terkunci, baris 0.17 (SINK-16, SINK-7): 32 69520, 32A 69583, 32B 69605, 32C 69631, 32D 69674, 32E 69763, 32F 69850, 32G 69937, 32H 69990
- Hubungkan HP baru dari HP lama, baris 0.18 (SINK-16): 33 70058, 33A 70085, 33B 70115, 33C 70166, 33D 70206, 33E 70267
- Semua HP dan kode hilang, baris 0.19 (SINK-18): 34 70325, 34A 70371, 34B 70430, 34C 70473, 34D 70528
- Kode pemulihan baru, baris 0.20 (SINK-19, AMAN-4): 35 70584, 35A 70622, 35B 70714, 35C 70808, 35D 70846, 35E 70935, 35F 71001
- HP di akunmu, baris 0.21 (SINK-23, AMAN-4, SINK-16): 36 71059, 36A 71098, 36B 71150, 36C 71187, 36D 71229, 36E 71284
- Sinkronisasi bermasalah, baris 0.22 (SINK-8, SINK-20, SINK-21, SINK-10): 37 71313, 37A 71402, 37B 71489, 37C 71576
- Teks 200%, baris 0.23 (SINK-2, SINK-14, PRIV-7, SINK-8, AMAN-4, SINK-15, SINK-16, SINK-18, SINK-23): 10Z 71636, 11Z 71679, 25Z 71712, 31Z 71730, 31Y 71774, 32Z 71796, 32Y 71821, 34Z 71843, 36Z 71861
- Layar lama yang disesuaikan, persetujuan dan status (SINK-2, SINK-8, SINK-14, PRIV-7): 10 2507, 11 2527, 11A 15093, 11B 15154, 11C 15236
- Layar lama yang disesuaikan, akun (AMAN-4, SINK-9, SINK-16, SINK-22): 08 2463, 08B 31043, 09 2486, 09A 14343, 09B 14440, 25 2846, 15C 28741
- Layar lama yang disesuaikan, atur ulang kata sandi (SINK-17): 09C 29129, 09E 29305, 09F 29393, 09J 31232, 10H 29582, 10J 29758, 10K 29846, 10T 39469
- Nilai yang diputuskan sesudah tinjauan: cadangan server paling lama 30 hari, tautan bukti email 24 jam, QR 5 menit, dan melepas satu HP masuk tahap 2 (keputusan 140).

## Tambahan 29 Desember 2026: tahap 2 sesudah tinjauan
Lima puluh layar baru. Layar yang diubah dan pintu masuknya ada di `figcraft/tahap-2/LAYAR-TAHAP-2.md`.
- Sinkronisasi, baris 0.05 (SINK-7, CAT-1): 14A 72085, 14B 72170, 14C 72260
- Keluar dan hentikan sinkronisasi, baris 0.06 (SINK-10, AMAN-4): 16A 72345, 16B 72439
- Hapus akun dan data, baris 0.08 (DATA-4, AMAN-4, UMUM-5): 19A 72537, 19B 72574, 19C 72615, 19D 72653, 19E 72747, 20A 72878, 19F 72931, 19G 72973, 20B 73067, 20C 73105, 20D 73158, 20E 73211
- Hubungkan HP baru dari HP lama, baris 0.18 (SINK-16, AMAN-4): 33F 73264, 33G 73358
- Semua HP dan kode hilang, baris 0.19 (SINK-18, AMAN-4): 34E 73452
- HP di akunmu, baris 0.21 (SINK-23, AMAN-4, SINK-19): 36K 73584, 36F 73674, 36G 73768, 36H 73862, 36I 73903, 36J 73992, 36N 74147, 36L 74220, 36M 74272
- Teks 200%, baris 0.23 (SINK-5, DATA-4): 12Z 74376, 19Z 74413
- Data yang perlu dipilih, baris 0.24 (SINK-5, SINK-6, AKSES-1): 11D 74476, 11E 74537, 11F 74596, 12A 74654, 12B 74701, 12C 74752, 12D 74803, 12E 74848, 12F 74892, 12G 74937, 12H 74982, 13A 75027
- Pemberitahuan di HP lain, baris 0.25 (SINK-23, PRIV-1): 38 75073, 38A 75155, 38B 75237, 38C 75319
- Isian nominal di layar kecil, teks 200%, baris 0.26 (AKSES-3, CAT-13): 39 75403, 39A 75457, 39B 75516
- Layar yang diubah: 10 2507, 14 2614, 15B 28692, 16 2659, 19 2726, 20 2746, 32A 69583, 33C 70166, 34A 70371, 36 71059, 36A 71098, 36B 71150, 36C 71187, 36D 71229, 36E 71284, 10Z 71636, 36Z 71861
- Usulan ikon aplikasi dan gambar pembuka, belum dipasang: `ikon/perbandingan-ikon.png`

## Tambahan 29 Desember 2026: tahap 3 Anggaran
Sembilan puluh delapan layar baru, 12 di antaranya dari 30 Desember 2026. Gambar, pintu masuk, dan teks pasti setiap skenario ada di `figcraft/tahap-3/LAYAR-TAHAP-3.md`.
- Anggaran yang perlu dipilih, baris 0.27 (SINK-5, ANG-8, SINK-6, ANG-10, ANG-9, ANG-12, R-2.3, TGL-5, AKSES-1, AKSES-3): 40 75920, 40A 76000, 41 76065, 41A 76108, 41B 76151, 41C 76196, 42 76239, 42A 76285, 43 76337, 44 76383, 44A 76422, 44B 76496, 44C 76535, 44D 76575, 45 76613, 45A 76704, 45B 76797, 45C 76876, 40Z 76921, 41Z 76943, 40B 80907, 41D 80948, 41E 81001, 41F 81054, 41G 81139, 41H 81234, 44E 81328, 44F 81373, 41DZ 81417, 41FZ 81466, 44EZ 81545, 44FZ 81571
- Beranda dan Pengaturan tahap 3, baris 0.28 (UMUM-1, UMUM-3, ANG-11, ANG-8, SINK-8, TGL-5): 46 76976, 46A 77068, 46B 77139, 47 77205, 47A 77281
- Catat pengembalian dana, baris 1.30 (ANG-8, CAT-5, CAT-13, TGL-1, CAT-7): 30 77360, 30A 77419, 30B 77457, 30C 77516, 30D 77554, 30E 77659, 30F 77736
- Pengembalian dana di Transaksi, baris 1.31 (ANG-8, CAT-6, CAT-5): 31 77815, 31A 77876, 31B 77916, 31C 77954, 31D 78005, 31E 78037, 31F 78090, 31G 78158
- Pengembalian dana yang ditolak, baris 1.32 (ANG-8, CAT-5, CAT-13, CAT-6): 32 78191, 32A 78232, 32B 78273, 32C 78352, 32D 78415, 32E 78476
- Pengembalian dana untuk belanja yang dibagi, baris 1.33 (ANG-8, R-4.1): 33 78514, 33A 78557, 33B 78591, 33C 78629, 33D 78670, 33E 78731, 33F 78786, 33G 80666, 33H 80721
- Anggaran tanpa tagihan, baris 2.09 (ANG-1, ANG-4, UMUM-3, CAT-7, ANG-8, ANG-10, AKSES-1, ANG-7, ANG-12): 11 78843, 11A 78935, 11B 79028, 11C 79093, 11D 79131, 11E 79222, 11F 79267, 11G 79341, 11H 79419, 11I 79507, 11J 80574
- Peringatan di aplikasi, baris 2.10 (ANG-2, ANG-4, ANG-3, R-4.1, ANG-11): 12 79544, 12A 79610, 12B 79676, 12C 79742, 12D 79798, 12E 79844, 12F 79891, 12G 79938
- Hapus batas, baris 2.11 (ANG-12, ANG-1, UMUM-3): 13 80045, 13A 80093, 13B 80154, 13C 80226
- Anggaran, teks 200%, baris 2.12 (ANG-1, AKSES-3, ANG-7, ANG-10, ANG-2, ANG-8): 14 80300, 14A 80364, 14B 80400, 14C 80428, 14D 80463, 14E 80506, 14F 80533, 14G 80776
- Layar yang diubah: 10 2507, 10Z 71636, 06 2411 (judulnya sekarang "Awal bulan"), 22A 28223 (teks tentang batas kategori yang diarsipkan)

## Tambahan 30 Desember 2026: tahap 4 Tagihan
Tujuh puluh sembilan layar baru. Gambar, pintu masuk, dan teks pasti setiap skenario ada di `figcraft/tahap-4/LAYAR-TAHAP-4.md`.
- Tagihan dan gaji yang perlu dipilih, baris 0.29 (SINK-5, SINK-6, TAG-2, R-1.1, UMUM-5, TAG-6, TAG-4, AKSES-1, AKSES-3): 59 84964, 59A 85026, 59B 85069, 59C 85120, 59D 85165, 59E 85216, 59F 85265, 59G 85312, 59AZ 85356, 59BZ 85382, 59CZ 85408, 59DZ 85434, 59EZ 85460
- Notifikasi, baris 0.30 (TAG-5, UMUM-7, TAG-9, TAG-21, AKSES-3): 60 85488, 60A 85540, 60B 85584, 60AZ 85623
- Isian transaksi rutin, baris 1.34 (R-1, R-1.1, CAT-3, AKSES-3): 56 83757, 56A 83835, 56B 83915, 56C 83991, 56Z 84033, 56AZ 84069
- Konfirmasi dan lewati periode, baris 1.35 (R-1.1, R-1.2, CAT-1, CAT-3, AKSES-3): 57 84107, 57A 84189, 57B 84286, 57C 84368, 57D 84421, 57E 84507, 57F 84560, 57G 84644, 57Z 84709, 57DZ 84737
- Hentikan jadwal, baris 1.36 (R-1, R-1.1, AKSES-3): 58 84769, 58A 84842, 58B 84904, 58AZ 84944
- Batas dari tagihan, baris 2.13 (ANG-10, TAG-11, TAG-12, ANG-9, TAG-8, AKSES-3): 55 83486, 55A 83531, 55B 83582, 55C 83644, 55D 83689, 55Z 83731
- Nominal saat membayar, baris 3.16 (TAG-18, TAG-2, AKSES-3): 50A 81606, 50B 81677, 50C 81742, 50D 81790, 50F 81858, 50E 81930, 50Z 82004, 50FZ 82034
- Bayar sebagian untuk semua tagihan, baris 3.17 (TAG-8, TAG-4, AKSES-3): 51 82068, 51A 82108, 51B 82158, 51C 82205, 51AZ 82258, 51CZ 82287
- Bayar tagihan kartu kredit, baris 3.18 (TAG-15, CAT-10, AKSES-3): 52 82315, 52A 82355, 52B 82423, 52C 82485, 52D 82529, 52Z 82597
- Dilewati, dihentikan, dan cicilan selesai, baris 3.19 (TAG-4, TAG-16, TAG-6, TAG-3, CAT-6, TAG-7, AKSES-3): 53 82629, 53A 82680, 53B 82715, 53C 82769, 53D 82813, 53E 82848, 53Z 82922
- Isian tagihan yang perlu diperbaiki, baris 3.20 (TAG-1, TAG-6, TAG-10, TAG-11, TAG-20, CAT-7, AKSES-3): 54 82950, 54A 83021, 54B 83093, 54C 83165, 54D 83276, 54E 83346, 54Z 83383, 54BZ 83423, 54EZ 83461
- Layar yang diubah: 2276, 2507, 2822, 3806, 3952, 4015, 4128, 22116, 28050, 37091, 39846, 40102, 71636

## Tambahan 30 Desember 2026: batal lewati
Tujuh belas layar baru untuk tugas 1.7 (keputusan 157). Gambar dan teksnya ada di `figcraft/tahap-4/LAYAR-TAHAP-4.md`.
- Batal lewati periode rutin, baris 1.37 (R-1.1, AKSES-3): 62 86049, 62A 86134, 62B 86212, 62C 86257, 62Z 86310, 62AZ 86356, 62BZ 86399, 62CZ 86421
- Batal lewati tagihan, baris 3.21 (TAG-4, TAG-16, TAG-2, AKSES-3): 61 85693, 61A 85743, 61B 85800, 61C 85856, 53BZ 85904, 61Z 85932, 61AZ 85962, 61BZ 85995, 61CZ 86023
- Layar yang diubah: 53 82629, 53B 82715, 53Z 82922, 57E 84507 (tautannya saja)

## Tambahan 30 Desember 2026: grup Dihentikan
Delapan layar baru untuk tugas 1.8. Gambar dan teksnya ada di `figcraft/tahap-4/LAYAR-TAHAP-4.md`.
- Jadwal yang dihentikan di daftar, baris 1.38 (R-1.1, AKSES-3): 58C 88129, 58BZ 88160, 58CZ 88198
- Tagihan yang dihentikan di daftar, baris 3.22 (TAG-16, TAG-2, AKSES-3): 63 87787, 63A 87864, 63Z 87944, 63AZ 88010, 63BZ 88075
- Layar yang diubah: 58B 84904, dan jumlah Keluar di Beranda 37091, 39846, 40102, 59211, 75073, 75155, 75237, 75319
- Hanya tautannya: 53A 82680, 53B 82715, 53BZ 85904, 58AZ 84944, 61B 85800, 61BZ 85995, 62B 86212, 62BZ 86399
