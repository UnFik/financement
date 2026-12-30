# Keputusan owner

Catatan jawaban owner dari sesi grill interaktif. Aturan sesi ada di `../CARA-KERJA.md`. Keputusan sebelum 23 Desember 2026 ada di `PRD.md` dan `design.md`.

## 23 Desember 2026: tagihan dan anggaran

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 1 | Hubungan tagihan dan anggaran | Membuat tagihan sekaligus membuat pos (kategori) yang masuk anggaran. Bedanya hanya tagihan punya jadwal. | 2.3, TAG-10 |
| 2 | Tagihan sejenis | Bawaannya pos baru, tetapi bisa digabung ke pos yang ada. | TAG-11 |
| 3 | Gabung ke pos yang sudah punya batas | Tanya saat menggabung: tambah batas atau tetap. | TAG-11 |
| 4 | Tagihan belum dibayar | Terpakai 0, dengan tanda belum dibayar dan jatuh temponya. | TAG-12 |
| 5 | Cicilan | Masuk pos secara penuh, pokok dan bunga. Laporan pengeluaran tetap hanya bunga. | TAG-13 |
| 6 | Tagihan tidak bulanan | Penuh di periode jatuh tempo. | TAG-14 |
| 7 | Batas untuk pos yang sudah punya batas | Arahkan ke Ubah batas. | ANG-9 |
| 8 | Tagihan kartu kredit | Tidak membuat pos, karena belanjanya sudah dihitung. Jadwal dan pengingat tetap ada. | TAG-15 |
| 9 | Tagihan dihentikan | Pos dan riwayat tetap. Tidak menambah batas mulai periode berikutnya. | TAG-16 |
| 10 | Desain dan prototype | Lanjut diubah mengikuti aturan ini. | - |
| 11 | Dibayar di periode yang berbeda dari jatuh temponya | Pembayaran masuk pos di periode jatuh tempo, bukan periode saat dibayar. | TAG-17 |
| 12 | Nominal yang berubah tiap bulan | Batas pos memakai nominal terakhir dengan tanda Perkiraan, lalu disesuaikan saat nominal diisi. | TAG-18 |
| 13 | Menandai tagihan kartu kredit | Lewat pilihan "Kartu kredit, tanpa pos" di Pos anggaran. Tidak ada kolom tambahan. | TAG-15 |
| 14 | Tagihan dibayar di periode lain, di Laporan | Masuk Laporan di periode saat dibayar, sesuai saldo dompet. Pos tetap di periode jatuh tempo. | TAG-17 |

## 23 Desember 2026: usulan PRD draf 3

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 15 | Pasar versi pertama | Indonesia dulu, dengan Bahasa Indonesia dan rupiah. Pilihan bahasa lain (i18n) menyusul. | P-4, UMUM-6 |
| 16 | Foto struk setelah dibaca | Dihapus, tetapi bisa disimpan. Pengaturannya ada di Preferensi. | P-6, STRUK-16 |
| 17 | Akun untuk foto struk | Wajib punya akun. Diperjelas di nomor 20: hanya untuk jalur server. | P-7, STRUK-15 |
| 18 | Jalur fitur AI | Dua pilihan di Preferensi untuk seluruh fitur AI: server aplikasi, atau kunci API sendiri dari penyedia yang cocok dengan format OpenAI. | AI-1 |
| 19 | PRD draf 3 | Disetujui. P-1 sampai P-3 boleh diputuskan nanti. | Status |

## 24 Desember 2026: fitur AI

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 20 | Akun dan batas pemakaian AI | Jalur server wajib akun dan dibatasi per akun. Kunci sendiri tanpa akun dan tanpa batas dari aplikasi. | AI-2 |
| 21 | Tempat menyimpan kunci API | Hanya di HP itu. Tidak ke server dan tidak ikut ekspor. Foto dikirim langsung ke penyedia AI. | AI-3 |
| 22 | Desain dan prototype fitur AI | Diubah sekarang. | - |
| 23 | Kunci lama saat pindah ke server | Tetap tersimpan di HP itu, tidak dipakai. | AI-8 |
| 24 | Rincian kunci API sendiri | Disetujui: periksa sambungan sebelum simpan, kunci tersamar dan bisa dihapus, izin terpisah per jalur, penjelasan saat kunci gagal, dan tidak pindah ke server otomatis. | AI-4 sampai AI-7 |
| 25 | Rincian foto struk dan bahasa | Disetujui: akun tidak otomatis menyalakan sinkronisasi, Simpan foto struk berlaku untuk struk berikutnya, dan teks disiapkan untuk bahasa lain. | STRUK-15, STRUK-16, UMUM-6 |

## 24 Desember 2026: pintu masuk dan catat transaksi

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 26 | Pintu masuk foto struk | Ikon kamera di layar Catat transaksi. | STRUK-17 |
| 27 | Pintu masuk Pengaturan | Ikon profil di kanan atas Beranda. Menu bawah tetap. | UMUM-7 |
| 28 | Pintu masuk fitur lain | Dompet bersama di halaman Dompet. Kategori, Transaksi rutin, dan Impor transaksi di Pengaturan, kelompok Pencatatan. | UMUM-7 |
| 29 | Pilih kategori dan Bagi kategori | Panel pilihan kategori ditambahkan, dengan baris "Bagi ke beberapa kategori". | R-4.1 |
| 30 | Baris Catatan di detail transaksi | Dihapus. Nama transaksi sudah cukup. | - |
| 31 | Lama simpan Tempat sampah | 30 hari, lalu terhapus permanen. Sisa hari ditampilkan. | CAT-6 |
| 32 | Pilihan jadwal tagihan | Sekali, bulanan, dan tahunan. | TAG-19 |
| 33 | Pintu masuk Dompet dan Kekayaan | Kartu Saldo pribadi di Beranda membuka Dompet. Kekayaan dibuka dari satu baris di halaman Dompet. | UMUM-7 |
| 34 | Ikon kamera saat jalur AI belum dipilih | Tanya di situ, lalu lanjut ke izin foto. Pilihannya disimpan. | AI-9 |
| 35 | Pos dari tagihan sekali bayar | Diarsipkan otomatis setelah periodenya lewat dan lunas. Riwayat tetap, dan bisa diaktifkan lagi. | TAG-20 |
| 36 | Tombol keluar | Keluar akun di halaman dari kartu akun di Pengaturan. Keluar dari dompet di bagian bawah halaman Anggota. | UMUM-7 |
| 37 | Cara masuk akun | Email dan kata sandi, ditambah lupa kata sandi lewat email. | SINK-11 |
| 38 | Tautan lupa kata sandi | Sekali pakai dan berlaku 1 jam. Halaman permintaannya selalu memberi jawaban yang sama. | SINK-11 |
| 39 | Syarat kata sandi | Diganti nomor 84. Sebelumnya: minimal 8 karakter. Kata sandi yang mudah ditebak ditolak, dan simbol atau huruf besar tidak wajib. | SINK-12 |
| 40 | HP lain setelah kata sandi diatur ulang | Semua HP lain dikeluarkan. Catatan di HP itu tetap ada, dan perubahan yang belum terkirim menunggu sampai masuk lagi. | SINK-13 |
| 41 | Pos sekali bayar yang diaktifkan lagi | Tetap aktif seperti kategori biasa, sampai pengguna mengarsipkannya sendiri. | TAG-20 |

## 24 Desember 2026: anggaran, pengingat, dan dompet bersama

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 42 | Batas awal tagihan baru yang nominalnya berubah | Pengguna mengisi perkiraan dan boleh melewatinya. Bila dilewati, pos tanpa batas sampai nominal pertama diisi. | TAG-18 |
| 43 | Pilihan pengingat tagihan | Tanpa pengingat, hari jatuh tempo, 1 hari, 3 hari, dan 7 hari sebelumnya. Pilih satu, bawaannya 3 hari. | TAG-21 |
| 44 | Tombol tutup kelebihan di Anggaran | Memindahkan batas dari kategori lain, hanya untuk periode ini, dengan konfirmasi. Kategori sumbernya bisa diganti. | ANG-10 |
| 45 | Masa berlaku undangan dompet bersama | 7 hari. | KEL-2 |
| 46 | Menutup dompet bersama | Hanya baca selama 30 hari, lalu dihapus permanen. Anggota diberi tahu, dan pemilik bisa membatalkan. | KEL-12 |
| 47 | Jumlah anggota dompet bersama | Paling banyak 6 orang, termasuk pemilik. | KEL-18 |
| 48 | Peringatan 80% saat hanya batasnya yang berubah | Tidak dikirim. Kategorinya tetap tampil di "Perlu ditindak", dan peringatan 100% tetap berlaku. | ANG-11 |
| 49 | Pengganti pemilik dompet bersama | Semua anggota boleh dipilih, termasuk Pembaca. Berlaku setelah ia menerima perannya. | KEL-12 |

## 24 Desember 2026: biaya masa uji

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 50 | Batas biaya server, email, dan AI selama masa uji | Paling banyak Rp200.000 per bulan. Menjadi patokan usulan teknologi. | P-8 |

## 24 Desember 2026: teknologi dan AI

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 51 | Teknologi, tempat server, dan biaya | Disetujui sesuai `USULAN-TEKNOLOGI.md`: aplikasi dengan Expo dan React Native, server Go dengan SQLite di Rumahweb, serta cadangan dan email di AWS Jakarta. Tahap 1 Rp0, lalu sekitar Rp141.600 per bulan mulai tahap 2. Folder kode dibuat di laptop ini, dan tahap 1 dimulai dengan data contoh. Harga dicek lagi sebelum membeli. | 8.3 |
| 52 | Penyedia AI di jalur server | SumoPod dengan model DeepSeek. | STRUK-9 |
| 53 | Batas foto struk di jalur server | 50 foto per akun per bulan. Biaya semua akun berhenti di Rp30.000 per bulan. Kunci sendiri tetap tanpa batas. | STRUK-14, AI-2 |

## 24 Desember 2026: tahap 1, Catat uang

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 54 | Lewati di layar perkenalan | Langsung membuat dompet Tunai berisi Rp 0. Saldo awalnya bisa diisi kapan saja dari halaman Dompet. | 2.1 |
| 55 | Daftar favorit | Terpisah untuk pengeluaran, pemasukan, dan transfer. | R-3.1, R-3.3 |
| 56 | Kategori bawaan | 13 kategori. Pengeluaran: Makan & Minum, Belanja Harian, Transportasi, Hiburan, Rumah, Kesehatan, Pendidikan, Biaya admin, dan Lainnya. Pemasukan: Gaji, Bonus, Hadiah, dan Lainnya. Pengguna bisa menambah dan mengganti nama. Biaya transfer masuk Biaya admin. | CAT-4, CAT-13 |
| 57 | Tanggal catatan | Tanggal setelah hari ini tidak bisa dipilih. Rencana ke depan dicatat lewat Tagihan di tahap 4. | 2.1, TGL-1 |
| 58 | Arsip dompet | Bisa diarsipkan hanya saat saldonya Rp 0. Dompet hilang dari daftar dan pilihan saat mencatat, catatan lamanya tetap ada, dan bisa diaktifkan lagi. Bila masih ada saldo, aplikasi meminta memindahkan atau menyesuaikannya dulu. | 2.1 |
| 59 | Kartu kredit dan Saldo pribadi | Tidak mengurangi Saldo pribadi. Kartu tampil di halaman Dompet dengan tulisan Terutang, misalnya "Terutang Rp 500.000". | UMUM-1, KAY-1 |
| 60 | Catatan sebelum tanggal saldo awal | Aplikasi memberi dua pilihan: ganti tanggal, atau majukan saldo awal ke tanggal catatan itu sehingga saldo sekarang tetap sama. | 4.4, IMP-9 |
| 61 | Biaya transfer mengikuti transfernya | Menghapus atau memulihkan transfer berlaku juga untuk biayanya. Mengetuk baris biaya membuka transfernya, dan biaya diubah dari sana. | 4.3, CAT-4 |
| 62 | Data di HP tidak bisa dibuka | Aplikasi menawarkan "Coba lagi" atau mulai baru. Mulai baru meminta konfirmasi dan menjelaskan bahwa data lama tidak bisa dibuka. Berkas lama tidak dihapus otomatis. | AMAN-1 |
| 63 | Ganti nama kategori | Catatan lama ikut memakai nama baru. | CAT-13 |
| 64 | Jumlah harian di Transaksi | Hanya pengeluaran yang dihitung. Pemasukan tampil di barisnya dengan tanda +. | 2.1 |
| 65 | Halaman setelah menyimpan | Pengeluaran, pemasukan, dan transfer memakai halaman hasil yang sama, dengan isi sesuai jenisnya. | 2.1 |
| 66 | Dompet yang terpilih saat mulai mencatat | Dompet terakhir untuk jenis catatan itu. Bila belum ada catatan, dompet pertama di daftar. | 2.1 |
| 67 | Urutan favorit | Yang terakhir dipakai di depan. Nama yang sama ditolak di daftar yang sama. | R-3.1, R-3.3 |
| 68 | Bagi kategori | Nominal diisi dulu, lalu dibagi ke minimal dua kategori berbeda sampai jumlahnya pas. Saringan per kategori hanya menghitung bagian kategori itu. | R-4.1, R-4.2 |
| 69 | Aturan dompet | Nama yang sama ditolak. Dompet biasa tidak bisa diubah menjadi Kartu kredit atau sebaliknya. Tanggal saldo awal diubah di Ubah dompet. Mengetuk saldo membuka rincian hitungannya. | 2.1, 4.4 |
| 70 | Aturan kategori | Nama yang sama ditolak di jenis yang sama, termasuk yang diarsipkan. Ikon dipilih dari kumpulan yang tersedia. Kategori aktif terakhir di satu jenis tidak bisa diarsipkan. Biaya admin boleh diganti nama atau diarsipkan, dan biaya transfer tetap masuk ke sana. | CAT-4, CAT-7 |
| 71 | Aturan mengisi catatan | Nama paling panjang 50 huruf. Rupiah bulat tanpa sen. Simpan di Bagi kategori kembali ke isian, lalu catatan disimpan dari sana. Jenis catatan tidak bisa diganti setelah tersimpan. | 2.1, CAT-2, R-4.2 |
| 72 | Dompet arsip berubah saldo | Bila mengubah, menghapus, atau memulihkan catatan lama membuat saldo dompet yang diarsipkan tidak lagi Rp0, perubahan tetap disimpan, dompetnya aktif lagi, dan pengguna diberi tahu. | 2.1, CAT-5, CAT-6 |
| 73 | Batas tanggal saldo awal | Di Ubah dompet, tanggal saldo awal sesudah catatan pertama dompet itu ditolak. Aplikasi menyebut tanggal catatan pertama sebagai batas paling akhir. | 2.1, 4.4 |
| 74 | Penyesuaian saldo tersimpan | Tidak bisa diubah. Pengguna membuat penyesuaian baru atau menghapus yang lama. | 4.4 |
| 75 | Penyesuaian di hitungan saldo | Halaman hitungan saldo memakai baris "Penyesuaian" tersendiri. Baris itu muncul hanya bila dompetnya punya penyesuaian. | 4.4 |
| 76 | Isi awal Bagi kategori | Kategori yang sudah dipilih di isian menjadi bagian pertama dengan nominal kosong. Bila belum ada kategori, halamannya mulai kosong. | R-4.1 |

## 27 Desember 2026: enkripsi end-to-end

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 77 | Enkripsi end-to-end | Dipakai untuk semua catatan yang disinkronkan sejak tahap 2, lalu dompet bersama di tahap 9. Catatan dikunci di HP, dan pengelola server tidak bisa membacanya. HP baru dibuka lewat QR dari HP lama atau kode pemulihan. Bila semua HP dan kode pemulihan hilang, datanya hilang permanen. Foto struk lewat server tidak termasuk, karena AI harus membacanya. Ini mengganti bagian nomor 51 yang menyebut pengelola server masih bisa membuka data. Teknologi dan biaya lainnya tetap. | SINK-14 sampai SINK-17, KEL-19, KEL-20, PRIV-7 |
| 78 | Menyimpan kode pemulihan | Wajib. Pengguna mengetik ulang sebagian kode sebelum catatan pertama dikirim, dan langkah ini tidak bisa dilewati. | SINK-15 |
| 79 | Kode baru dan mulai baru | Kode pemulihan baru bisa dibuat dari HP yang masih bisa membuka catatan, dan kode lama langsung tidak berlaku. Bila semua HP dan kode hilang, pengguna bisa mulai baru di akun yang sama setelah konfirmasi. | SINK-18, SINK-19 |
| 80 | Data dari server yang rusak atau diubah | HP menolaknya dan memberi tahu pengguna. Catatan di HP tidak berubah. | SINK-20 |
| 81 | Kode keamanan di dompet bersama | Dua anggota bisa mencocokkan kode, dan aplikasi memberi tahu bila kodenya berubah. Dibuat di tahap 9. | KEL-21 |

## 27 Desember 2026: layanan build Expo

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 82 | Layanan build Expo (EAS Build) | Boleh dipakai untuk merakit aplikasi uji. Owner sudah diberi tahu bahwa layanan ini perlu akun Expo dan kode dikirim ke server Expo. Aplikasi disimpan di akun pribadi `unfik`, bukan `unfiks-team`. Alat build di laptop hanya diberi izin untuk akun itu. Yang dibahas adalah paket gratis. Langganan berbayar, akun Apple Developer, dan pengiriman ke toko belum disetujui. | AMAN-1 |

## 27 Desember 2026: perubahan yang hilang di server

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 83 | Perubahan catatan yang hilang di server | HP mencoba memperbaikinya sendiri dulu dengan mengirim ulang. Bila tetap hilang, aplikasi memberi tahu pengguna bahwa sebagian perubahan dari HP lain belum diterima, dan HP mana asalnya. Catatan di HP tidak berubah. | SINK-21 |

## 28 Desember 2026: hasil riset praktik terbaik

Owner menyetujui saran di `RISET-PRAKTIK-BACKEND.md`, `RISET-PRAKTIK-MOBILE-DATA.md`, dan `RISET-PRAKTIK-MOBILE-UI.md`.

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 84 | Panjang kata sandi akun | Minimal 15 karakter, dan pengguna disarankan memakai kalimat. Simbol dan huruf besar tidak wajib. Kata sandi yang mudah ditebak tetap ditolak. Ini mengganti nomor 39. | SINK-12 |
| 85 | Hapus bagian di Bagi kategori | Tombol hapus selalu ada, juga saat tinggal dua bagian. Simpan tetap ditolak sampai ada minimal dua kategori. | R-4.1, R-4.2 |
| 86 | Lanjut ke layar tahap 1 | Perbaikan dari riset dikerjakan dulu. Sesudah lulus tes, tim membuat layar catat uang, dompet dan perkenalan, serta transaksi dan Beranda. Hanya data contoh, tanpa biaya dan tanpa unggahan. Penahanan 24 Desember 2026 dicabut. | 3 |
| 87 | Beda desain dan spesifikasi di layar tahap 1 | Ikut spesifikasi. Catatan di Beranda memakai tanda + atau −. Saat Transaksi kosong, pencarian, filter, dan tempat sampah tetap ada. Gambar desain yang disesuaikan. | UMUM-1, AKSES-1 |
| 88 | Mengubah belanja yang sudah dibagi | Mengetuk Kategori membuka pilihan kategori dulu. Dari sana pengguna bisa kembali ke satu kategori atau membuka Bagi kategori. | R-4.1 |
| 89 | Saldo di bawah Rp 0 | Di tahap 1, saldo awal dan saldo sebenarnya tidak bisa diisi di bawah Rp 0. Saldo tetap bisa minus karena catatan. | 4.4, CAT-1 |
| 90 | Membalik arah transfer | Ada tombol tukar di antara Dari dan Ke, di catat baru dan di Ubah transaksi. Satu dompet tetap tidak bisa dipakai di dua sisi. | CAT-3, CAT-5 |
| 91 | Berkas aplikasi untuk uji di HP | Dibuat di laptop ini, tanpa unggahan dan tanpa biaya. Alat Android boleh diunduh. Hanya data contoh. | 3 |
| 92 | Nama dompet sama dengan jenisnya | Ditulis sekali, bukan "Tunai" dua kali. Jenisnya tetap terlihat di Ubah dompet. | 2.1 |
| 93 | Salinan kode dan desain di luar laptop | Ke flashdisk atau hard disk milik owner. Tidak diunggah. Dibuat dan diperiksa saat alatnya tersambung. | 3 |
| 94 | Menutup catatan yang sudah diisi | Aplikasi bertanya "Buang isian ini?" bila ada isian atau perubahan, juga di Ubah transaksi dan lewat tombol kembali HP. Formulir yang masih kosong langsung tertutup. | AKSES-6 |
| 95 | Catatan bertanggal sesudah hari ini | Bisa terjadi saat zona waktu HP mundur. Catatan tetap boleh diubah. Tanggal hanya diperiksa bila tanggalnya diganti. Berlaku juga untuk tanggal saldo dompet. | TGL-1 |
| 96 | Catat transaksi dari halaman dompet | Dompet yang sedang dibuka langsung terpilih, untuk semua jenis catatan. | 2.1 |
| 97 | Tanggal lama | Tahun ditulis bila bukan tahun ini. | TGL-1 |
| 98 | Bulan baru yang masih kosong | Bila sudah pernah ada catatan, Transaksi menulis "Belum ada transaksi bulan ini." Pengguna baru tetap melihat "Catat pemasukan atau pengeluaran pertamamu." | UMUM-3 |
| 99 | Kartu kredit lebih bayar di Sesuaikan saldo | Ditulis "Lebih bayar tercatat Rp 50.000", bukan utang dengan tanda minus. | CAT-10 |
| 100 | Tanda di detail penyesuaian kartu kredit | Detail transaksi menulis "Rp 50.000, Utang naik" atau "Utang turun" tanpa tanda. Daftar Transaksi tetap memakai tanda. | PRD 4.4 |
| 101 | Salinan proyek di GitHub | Kode, desain, dan dokumen diunggah ke `github.com/UnFik/financement`. Repo tetap publik (jawaban owner, 29 Desember 2026), dengan rilis uji 0.1.0. Mengganti larangan unggah di nomor 91 dan 93 untuk repo ini saja. | 3 |

## 29 Desember 2026: sesi grill, pertanyaan yang masih terbuka

Diganti sebagian oleh sesi berikutnya: nomor 102 oleh 123 dan 124, nomor 103 oleh 126, waktu di nomor 113 oleh 130. Nomor 105 diperjelas oleh 125.

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 102 | Urutan sesudah tahap 1 | Owner menguji tahap 1 di HP, sementara tim menulis spesifikasi tahap 2. Kode tahap 2 menunggu owner menerima tahap 1. | 3 |
| 103 | Kunci aplikasi, ekspor, dan hapus semua data di HP | Dikerjakan tepat sebelum tahap 10. | AMAN-3, DATA-1, DATA-2, DATA-3, DATA-6 |
| 104 | Nama produk | **Financement**. Mengganti nama kerja "Personal Finance". | Judul PRD |
| 105 | Akun Rumahweb dan AWS | Ditunda. Belum ada akun atau biaya, jadi tahap 2 hanya bisa selesai sampai uji lokal. | 3 |
| 106 | Penerbit | Android memakai akun perorangan dulu. Badan hukum diputuskan lagi saat versi iPhone akan diajukan. | P-1 |
| 107 | Urutan rilis | Android lebih dulu, lalu iPhone. | P-2 |
| 108 | Model biaya | Catatan di HP gratis. Semua fitur server berbayar: sinkronisasi, cadangan, dompet bersama, dan foto struk lewat server. | P-3 |
| 109 | Pemeriksaan enkripsi dari luar tim | Tim mencari kisaran biaya sebelum tahap 10, lalu owner memutuskan. Belum ada yang dibeli. | AMAN-9 |
| 110 | Tahap pembayaran | Dibuat setelah tahap 9 dan diuji sebelum tahap 10. Selama masa uji semua fitur gratis. | 3 |
| 111 | Langganan berakhir | Sinkronisasi berhenti dan catatan di HP tetap ada. Salinan terkunci di server disimpan 90 hari, pengguna diberi tahu, lalu salinan itu dihapus. | Belum ada kode |
| 112 | Nama paket aplikasi | `com.unfik.financement`. | Belum ada kode |
| 113 | Pemeriksaan SumoPod | Menjelang tahap 8. Tim menyiapkan pesannya, owner mengirim, lalu hasilnya diuji dengan struk contoh. Bila gagal, owner diberi pilihan pengganti. | STRUK-9 |
| 114 | Batas biaya foto struk | Batas total Rp30.000 per bulan hanya berlaku selama masa uji. Setelah rilis, batasnya 50 foto per akun per bulan, dan batas total dihitung ulang dari pemasukan. | STRUK-14, AI-2 |
| 115 | Harga paket berbayar | Tim meriset harga aplikasi serupa dan biaya server per pengguna. Owner memilih angkanya sebelum pembayaran dibuat. | P-3 |
| 116 | Ikon aplikasi | Tim desain mengusulkan tiga ikon, lalu owner memilih satu. | Belum ada kode |
| 117 | Asumsi anggaran | Disetujui apa adanya. | ANG-10, ANG-11 |
| 118 | Asumsi tagihan | Disetujui apa adanya. | TAG-19, TAG-20, TAG-21 |
| 119 | Asumsi dompet bersama | Disetujui apa adanya, termasuk akun wajib untuk setiap anggota. | KEL-12, KEL-18, 5.1 |
| 120 | Asumsi dasar produk | Disetujui apa adanya: nama wajib untuk tiga jenis catatan, sasaran pengguna, dan masalah pengguna yang belum diuji lewat wawancara. | CAT-11, 1.2, 1.3 |

## 29 Desember 2026: sesi grill sampai MVP

MVP berarti tahap 1 sampai 9, ditambah pengaman sebelum dibagikan (nomor 126).

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 121 | Isi MVP | "Semua fitur + server". Pembayaran (nomor 110) dan rilis publik (tahap 10) tidak termasuk. | 3 |
| 122 | Pemakai MVP | Owner dan beberapa orang dekat. Berkas aplikasi dibagikan langsung, tanpa toko. | 3 |
| 123 | Uji | Kode baru berjalan bersamaan dengan uji tahap 1. QA yang menguji, bukan owner. Mengganti nomor 102. | 3 |
| 124 | Pemeriksaan owner | Sekali, saat MVP selesai. Perubahan OpenSpec baru diarsipkan setelah pemeriksaan itu. | 3 |
| 125 | Server | Lokal dulu, dan biaya tidak perlu dipikirkan sekarang. Rumahweb, AWS, dan domain dibahas lagi saat MVP siap dibagikan. | 3 |
| 126 | Data pemakai MVP | Uang sungguhan, setelah pengaman selesai: kunci aplikasi, ekspor, hapus semua data, penjelasan data, dan penilaian dampak UU PDP. Sampai saat itu hanya data contoh. Mengganti nomor 103. | 3, AMAN-3, DATA-1 sampai DATA-6 |
| 127 | Jenis HP MVP | Android saja. iPhone menyusul setelah MVP. | 3, P-2 |
| 128 | Cara kerja sampai MVP | Tim berjalan terus tahap demi tahap. Satu commit per tugas dengan akun git owner, lalu hasil setiap tahap di-push ke GitHub. Tim berhenti hanya bila ada keputusan yang belum terjawab, dan melapor setiap tahap. | - |
| 129 | Layar yang belum digambar | Tim desain memutuskan dengan komponen dan gaya yang sudah disetujui. Owner melihatnya di pemeriksaan akhir. | - |
| 130 | Foto struk di MVP | Dibuat dan diuji dengan layanan AI tiruan. Sebelum dibagikan, owner menyediakan akun SumoPod dan struk contoh untuk uji sungguhan. | STRUK-9, 3 |
| 131 | Mencatat pengembalian dana | Dari detail pengeluaran lewat "Catat pengembalian dana", dengan jumlah dan tanggal. Kategorinya sama, dan jumlahnya tidak melebihi belanja asli. | ANG-8 |
| 132 | Lupa PIN aplikasi | Buka dengan kunci layar HP, lalu buat PIN baru. | AMAN-3 |
| 133 | Bukti email | Akun bisa dibuat, tetapi sinkronisasi, dompet bersama, dan foto struk lewat server baru aktif setelah tautan di email dibuka. | SINK-22 |
| 134 | Laporkan masalah | Tombol di Pengaturan menyiapkan teks berisi versi aplikasi, jenis HP, dan kode masalah, tanpa nominal atau nama catatan. Pengguna mengirimnya sendiri. | UMUM-8 |
| 135 | Sinkronkan sekarang | Ada tombolnya. | SINK-8 |
| 136 | Salah kata sandi | Setelah 5 kali salah, tunggu 15 menit. | AMAN-4 |
| 137 | Jam pengingat tagihan | Pukul 09.00 waktu setempat HP. | TGL-3 |
| 138 | Kunci otomatis | Aplikasi terkunci lagi setelah 1 menit ditinggalkan. | AMAN-3 |
| 139 | Hapus akun | Dari aplikasi masuk MVP. Halaman web hapus akun dibuat sebelum tahap 10. | DATA-4, DATA-7 |

## 29 Desember 2026: pertanyaan dari tinjauan tahap 2

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 140 | Melepas satu HP | Dibuat di tahap 2. Ada daftar HP dan tombol "Lepas", dan kode pemulihan baru dibuat di langkah yang sama. | SINK-23 |
| 141 | Bentrok data | Aplikasi selalu bertanya, juga untuk dompet, kategori, dan favorit. Bila satu HP menghapus dan HP lain mengubah, versi yang diubah tetap tampil dengan tanda sampai pengguna memilih. | SINK-5, SINK-6 |
| 142 | Nama sama saat digabung | Simpan keduanya. Yang kedua diberi nama berbeda, misalnya "Tunai (2)". | SINK-7 |
| 143 | Catatan di HP setelah akun dihapus | Pengguna memilih menyimpan atau menghapus catatan di HP itu. HP lain tetap menyimpan catatannya. | DATA-4 |

Rincian teknis dari Tech Lead Manager, bisa diubah owner saat pemeriksaan MVP:

- Cadangan server disimpan paling lama 30 hari. Tautan bukti email berlaku 24 jam dan bisa diminta lagi. QR berlaku 5 menit.
- Mengatur ulang kata sandi lewat email mengakhiri masa tunggu 15 menit.
- Saat membuat akun dengan email yang sudah terdaftar, aplikasi langsung memberi tahu, dengan batas percobaan. Halaman lupa kata sandi tetap memberi jawaban yang sama.
- Kode pemulihan baru juga diketik ulang sebagian. Kode lama berhenti berlaku tepat setelah langkah itu berhasil.
- Kata sandi diminta sebelum menghubungkan HP baru, melepas HP, menghapus salinan di server, dan menghapus akun, karena kunci aplikasi belum ada di tahap 2.
- HP lain diberi tahu bila ada HP yang ditambahkan atau dilepas, dan bila kode pemulihan diganti.

## 29 Desember 2026: pertanyaan tahap 3, Anggaran

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 144 | Bulan gajian | Berlaku di semua halaman: Anggaran, Beranda, Transaksi, dan halaman dompet. | TGL-5, UMUM-1 |
| 145 | Awal bulan yang tanggalnya sudah lewat | Bulan baru mulai dari tanggal yang sudah lewat itu. Contoh: pada 26 Desember awal bulan diubah dari 1 ke 25, jadi ada periode 1 sampai 24 Desember dan 25 Desember sampai 24 Januari, masing-masing dengan batas penuh. | R-2.3 |
| 146 | Pengembalian dana untuk belanja yang dibagi | Pengguna memilih bagian yang uangnya kembali. | ANG-8, R-4.1 |
| 147 | Hapus batas | Boleh, dengan konfirmasi, untuk periode sekarang dan berikutnya. | ANG-12 |
| 148 | Push dan pesan commit | Setiap bagian OpenSpec yang lulus tes dan tinjauan langsung di-push ke cabang `develop`. `main` diisi setelah satu tahap lulus uji QA. Pesan commit memakai Conventional Commits, `tipe(lingkup): ringkasan`. Melengkapi nomor 128. | - |

Rincian teknis dari Tech Lead Manager, bisa diubah owner saat pemeriksaan MVP:

- Bila pengembalian dana lebih besar dari belanja kategori itu di periode yang sama, angkanya ditampilkan apa adanya. Contoh: batas Rp500.000 dan uang kembali Rp200.000 menampilkan sisa Rp700.000.
- Aturan bentrok data (nomor 141) juga berlaku untuk batas, pindah batas, awal bulan, dan pengembalian dana.
- Total per hari di Transaksi tetap hanya menghitung pengeluaran (nomor 64). "Keluar" di Beranda berkurang oleh pengembalian dana.
- Peringatan anggaran hanya muncul di dalam aplikasi, tanpa izin notifikasi.

## 30 Desember 2026: pertanyaan tahap 4, Tagihan

| No. | Topik | Keputusan owner | PRD |
|---|---|---|---|
| 149 | Cicilan tanpa catatan utang | Dihitung penuh sebagai uang keluar di tahap 4. Contoh: Rp620.000. Pokok dan bunga dipisah mulai tahap 5. | TAG-13 |
| 150 | Tagihan yang dilewati | Batas dari tagihan itu hilang untuk periode itu saja. | TAG-4 |
| 151 | Transaksi rutin yang tidak terjadi atau jumlahnya beda | Pengguna bisa mengubah jumlah saat konfirmasi, melewati satu periode, dan menghentikan jadwal. Tambahan kecil di luar PRD yang diizinkan owner. | R-1 |
| 152 | Peringatan untuk pos yang hanya berisi tagihan | Tidak ada, kecuali pemakaiannya lewat batas. | ANG-2, TAG-12 |
| 153 | Jenis transaksi rutin | Pemasukan dan transfer. Pengeluaran rutin memakai Tagihan. | R-1 |
| 154 | Tagihan yang salah dibuat | Tidak bisa dihapus, hanya dihentikan. | TAG-16 |
| 155 | Tanggal periode di Beranda | Ditampilkan bila awal bulan bukan tanggal 1. Contoh: "25 Nov – 24 Des". | UMUM-1, TGL-5 |
| 156 | Teks tempat sampah | "Terhapus permanen setelah 30 hari. Memulihkan mengembalikan saldo dan anggaran." | CAT-6 |
| 157 | Batalkan "Lewati periode ini" | Bisa. Periode yang dilewati dibuka dari riwayat dan kembali belum dibayar atau menunggu konfirmasi. | TAG-4, R-1 |

## Masih terbuka

Tidak ada yang menahan pembuatan kode sampai MVP di server lokal.

- AMAN-9: owner memutuskan sebelum tahap 10, setelah kisaran biayanya ada (nomor 109).
- Badan hukum untuk versi iPhone: sebelum pengajuan ke App Store (nomor 106).
- Akun Rumahweb dan AWS serta domain: sebelum fitur server dibagikan ke orang dekat (nomor 125).
- Harga paket berbayar: sebelum pembayaran dibuat (nomor 115).
- Ikon aplikasi: owner memilih satu nomor dari 18 usulan (nomor 116).
- SumoPod (nomor 52 dan 113) dipastikan sebelum MVP dibagikan (nomor 130): modelnya menerima gambar, tempat foto diproses diketahui, dan hasil bacanya cukup tepat.
