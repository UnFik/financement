# PRD: Aplikasi Keuangan Pribadi

| | |
|---|---|
| Status | **Disetujui owner** pada 23 Desember 2026 (draf 3), dengan rincian tambahan disetujui 24 Desember 2026. Enkripsi end-to-end ditambahkan 27 Desember 2026 (keputusan 77 sampai 81, dan 83). Diselaraskan dengan keputusan 102 sampai 147 pada 29 Desember 2026. Yang masih menunggu: AMAN-9 dan penerbit versi iPhone |
| Tanggal | 21 Desember 2026 |
| Penyusun | System Analysist, jawaban owner di draf 3 dimasukkan Tech Lead Manager |
| Nama produk | Financement |
| Teknologi | Disetujui owner pada 24 Desember 2026. Rinciannya di `USULAN-TEKNOLOGI.md` dan sengaja tidak dibahas di sini |

**Cara membaca label**

- **[Owner]**: sudah dijawab owner.
- **[Asumsi]**: tafsiran tim, bisa salah, perlu dikonfirmasi.
- **[Usulan]**: saran penyusun, berlaku sejak PRD disetujui pada 23 Desember 2026. Ini termasuk semua aturan dan kriteria terima tanpa label.
- **[Usulan baru]**: rincian yang ditambahkan setelah persetujuan itu dan belum disetujui owner. Per 27 Desember 2026 yang tersisa hanya AMAN-9.
- **Belum dicek**: kami tidak membuka sumber resminya, jadi jangan dianggap fakta.

Semua angka uang di dokumen ini adalah contoh karangan.

---

## 1. Masalah, pengguna, dan tujuan

### 1.1 Keputusan yang sudah ada

- Mulai dari nol, dengan repo dan PRD baru. **[Owner]**
- Pengguna: publik. **[Owner]**
- Versi pertama memuat empat area: catat uang, anggaran, tagihan, serta kekayaan. **[Owner]**
- Versi pertama juga memuat empat tambahan: impor transaksi dari berkas, laporan dan tren bulanan, foto struk otomatis, dan dompet bersama keluarga. **[Owner]**
- Perangkat: "Android dan iPhone saja". Aplikasi web tidak masuk versi pertama. **[Owner]**
- Data: "offline first tapi ada fitur sync ke server". Artinya, aplikasi tetap berfungsi tanpa internet dan bisa menyamakan data lewat server. **[Owner]**
- Catatan yang disinkronkan memakai enkripsi end-to-end sejak tahap 2: dikunci di HP pengguna, dan server tidak bisa membacanya. Rinciannya di SINK-14 sampai SINK-21. **[Owner]**
- Aplikasi bisa dipakai tanpa akun. Akun diperlukan hanya untuk sinkronisasi, cadangan, dompet bersama, dan foto struk lewat server aplikasi. **[Owner]**
- Dari hasil riset, empat fitur masuk versi pertama: transaksi berulang, awal bulan ikut gajian, transaksi favorit, dan bagi ke beberapa kategori (bagian 7). **[Owner]**
- Foto struk dibaca AI lewat jalur yang dipilih pengguna di Preferensi: server aplikasi, yang memerlukan akun, atau kunci API miliknya sendiri. Rinciannya di 2.11. **[Owner]**
- Versi pertama untuk Indonesia, dengan Bahasa Indonesia dan rupiah. Pilihan bahasa lain (i18n) menyusul. **[Owner]**
- Saldo dompet bersama tidak dihitung dalam total kekayaan pribadi. **[Owner]**
- Nama transaksi wajib diisi, untuk audit. Favorit hanya mengisi nama. **[Owner]**

### 1.2 Masalah

Ini dugaan awal, belum diuji lewat wawancara pengguna. **[Asumsi]**

1. Uang tersebar di tunai, rekening, dan dompet digital, sehingga sulit tahu total sebenarnya.
2. Orang baru sadar belanjanya berlebihan setelah uangnya habis.
3. Tagihan, langganan, dan cicilan terlewat karena tanggalnya berbeda-beda.
4. Utang dan tabungan dicatat terpisah, sehingga kemajuan keuangan tidak terlihat.
5. Keluarga sulit melihat belanja bersama tanpa ikut membuka keuangan pribadi masing-masing.

### 1.3 Pengguna sasaran

- **Utama:** orang dewasa di Indonesia yang mengatur uangnya sendiri, punya lebih dari satu tempat menyimpan uang, dan tidak paham istilah akuntansi.
- **Kedua:** orang yang sedang melunasi cicilan atau menabung untuk tujuan tertentu.
- **Ketiga:** pasangan atau keluarga dewasa yang mencatat uang belanja bersama, masing-masing dengan akun sendiri.
- **Belum dilayani:** usaha, akuntan, dan anak-anak.

### 1.4 Tujuan

| Tujuan | Tanda berhasil |
|---|---|
| Mencatat terasa ringan | Pengguna baru bisa menyimpan pengeluaran pertama tanpa bantuan |
| Angka bisa dipercaya | Saldo, anggaran, dan total kekayaan selalu bisa dihitung ulang dari catatan dengan hasil sama persis |
| Masalah terlihat lebih awal | Peringatan anggaran dan jatuh tempo muncul sebelum terlambat |
| Data tetap milik pengguna | Pengguna bisa mengekspor dan menghapus datanya sendiri |
| Bisa berbagi tanpa membuka semuanya | Anggota keluarga hanya melihat dompet yang memang dibagikan |

Target angka, misalnya jumlah pengguna aktif, belum ditetapkan karena belum ada data dasar.

### 1.5 Bukan tujuan versi pertama

- Memindahkan uang, membayar tagihan, atau menyimpan dana pengguna.
- Memberi pinjaman, atau menampilkan dan membandingkan produk keuangan.
- Memberi saran investasi atau menjalankan jual beli aset.
- Tersambung otomatis ke bank atau dompet digital.
- Menghitung atau melaporkan pajak.
- Menjadi pembukuan usaha.
- Menyediakan aplikasi web. Satu halaman web sederhana untuk permintaan hapus akun tetap ada (bagian 5.4).
- Membagikan anggaran, tagihan, tabungan, utang, atau investasi. Versi pertama hanya membagikan dompet dan laporannya. **[Usulan]**
- Banyak mata uang, harga saham langsung, dan widget layar utama. **[Usulan]**

Batas "**hanya mencatat**" ini penting. Selain menjaga lingkup, batas ini mengurangi kemungkinan aplikasi terkena aturan jasa keuangan (bagian 5.6).

---

## 2. Fitur per area

Kode seperti `CAT-1` dipakai untuk melacak setiap kriteria sampai ke pengujian.

### 2.1 Area A: catat uang masuk dan keluar

**Isi:** dompet (tunai, rekening bank, dompet digital, kartu kredit), kategori, uang masuk, uang keluar, transfer, cari dan saring, koreksi.

**Alur utama**

1. Pengguna membuat dompet dan mengisi saldo awal. Bila pengguna menekan "Lewati" di perkenalan, aplikasi langsung membuat dompet Tunai berisi Rp0. Saldo awalnya bisa diisi kapan saja dari halaman Dompet. **[Owner]**
2. Pengguna menekan "Catat", lalu mengisi nominal. Tanggal hari ini sudah terisi. Dompet yang terpilih adalah dompet terakhir untuk jenis catatan itu, atau dompet pertama di daftar bila belum ada catatan. **[Owner]**
3. Pengguna mengisi nama, dengan mengetik atau memilih favorit, lalu memilih kategori dan menyimpan.
4. Saldo dompet dan ringkasan bulan langsung berubah. Pengeluaran, pemasukan, dan transfer memakai halaman hasil yang sama, dengan isi sesuai jenisnya. **[Owner]**

**Aturan catatan**

- Tanggal setelah hari ini tidak bisa dipilih. Rencana ke depan dicatat lewat Tagihan di tahap 4. **[Owner]**
- Nama paling panjang 50 huruf. **[Owner]** Rincian teknis: batas ini berlaku juga untuk nama dompet, kategori, dan favorit.
- Jenis catatan tidak bisa diganti setelah tersimpan. **[Owner]**
- Jumlah harian di Transaksi hanya menghitung pengeluaran. Pemasukan tampil di barisnya dengan tanda +. **[Owner]**

**Aturan dompet**

- Nama dompet yang sama ditolak. **[Owner]**
- Dompet biasa tidak bisa diubah menjadi Kartu kredit, atau sebaliknya. **[Owner]**
- Tanggal saldo awal diubah di Ubah dompet. Mengetuk saldo membuka rincian hitungannya. **[Owner]**
- Tanggal saldo awal tidak bisa dipindah ke hari sesudah catatan pertama dompet itu. Aplikasi menolak dan menyebut tanggal catatan pertama sebagai batas paling akhir. **[Owner]** Rincian teknis: catatan di Tempat sampah tidak dihitung. Bila catatan yang dipulihkan lebih lama dari tanggal saldo awal, tanggal saldo awal mundur ke tanggal catatan itu dan jumlahnya tetap.
- Dompet hanya bisa diarsipkan saat saldonya Rp0. Dompet itu hilang dari daftar dan pilihan saat mencatat, catatan lamanya tetap ada, dan bisa diaktifkan lagi. Bila masih ada saldo, aplikasi meminta memindahkan atau menyesuaikannya dulu. **[Owner]**
- Bila mengubah, menghapus, atau memulihkan catatan lama membuat saldo dompet yang diarsipkan tidak lagi Rp0, perubahan tetap disimpan, dompet itu aktif lagi, dan pengguna diberi tahu. **[Owner]**

Rincian teknis: untuk dompet, kategori, dan favorit, nama dianggap sama bila hanya berbeda huruf besar kecil atau spasi di tepinya. Contoh: "BCA" sama dengan " bca ".

**Kriteria terima**

| Kode | Kriteria |
|---|---|
| CAT-1 | Dompet bersaldo awal Rp100.000, lalu dicatat keluar Rp25.500. Saldo menjadi tepat Rp74.500. |
| CAT-2 | Nominal kosong, nol, atau bukan angka ditolak. Pesan menyebut kolom yang salah, dan isian lain tidak hilang. Nominal diisi dalam rupiah bulat tanpa sen. **[Owner]** |
| CAT-3 | Transfer Rp50.000 dari dompet A ke B mengurangi A, menambah B, dan tidak mengubah total uang masuk atau keluar. |
| CAT-4 | Transfer Rp50.000 dengan biaya Rp2.500 mengurangi A Rp52.500 dan menambah B Rp50.000. Hanya Rp2.500 yang dihitung sebagai pengeluaran, di kategori Biaya admin. **[Owner]** Biaya admin boleh diganti nama atau diarsipkan, dan biaya transfer tetap masuk ke sana. **[Owner]** |
| CAT-5 | Mengubah nominal, tanggal, kategori, atau dompet memperbarui semua saldo, anggaran, dan ringkasan terkait. |
| CAT-6 | Transaksi yang dihapus bisa dipulihkan selama 30 hari, lalu terhapus permanen. Tempat sampah menampilkan sisa harinya. **[Owner]** Setelah dipulihkan, semua angka sama dengan sebelum dihapus. |
| CAT-7 | Kategori yang pernah dipakai bisa diarsipkan. Transaksi lama tetap menampilkan nama kategorinya. Kategori aktif terakhir di satu jenis tidak bisa diarsipkan. **[Owner]** Nama yang sama ditolak di jenis yang sama, termasuk yang diarsipkan. Ikon dipilih dari kumpulan yang tersedia. **[Owner]** |
| CAT-8 | Menekan tombol simpan dua kali dengan cepat hanya membuat satu transaksi. |
| CAT-9 | Tanpa internet, pengguna tetap bisa mencatat, mengubah, dan menghapus. Bila sinkronisasi aktif, catatan tidak hilang dan tidak ganda saat tersambung lagi. |
| CAT-10 | Belanja dengan kartu kredit dihitung sebagai pengeluaran sekali, saat belanja. Membayar tagihan kartunya dicatat sebagai transfer, bukan pengeluaran kedua. |
| CAT-11 | Nama transaksi wajib diisi dengan teks bebas. Nama kosong atau hanya spasi ditolak dengan aturan pesan CAT-2. **[Owner]** Berlaku untuk pengeluaran, pemasukan, dan transfer yang dicatat manual. **[Owner]** |
| CAT-12 | Mengetuk judul di atas layar catat membuka pilihan Pengeluaran, Pemasukan, dan Transfer, masing-masing dengan ikon. Ikon ganti ada di kanan judul. **[Owner]** Mengganti jenis tidak menghapus nominal, nama, dan tanggal. **[Usulan]** |
| CAT-13 | Pengeluaran dan pemasukan tidak bisa disimpan tanpa kategori. Pesannya mengikuti CAT-2. **[Usulan]** Kategori bawaan pengeluaran: Makan & Minum, Belanja Harian, Transportasi, Hiburan, Rumah, Kesehatan, Pendidikan, Biaya admin, dan Lainnya. Kategori bawaan pemasukan: Gaji, Bonus, Hadiah, dan Lainnya. Pengguna bisa menambah dan mengganti nama. **[Owner]** Setelah kategori diganti nama, catatan lama ikut memakai nama baru. **[Owner]** |

### 2.2 Area B: anggaran bulanan

**Isi:** batas belanja per kategori setiap bulan, sisa anggaran, peringatan.

**Alur utama**

1. Pengguna memilih kategori dan mengisi batas bulanan.
2. Setiap pengeluaran mengurangi sisa anggaran. Pokok cicilan juga mengurangi sisa pos cicilannya (TAG-13).
3. Aplikasi memberi peringatan saat mendekati dan melewati batas.
4. Bulan berikutnya, pengguna bisa memakai batas yang sama atau mengubahnya.

**Kriteria terima**

| Kode | Kriteria |
|---|---|
| ANG-1 | Batas Rp1.000.000 dan pengeluaran Rp250.000 menampilkan terpakai 25% dan sisa Rp750.000. |
| ANG-2 | Dengan ambang bawaan 80% dan 100%, setiap ambang memberi satu peringatan per kategori per bulan, bukan setiap transaksi. |
| ANG-3 | Bila satu transaksi melewati 80% dan 100% sekaligus, hanya peringatan tertinggi yang dikirim. |
| ANG-4 | Pengeluaran melebihi batas tetap bisa disimpan. Kelebihannya terlihat jelas, tidak hanya lewat warna. |
| ANG-5 | Transfer antardompet tidak mengurangi anggaran. |
| ANG-6 | Memindahkan transaksi ke bulan atau kategori lain memperbarui kedua anggaran terkait. |
| ANG-7 | Mengubah batas bulan ini tidak mengubah batas bulan yang sudah lewat. |
| ANG-8 | Pengembalian dana untuk suatu pengeluaran mengurangi angka terpakai di kategori yang sama, dan tidak dihitung sebagai pendapatan. Dicatat dari detail pengeluaran lewat "Catat pengembalian dana", dengan jumlah dan tanggal. Jumlah semua pengembalian tidak melebihi belanja aslinya. Untuk belanja yang dibagi, pengguna memilih bagian yang uangnya kembali. **[Owner]** |
| ANG-9 | Menambah batas untuk pos yang sudah punya batas di periode yang sama membuka "Ubah batas" beserta pemakaiannya. Tidak pernah ada dua batas untuk satu pos dalam satu periode. **[Owner]** |
| ANG-10 | Bila satu kategori melebihi batas, tombol di halaman Anggaran bisa memindahkan batas dari kategori lain untuk periode ini saja. Ada konfirmasi, kategori sumbernya bisa diganti, dan saldo dompet serta transaksi tidak berubah. Contoh: Makan & Minum lebih Rp180.000, jadi batasnya naik dari Rp2.500.000 menjadi Rp2.680.000 dan batas Hiburan turun dari Rp1.000.000 menjadi Rp820.000. **[Owner]** Kategori sumber hanya bisa dipilih bila sisanya cukup, dan "Salin dari bulan lalu" memakai batas sebelum dipindah. **[Owner]** |
| ANG-11 | Bila pemakaian melewati 80% hanya karena batasnya dipindahkan atau diturunkan pengguna, peringatan 80% tidak dikirim. Kategorinya tetap tampil di "Perlu ditindak", dan peringatan 100% tetap berlaku. Contoh: batas Transportasi turun dari Rp1.200.000 menjadi Rp1.020.000, jadi pemakaiannya naik dari 72% menjadi 84%. **[Owner]** Transaksi berikutnya di kategori itu juga tidak memunculkan peringatan 80% lagi di periode yang sama. **[Owner]** |
| ANG-12 | Batas periode sekarang dan berikutnya bisa dihapus lewat "Hapus batas" dengan konfirmasi. Transaksi, saldo, dan batas lain tidak berubah. **[Owner]** |

Aturan awal: sisa anggaran **tidak** otomatis pindah ke bulan berikutnya. **[Usulan]**

### 2.3 Area C: tagihan, langganan, cicilan, dan pengingat

Tagihan adalah pos anggaran yang punya jadwal. Membuat tagihan sekaligus membuat pos (kategori) yang masuk anggaran. **[Owner]**

**Isi:** kewajiban sekali atau berulang, nominal tetap atau berubah, tanggal jatuh tempo, pengingat, tanda sudah dibayar.

**Alur utama**

1. Pengguna menambah tagihan: nama, nominal, pos anggaran, tanggal jatuh tempo, pengulangan, dan waktu pengingat. Bawaannya, pos baru dibuat dengan nama tagihan. **[Owner]**
2. Tagihan muncul di daftar "Akan jatuh tempo".
3. Pengguna mendapat pengingat, membayar di luar aplikasi, lalu menekan "Sudah dibayar".
4. Aplikasi menawarkan pencatatan pengeluaran dari dompet yang dipilih, lalu menyiapkan jadwal berikutnya.

**Kriteria terima**

| Kode | Kriteria |
|---|---|
| TAG-1 | Tagihan bulanan tanggal 31 jatuh pada hari terakhir di bulan yang lebih pendek, lalu kembali ke tanggal 31 di bulan yang memilikinya. |
| TAG-2 | Menekan "Sudah dibayar" membuat paling banyak satu transaksi dan hanya melunasi satu periode. |
| TAG-3 | Membatalkan tanda bayar mengembalikan status tagihan dan membatalkan transaksi yang dibuat bersamanya. |
| TAG-4 | Tagihan lewat tanggal tetap tampil sebagai "Terlambat" sampai dibayar atau dilewati oleh pengguna. |
| TAG-5 | Bila izin notifikasi ditolak, daftar jatuh tempo di dalam aplikasi tetap lengkap, dan aplikasi menjelaskan akibatnya. |
| TAG-6 | Mengubah tagihan berulang menanyakan cakupannya: hanya periode ini, atau periode ini dan seterusnya. Riwayat pembayaran tidak berubah. |
| TAG-7 | Cicilan 12 kali berhenti setelah pembayaran ke-12, dan sisa cicilan selalu benar. |
| TAG-8 | Pembayaran sebagian menampilkan sisa yang belum dibayar, dan tagihan belum berstatus lunas. |
| TAG-9 | Secara bawaan, notifikasi di layar terkunci tidak menampilkan nominal. |
| TAG-10 | Membuat tagihan Listrik Rp485.000 tanpa memilih pos membuat pos Listrik dengan batas Rp485.000 di periode jatuh temponya. Pembayarannya otomatis masuk ke pos itu. **[Owner]** |
| TAG-11 | Pengguna bisa memasukkan tagihan ke pos yang sudah ada. Bila pos hanya berisi tagihan, batasnya adalah jumlah tagihan di dalamnya pada periode itu. Bila pos sudah punya batas buatan pengguna, aplikasi bertanya: tambah batas, atau tetap. Contoh: Listrik Rp485.000 masuk pos Rumah berbatas Rp1.000.000 menjadi Rp1.485.000 atau tetap Rp1.000.000. **[Owner]** |
| TAG-12 | Sebelum dibayar, tagihan belum dihitung terpakai. Posnya menampilkan "Belum dibayar" dan tanggal jatuh temponya. Setelah dibayar, nominal yang dibayar dihitung terpakai. **[Owner]** |
| TAG-13 | Cicilan masuk pos secara penuh. Contoh: cicilan Rp620.000 dengan pokok Rp500.000 dan bunga Rp120.000 memakai Rp620.000 di pos, sedangkan laporan pengeluaran tetap hanya menghitung Rp120.000 (KAY-4). **[Owner]** Layar menjelaskan perbedaan kedua angka itu. **[Usulan]** |
| TAG-14 | Tagihan yang tidak bulanan masuk anggaran penuh di periode jatuh temponya. Contoh: pajak kendaraan Rp1.200.000 per tahun tidak dibagi 12. **[Owner]** |
| TAG-15 | Pembayaran tagihan kartu kredit tidak membuat pos, karena belanjanya sudah dihitung saat terjadi (CAT-10). Pengguna menandainya lewat pilihan "Kartu kredit, tanpa pos" di kolom Pos anggaran, tanpa kolom tambahan. **[Owner]** |
| TAG-16 | Menghentikan tagihan tidak menghapus pos dan riwayatnya. Tagihan itu tidak lagi menambah batas di periode berikutnya. **[Owner]** |
| TAG-17 | Pembayaran tagihan dihitung di pos pada periode jatuh temponya, bukan periode saat dibayar. Contoh: dengan awal tanggal 25, cicilan jatuh tempo 31 Desember yang dibayar 21 Desember masuk periode 25 Desember sampai 24 Januari. Laporan dan saldo dompet tetap mengikuti tanggal dibayar (R-2.1), jadi angka pos dan laporan bisa berbeda. **[Owner]** |
| TAG-18 | Untuk tagihan yang nominalnya berubah, batas pos memakai nominal terakhir dengan tanda "Perkiraan". Contoh: Listrik bulan lalu Rp485.000 membuat batas sementara Rp485.000. Batas disesuaikan saat nominal bulan ini diisi. Tagihan baru yang belum punya nominal terakhir menyediakan kolom perkiraan yang boleh dilewati. Bila diisi, angkanya menjadi batas pos dengan tanda "Perkiraan". Bila dilewati, pos dibuat tanpa batas sampai nominal pertama diisi. **[Owner]** |
| TAG-19 | Baris Jadwal di Tambah tagihan membuka pilihan Sekali, Bulanan, dan Tahunan. **[Owner]** Tagihan tahunan tanggal 29 Februari jatuh pada 28 Februari di tahun biasa, sejalan dengan TAG-1. **[Owner]** |
| TAG-20 | Pos baru dari tagihan sekali bayar diarsipkan otomatis setelah periodenya lewat dan tagihannya lunas. Pos itu tidak muncul lagi di anggaran dan pilihan kategori, tetapi riwayat dan laporan tetap menampilkan namanya (CAT-7), dan pengguna bisa mengaktifkannya lagi di Kategori. Pos yang diaktifkan lagi menjadi kategori biasa dan tidak diarsipkan otomatis lagi. Contoh: pos Servis motor. **[Owner]** Pos lama yang dipilih pengguna, atau pos yang sudah dipakai untuk catatan lain, tidak ikut diarsipkan. **[Owner]** |
| TAG-21 | Setiap tagihan, termasuk sekali bayar, punya satu pengingat dengan lima pilihan: tanpa pengingat, hari jatuh tempo, 1 hari, 3 hari, atau 7 hari sebelumnya. Bawaannya 3 hari. **[Owner]** Untuk tagihan sekali bayar, pilihan yang waktunya sudah lewat tidak bisa dipilih, dan bawaannya menjadi pilihan terdekat yang masih bisa dikirim. Contoh: jatuh tempo 2 hari lagi memakai 1 hari sebelumnya. **[Owner]** |

Pengingat memakai kata "sekitar", bukan menjanjikan menit yang tepat. Di Android 14, izin alarm tepat waktu [tidak lagi diberikan otomatis](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms) ke kebanyakan aplikasi yang baru dipasang. Mulai Android 13, notifikasi juga [memerlukan izin pengguna](https://developer.android.com/develop/ui/compose/notifications/notification-permission). Di iPhone, notifikasi juga [memerlukan izin pengguna](https://developer.apple.com/documentation/usernotifications/asking-permission-to-use-notifications). Ketepatan waktu pengingat di iPhone **belum dicek**. Pengingat perlu diuji di HP asli.

### 2.4 Area D: tabungan, utang, investasi, dan total kekayaan

**Isi:** target tabungan, utang dan piutang, nilai investasi yang diisi sendiri, total kekayaan.

**Alur utama**

1. Pengguna membuat target tabungan, lalu menyisihkan uang dari dompet.
2. Pengguna mencatat utang atau piutang beserta sisanya. Utang bisa dihubungkan dengan cicilan di Area C.
3. Pengguna mencatat investasi dan memperbarui nilainya sendiri.
4. Aplikasi menampilkan total kekayaan dan rinciannya.

**Kriteria terima**

| Kode | Kriteria |
|---|---|
| KAY-1 | Total kekayaan = saldo dompet + piutang + nilai investasi - utang. Saldo dompet di rumus ini tidak termasuk kartu kredit, karena tagihan kartu yang terutang sudah masuk ke utang (KAY-5), dan tidak termasuk dompet bersama (KEL-14). Kartu kredit tampil di halaman Dompet dengan tulisan Terutang, misalnya "Terutang Rp500.000". **[Owner]** Setiap angka bisa dibuka sampai catatan asalnya. |
| KAY-2 | Saldo dompet Rp5.000.000, dengan Rp1.000.000 disisihkan untuk target tabungan, tetap dihitung Rp5.000.000, bukan Rp6.000.000. |
| KAY-3 | Jumlah yang disisihkan tidak boleh melebihi saldo dompet tanpa peringatan yang jelas. |
| KAY-4 | Membayar cicilan Rp500.000 yang terdiri dari pokok Rp450.000 dan bunga Rp50.000 mengurangi dompet Rp500.000 dan utang Rp450.000. Hanya Rp50.000 yang dihitung sebagai pengeluaran. |
| KAY-5 | Utang yang terhubung dengan cicilan hanya dihitung sekali di total kekayaan. Saldo kartu kredit yang terutang dihitung sebagai utang. |
| KAY-6 | Setiap nilai investasi menampilkan tanggal pembaruan terakhir. Nilai lama diberi tanda dan tidak disebut harga terkini. |
| KAY-7 | Membeli investasi dari dompet dihitung sebagai pemindahan aset. Perubahan nilainya mengubah kekayaan, tetapi tidak dihitung sebagai pendapatan. |
| KAY-8 | Utang tidak bisa dibayar melebihi sisanya tanpa konfirmasi, dan sisa utang tidak pernah menjadi minus. |

Bila pengguna hanya mencatat cicilan tanpa sisa utangnya, seluruh pembayaran dihitung sebagai pengeluaran. Aplikasi perlu menjelaskan pilihan ini dengan bahasa sederhana.

### 2.5 Bagian bersama

| Kode | Kriteria |
|---|---|
| UMUM-1 | Halaman utama menampilkan total saldo pribadi, uang masuk dan keluar bulan ini, anggaran yang perlu perhatian, dan jatuh tempo terdekat. Kartu kredit tidak mengurangi total saldo pribadi. **[Owner]** |
| UMUM-2 | Pengguna bisa mulai mencatat tanpa harus mengisi anggaran, tagihan, atau investasi. |
| UMUM-3 | Halaman kosong menjelaskan satu langkah berikutnya dan tidak menampilkan data palsu seolah-olah milik pengguna. |
| UMUM-4 | Data yang sama menghasilkan angka yang sama di Android dan iPhone. |
| UMUM-5 | Bila dua perangkat mengubah catatan yang sama, tidak ada perubahan yang hilang diam-diam. Rinciannya ada di SINK-5 dan SINK-6. |
| UMUM-6 | Versi pertama berbahasa Indonesia. Semua teks, tanggal, dan angka disiapkan sejak tahap 1 agar bahasa lain bisa ditambahkan tanpa mengubah catatan pengguna. **[Owner]** |
| UMUM-7 | Setiap fitur punya tombol masuk yang terlihat. Pengaturan dibuka dari ikon profil di kanan atas Beranda. Kategori, Transaksi rutin, dan Impor transaksi ada di Pengaturan, kelompok Pencatatan. Dompet dibuka dari kartu Saldo pribadi di Beranda. Kekayaan dan Dompet bersama dibuka dari halaman Dompet. Keluar akun ada di halaman yang terbuka dari kartu akun di Pengaturan, dan Keluar dari dompet ada di bagian bawah halaman Anggota. **[Owner]** |
| UMUM-8 | "Laporkan masalah" di Pengaturan menyiapkan teks berisi versi aplikasi, jenis HP, dan kode masalah. Teks itu tidak memuat nominal, nama dompet, atau nama catatan, dan pengguna mengirimnya sendiri. **[Owner]** |

### 2.6 Akun, cadangan, dan sinkronisasi

**Alur utama**

1. Pengguna langsung memakai aplikasi tanpa akun.
2. Saat ingin mencadangkan atau memakai HP kedua, pengguna membuat akun dan menyetujui pengiriman data ke server.
3. Aplikasi menampilkan kode pemulihan, dan pengguna menyimpannya.
4. Aplikasi mengunci lalu mengirim catatan yang sudah ada, dan menampilkan status sinkronisasi.
5. Pengguna masuk di HP kedua, membuka catatannya dengan memindai QR dari HP lama atau mengetik kode pemulihan, lalu melihat catatan yang sama.

**Kriteria terima**

| Kode | Kriteria |
|---|---|
| SINK-1 | Tanpa akun dan dalam mode pesawat, pengguna bisa mencatat, mengatur anggaran dan tagihan, melihat kekayaan dan laporan, serta mengimpor berkas. |
| SINK-2 | HP A punya 40 catatan sebelum akun dibuat. Setelah sinkronisasi selesai, HP B menampilkan 40 catatan yang sama dengan saldo sama persis. |
| SINK-3 | Tanpa internet, HP A menambah 10 catatan dan HP B menambah 5. Setelah keduanya tersambung, kedua HP memiliki 15 catatan baru itu, tanpa yang ganda. |
| SINK-4 | Bila pengiriman terputus lalu diulang, setiap catatan tetap tersimpan satu kali. |
| SINK-5 | Catatan Rp20.000 diubah offline menjadi Rp25.000 di HP A dan Rp30.000 di HP B. Kedua versi disimpan, dan pengguna diminta memilih. Sebelum dipilih, semua HP yang sudah tersambung memakai versi yang lebih dulu diterima server dan menandai catatan itu. Aturan yang sama berlaku untuk dompet, kategori, dan favorit. **[Owner]** |
| SINK-6 | Bila satu HP menghapus catatan dan HP lain mengubahnya secara offline, catatan tidak hilang diam-diam. Pengguna memilih hapus atau pertahankan. Sebelum dipilih, versi yang diubah tetap tampil dengan tanda di semua HP. **[Owner]** |
| SINK-7 | Masuk akun di HP yang sudah berisi catatan lain menampilkan jumlah catatan di HP dan di akun. Pengguna memilih gabungkan atau batal, dan tidak ada data yang dihapus sebelum pilihan dibuat. Bila dompet, kategori buatan sendiri, atau favorit di kedua sisi bernama sama, keduanya disimpan. Yang kedua diberi nama berbeda, misalnya "Tunai (2)", dan pengguna bisa menggantinya. **[Owner]** |
| SINK-8 | Aplikasi menampilkan waktu sinkronisasi terakhir dan jumlah perubahan yang belum terkirim. Ada tombol "Sinkronkan sekarang". **[Owner]** |
| SINK-9 | Keluar dari akun saat ada perubahan yang belum terkirim menampilkan peringatan dan jumlahnya. Pengguna memilih menyimpan atau menghapus data pribadi di HP itu. |
| SINK-10 | Pengguna bisa berhenti sinkronisasi dan menghapus salinan data pribadinya di server, sementara catatan pribadi di HP tetap ada. |
| SINK-11 | Akun memakai email dan kata sandi. Pengguna yang lupa kata sandi bisa mengatur ulang lewat email. **[Owner]** Halaman permintaannya menampilkan jawaban yang sama, baik email itu terdaftar maupun tidak. Tautannya hanya bisa dipakai sekali dan berlaku 1 jam. **[Owner]** |
| SINK-12 | Kata sandi minimal 15 karakter, dan pengguna disarankan memakai kalimat. Kata sandi yang mudah ditebak ditolak dengan penjelasan. Simbol dan huruf besar tidak wajib. **[Owner]** |
| SINK-13 | Setelah kata sandi diatur ulang, semua HP lain dikeluarkan dari akun. Catatan di HP itu tetap ada, dan perubahan yang belum terkirim menunggu sampai pengguna masuk lagi. **[Owner]** |
| SINK-14 | Semua data yang disinkronkan, termasuk foto struk yang disimpan, dikunci di HP sebelum dikirim (enkripsi end-to-end). Server dan pengelolanya tidak bisa membaca nominal, nama, kategori, dompet, atau tanggalnya. Ini berlaku untuk semua pengguna yang menyalakan sinkronisasi. **[Owner]** Diuji dengan catatan contoh "Kopi" Rp20.000: isinya tidak ditemukan di basis data, log, maupun cadangan server. |
| SINK-15 | Saat sinkronisasi pertama kali dinyalakan, aplikasi membuat kode pemulihan acak dan meminta pengguna menyimpannya. Aplikasi menjelaskan bahwa bila semua HP dan kode ini hilang, catatan di server tidak bisa dibuka lagi oleh siapa pun. **[Owner]** Catatan baru dikirim setelah pengguna mengetik ulang sebagian kode itu, dan langkah ini tidak bisa dilewati. **[Owner]** |
| SINK-16 | Di HP baru, setelah masuk akun, catatan dibuka dengan salah satu cara: HP lama memindai QR di HP baru, atau pengguna mengetik kode pemulihan. **[Owner]** Sebelum itu, HP baru menjelaskan bahwa catatannya masih terkunci dan tidak menampilkan angka apa pun. Bila HP baru sudah berisi catatan, SINK-7 berlaku setelah catatan akun terbuka. |
| SINK-17 | Mengatur ulang kata sandi lewat email memulihkan akun, bukan isi catatan. **[Owner]** Hal ini dijelaskan di halaman atur ulang. Di HP yang masih menyimpan catatannya, catatan langsung terbuka lagi setelah masuk. Di HP lain, SINK-16 berlaku. |
| SINK-18 | Bila semua HP dan kode pemulihan hilang, aplikasi menjelaskan bahwa catatan lama tidak bisa dibuka, juga oleh tim. Pengguna bisa mencoba lagi nanti atau mulai baru di akun yang sama. Salinan terkunci di server baru dihapus setelah konfirmasi. **[Owner]** |
| SINK-19 | Dari HP yang masih bisa membuka catatan, pengguna bisa membuat kode pemulihan baru setelah melewati kunci aplikasi atau kata sandi. Kode lama langsung tidak berlaku. **[Owner]** Ini terjadi begitu pengguna selesai mengetik ulang sebagian kode baru, supaya ia tidak kehilangan kedua kode bila berhenti di tengah. **[Asumsi]** |
| SINK-20 | Bila data dari server rusak atau diubah pihak lain, HP menolaknya dan memberi tahu pengguna. Catatan di HP tidak berubah, dan catatan lain tetap tersinkron. **[Owner]** |
| SINK-21 | Bila ada perubahan catatan yang hilang di server, HP mencoba memperbaikinya sendiri dulu dengan mengirim ulang. Bila tetap hilang, aplikasi memberi tahu pengguna bahwa sebagian perubahan dari HP lain belum diterima, dan menyebut HP asalnya. Catatan di HP tidak berubah. **[Owner]** |
| SINK-22 | Sinkronisasi, dompet bersama, dan foto struk lewat server baru aktif setelah pengguna membuka tautan bukti di emailnya. Membuat akun dan memakai catatan di HP tidak menunggu langkah ini. **[Owner]** |
| SINK-23 | Pengguna bisa melihat daftar HP yang bisa membuka catatannya dan melepas satu HP, misalnya HP yang hilang. HP itu dikeluarkan dari akun dan tidak bisa membuka data baru. Kode pemulihan baru dibuat di langkah yang sama. Aplikasi menjelaskan bahwa data yang sudah ada di HP itu tidak bisa ditarik. **[Owner]** HP lain diberi tahu bila ada HP yang ditambahkan atau dilepas, dan bila kode pemulihan diganti. **[Asumsi]** |

### 2.7 Impor transaksi dari berkas

**Isi:** berkas tabel CSV dan Excel. **[Usulan]** PDF dan foto rekening belum termasuk.

**Alur utama**

1. Pengguna memilih berkas dan dompet tujuan.
2. Aplikasi menebak kolom tanggal, nominal, arah uang, dan keterangan. Pengguna bisa memperbaikinya.
3. Pratinjau menampilkan baris siap, baris bermasalah, dan baris yang mungkin ganda.
4. Pengguna menekan "Impor", lalu melihat hasilnya. Satu impor bisa dibatalkan sekaligus.

**Kriteria terima**

| Kode | Kriteria |
|---|---|
| IMP-1 | Berkas 10 baris dengan 2 tanggal rusak menampilkan 8 baris siap dan 2 bermasalah, lengkap dengan nomor baris dan alasannya. Tidak ada yang tersimpan sebelum dikonfirmasi. |
| IMP-2 | Dompet bersaldo Rp500.000 menerima 8 baris berisi masuk Rp3.000.000 dan keluar Rp1.250.000. Saldonya menjadi tepat Rp2.250.000. |
| IMP-3 | "25.500" dan "25.500,00" terbaca sebagai Rp25.500 bila berkas memakai format angka Indonesia. Bila format angka atau urutan hari dan bulan meragukan, misalnya 03/04/2026, aplikasi bertanya dan tidak menebak diam-diam. |
| IMP-4 | Mengimpor berkas yang sama dua kali menandai ke-8 barisnya sebagai "mungkin ganda". Secara bawaan baris itu tidak dipilih, sehingga tidak ada transaksi baru. |
| IMP-5 | Pemeriksaan ganda memakai dompet, tanggal, nominal, dan arah uang. Bila aplikasi punya satu pembelian Rp15.000 dan berkas punya dua yang serupa, hanya satu baris ditandai. Pengguna bisa mengubah pilihannya. |
| IMP-6 | "Batalkan impor" menghapus 8 transaksi dari IMP-2 dan mengembalikan saldo ke Rp500.000. Catatan lain tidak berubah. |
| IMP-7 | Bila hasil impor sudah diubah pengguna, pembatalan menyebut transaksi yang diubah dan meminta konfirmasi sebelum menghapusnya. |
| IMP-8 | Bila aplikasi tertutup di tengah impor, semua baris terpilih tersimpan atau tidak ada sama sekali, bukan sebagian. |
| IMP-9 | Bila tanggal baris lebih lama dari tanggal saldo awal, aplikasi menjelaskan risiko hitung ganda. Pengguna memilih mengganti tanggalnya, atau memajukan saldo awal ke tanggal baris itu sehingga saldo sekarang tetap sama. **[Owner]** Baris itu juga bisa dilewati. Contoh: saldo awal Rp500.000 dan pengeluaran lama Rp100.000 membuat saldo awal menjadi Rp600.000, sedangkan saldo sekarang tetap Rp500.000. |
| IMP-10 | Dua baris yang tampak seperti transfer, yaitu keluar Rp50.000 dari A dan masuk Rp50.000 ke B, ditawarkan untuk dipasangkan. Setelah disetujui, keduanya menjadi satu transfer sesuai CAT-3. |
| IMP-11 | Satu impor paling banyak memberi satu ringkasan peringatan anggaran, dan tidak memberi peringatan untuk bulan yang sudah lewat. |
| IMP-12 | Berkas dibaca di HP. Aplikasi tidak mengirim atau menyimpan salinan berkas asli. |
| IMP-13 | Impor ke dompet bersama hanya tersedia bagi anggota yang boleh mencatat. Pratinjau menyebut bahwa semua anggota akan melihat hasilnya. |

### 2.8 Laporan dan tren bulanan

**Alur utama**

1. Pengguna membuka laporan bulan ini dan melihat uang masuk, keluar, dan selisihnya.
2. Pengguna melihat pengeluaran per kategori dan perbandingan dengan bulan sebelumnya.
3. Pengguna membuka tren 6 bulan, lalu menekan satu angka untuk melihat transaksi asalnya.

**Kriteria terima**

| Kode | Kriteria |
|---|---|
| LAP-1 | Uang masuk Rp5.000.000 dan keluar Rp3.200.000 menampilkan selisih Rp1.800.000. Jumlah semua kategori keluar tepat Rp3.200.000. |
| LAP-2 | Transfer, penyesuaian saldo, dan perubahan nilai investasi tidak dihitung sebagai uang masuk atau keluar. Pokok utang tampil di baris terpisah. |
| LAP-3 | Kategori makan Rp800.000 bulan lalu dan Rp1.000.000 bulan ini menampilkan naik Rp200.000 atau 25%. Bila bulan lalu nol, aplikasi menampilkan "baru", bukan persentase. |
| LAP-4 | Laporan periode berjalan membandingkan hari yang sudah lewat dengan tanggal yang sama di periode sebelumnya. Dengan awal tanggal 1, laporan 21 Desember membandingkan 1 sampai 21 Desember dengan 1 sampai 21 November. Dengan awal tanggal 25, yang dibandingkan adalah 25 November sampai 21 Desember dengan 25 Oktober sampai 21 November. Bila tanggalnya tidak ada, batasnya adalah akhir bulan itu. Rentangnya selalu tertulis. |
| LAP-5 | Tren menampilkan 6 bulan. Bulan sebelum catatan pertama ditulis "belum ada catatan", bukan Rp0. |
| LAP-6 | Menekan angka membuka daftar transaksi yang jumlahnya sama persis dengan angka itu. |
| LAP-7 | Pengembalian dana bulan Desember untuk belanja November mengurangi kategori itu di Desember. Laporan November tidak berubah. |
| LAP-8 | Laporan pribadi tidak memuat transaksi dompet bersama. Setiap dompet bersama punya laporan sendiri yang bisa dibuka anggotanya. |
| LAP-9 | Laporan bisa dibuka tanpa internet dan menyebut bila ada perubahan yang belum tersinkron. |

### 2.9 Foto struk otomatis

**Alur utama**

1. Pengguna yang belum masuk diminta membuat akun, masuk, atau memakai kunci API sendiri. Isi manual tetap tersedia.
2. Pada pemakaian pertama, aplikasi menjelaskan ke mana gambar dikirim dan meminta izin.
3. Pengguna mengambil foto atau memilih satu gambar struk.
4. Server aplikasi atau penyedia AI pilihan pengguna membaca gambar, lalu aplikasi mengisi draf berisi nama toko, tanggal, dan total.
5. Pengguna memeriksa isinya, memilih dompet dan kategori, lalu menyimpan.
6. Foto dihapus, kecuali pengaturan "Simpan foto struk" di Preferensi menyala. Bawaannya mati.

Gambar dibaca **di server aplikasi atau penyedia AI pilihan pengguna** (AI-1), sehingga fitur ini memerlukan internet. **[Owner]** Foto dihapus setelah selesai, kecuali pengguna menyalakan penyimpanan di Preferensi. **[Owner]** Jalur server memerlukan akun dan dibatasi 50 foto per akun per bulan (AI-2, STRUK-14). **[Owner]**

**Kriteria terima**

| Kode | Kriteria |
|---|---|
| STRUK-1 | Struk contoh bertotal Rp87.500 mengisi draf. Tidak ada transaksi dan saldo tidak berubah sampai pengguna menekan "Simpan". |
| STRUK-2 | Bila total terbaca Rp875.000 lalu diperbaiki menjadi Rp87.500, hanya Rp87.500 yang masuk ke saldo, anggaran, dan laporan. |
| STRUK-3 | Bagian yang tidak terbaca atau meragukan diberi tanda. Total yang tidak terbaca dibiarkan kosong, dan draf tidak bisa disimpan sebelum diisi. |
| STRUK-4 | Struk contoh dengan total Rp87.500, tunai Rp100.000, dan kembalian Rp12.500 mengusulkan Rp87.500. |
| STRUK-5 | Bila gambar gagal dibaca atau izin kamera ditolak, pengguna bisa mengisi manual. Isian yang sudah ada tidak hilang. |
| STRUK-6 | Struk dengan toko, tanggal, dan total yang sama dengan transaksi lain memunculkan peringatan "mungkin sudah dicatat". Pengguna tetap bisa menyimpan. |
| STRUK-7 | Secara bawaan, foto yang diambil aplikasi dan salinannya dihapus setelah transaksi disimpan atau dibatalkan. Gambar asli di galeri pengguna tidak disentuh. |
| STRUK-8 | Foto yang disimpan ikut dalam ekspor dan ikut terhapus permanen bersama transaksi atau akunnya. |
| STRUK-9 | Tidak ada gambar yang dikirim sebelum pengguna memberi izin. Penjelasan izin menyebut tujuan, siapa yang membaca, dan lama simpan. Di jalur server, pembacanya SumoPod dengan model DeepSeek. **[Owner]** Izin juga menyebut bahwa foto bisa diproses di luar Indonesia. Bila penyedianya diganti, izin diminta lagi. Bila izin ditolak atau ditarik, pengguna tetap bisa mengisi manual. |
| STRUK-10 | Kamera hanya dipakai saat pengguna membukanya. Memilih gambar tidak meminta akses ke seluruh galeri. |
| STRUK-11 | Di dompet bersama, foto tidak dibagikan kecuali pengguna memilihnya dengan jelas. |
| STRUK-12 | Tanpa internet, aplikasi menjelaskan bahwa pembacaan struk perlu internet dan menawarkan isi manual. Gambar tidak dikirim diam-diam saat HP tersambung lagi. |
| STRUK-13 | Di jalur server, setelah hasil dikirim atau pembacaan gagal, server tidak lagi menyimpan gambar maupun isi struknya, termasuk di log dan cadangan. Foto yang disimpan lewat pengaturan STRUK-16 mengikuti STRUK-8. |
| STRUK-14 | Di jalur server, setiap akun bisa membaca 50 foto struk per bulan, dan biaya semua akun berhenti di Rp30.000 per bulan. **[Owner]** Keduanya kembali penuh tanggal 1 pukul 00.00 WIB. Foto yang gagal dibaca tidak mengurangi jatah. Bila salah satu batas tercapai, aplikasi menjelaskan batas mana yang tercapai dan kapan bisa dipakai lagi, lalu menawarkan isi manual atau kunci sendiri. |
| STRUK-15 | Pengguna tanpa akun dan tanpa kunci API sendiri mendapat penjelasan, pilihan membuat akun, masuk, atau memakai kunci sendiri, dan isi manual. Tidak ada gambar yang dikirim sebelum salah satunya siap. Membuat akun untuk foto struk tidak otomatis menyalakan sinkronisasi catatan. **[Owner]** |
| STRUK-16 | Preferensi memuat pengaturan "Simpan foto struk". Bawaannya mati. Mengubahnya hanya berlaku untuk struk berikutnya, dan foto yang sudah disimpan tidak ikut terhapus. **[Owner]** |
| STRUK-17 | Foto struk dibuka dari ikon kamera di layar Catat transaksi. Hasilnya mengisi draf catatan. **[Owner]** |

Ketepatan membaca struk Indonesia belum diuji. Target angkanya ditetapkan setelah ada kumpulan struk contoh. Fitur ini perlu **uji HP** di Android dan iPhone.

### 2.10 Dompet bersama keluarga

**Isi:** satu dompet yang bisa dilihat dan dicatat bersama, laporannya, undangan, dan hak akses. Dompet bersama dibuat baru. Dompet pribadi tidak bisa diubah menjadi dompet bersama, agar riwayat lama tidak ikut terbuka. **[Usulan]**

| Peran | Melihat | Mencatat dan mengubah | Mengundang, mengubah peran, mencabut akses |
|---|---|---|---|
| Pemilik | ✓ | ✓ | ✓ |
| Pencatat | ✓ | ✓ | — |
| Pembaca | ✓ | — | — |

**Alur utama**

1. Pemilik masuk akun, membuat dompet bersama, lalu mengirim undangan dan memilih peran.
2. Penerima masuk akunnya sendiri, melihat apa yang akan dibagikan, lalu menerima atau menolak.
3. Anggota mencatat bersama. Setiap catatan menampilkan siapa yang membuat dan terakhir mengubahnya.
4. Anggota bisa keluar kapan saja. Pemilik bisa mencabut akses.

**Kriteria terima**

Contoh memakai Budi (pemilik) dan Sari (pencatat), keduanya nama karangan.

| Kode | Kriteria |
|---|---|
| KEL-1 | Pengguna tanpa akun mendapat penjelasan bahwa dompet bersama memerlukan akun. Fitur pribadi tetap bisa dipakai. |
| KEL-2 | Undangan hanya bisa dipakai sekali, berlaku 7 hari **[Owner]**, dan bisa dibatalkan. Sebelum menerima, Sari hanya melihat nama Budi, nama dompet, perannya, dan penjelasan data yang dibagikan. |
| KEL-3 | Budi punya dompet pribadi Rp5.000.000 dan dompet bersama Rp1.000.000. Sari hanya melihat Rp1.000.000. Dompet pribadi Budi tidak muncul di total, laporan, pencarian, ekspor, notifikasi, atau data yang dikirim ke HP Sari. |
| KEL-4 | Budi menyetor Rp500.000 dari dompet pribadi. Saldo pribadinya menjadi Rp4.500.000 dan saldo bersama Rp1.500.000. Sari melihat "Setoran dari Budi" tanpa nama, saldo, atau biaya transfer dari dompet asal. |
| KEL-5 | Pembaca tidak bisa menambah, mengubah, menghapus, atau mengimpor. Server juga menolak bila permintaan dikirim langsung. |
| KEL-6 | Dari saldo Rp1.000.000, Budi mencatat keluar Rp50.000 dan Sari Rp75.000 saat offline. Setelah tersambung, keduanya melihat Rp875.000 dan dua catatan. |
| KEL-7 | Bila Budi dan Sari mengubah catatan yang sama saat offline, SINK-5 dan SINK-6 berlaku. Kedua versi menampilkan nama pengubahnya, dan pemilik atau pencatat bisa memilih. |
| KEL-8 | Akses Sari dicabut saat ia offline dengan 2 catatan belum terkirim. Saat tersambung, server menolak keduanya, Sari tidak menerima perubahan baru, dan salinan dompet bersama di HP-nya dihapus. Dua catatan miliknya ditawarkan untuk disimpan di dompet pribadi atau dibuang. |
| KEL-9 | Saat mencabut akses, Budi diberi tahu bahwa salinan lama di HP Sari baru terhapus ketika HP itu tersambung. Pesan juga menyebut bahwa hasil ekspor atau tangkapan layar tidak bisa ditarik kembali. |
| KEL-10 | Bila Sari keluar atau aksesnya dicabut, catatan lamanya tetap ada dan saldo bersama tidak berubah. Namanya diberi tanda "sudah keluar". |
| KEL-11 | Bila Sari menghapus akun, catatannya di dompet bersama tetap ada dengan label "Mantan anggota", tanpa nama, email, atau foto profil. Sebelum menghapus akun, Sari diberi tahu dan bisa menghapus catatannya sendiri. |
| KEL-12 | Pemilik yang keluar diminta memilih pengganti yang menyetujui, atau menutup dompet. Penggantinya boleh anggota mana pun, termasuk Pembaca, dan baru menjadi pemilik setelah menerima perannya. Bila pemilik menghapus akun tanpa pengganti, penghapusan akunnya tetap berjalan. Dompet yang ditutup menjadi hanya baca selama 30 hari, lalu dihapus permanen. Semua anggota diberi tahu tanggal hapusnya, dan selama pemiliknya masih ada, ia bisa membatalkan penutupan. **[Owner]** Setelah pengganti menerima peran, pemilik lama keluar dari dompet dan diberi tahu. **[Owner]** |
| KEL-13 | Secara bawaan, notifikasi dompet bersama tidak menampilkan nominal, dan setiap anggota bisa mematikannya. |
| KEL-14 | Dengan dompet pribadi Rp5.000.000 dan dompet bersama Rp1.000.000, total kekayaan pribadi adalah Rp5.000.000. Dompet bersama tampil terpisah, dan transaksinya tidak masuk anggaran pribadi. |
| KEL-15 | Setoran atau penarikan bersama tampil di baris terpisah pada laporan pribadi, bukan sebagai uang masuk atau keluar. Hanya pelakunya yang bisa mengubah atau menghapusnya. |
| KEL-16 | Setiap anggota bisa mengekspor dompet bersama yang masih bisa ia lihat. Ekspornya tidak memuat data pribadi anggota lain di luar dompet itu. |
| KEL-17 | Perubahan peran dari pencatat menjadi pembaca berlaku langsung di server. Perubahan offline yang belum terkirim ditolak dan ditawarkan seperti KEL-8. |
| KEL-18 | Satu dompet bersama berisi paling banyak 6 orang, termasuk pemilik. **[Owner]** Undangan yang masih aktif ikut dihitung, dan saat penuh tombol undang menjelaskan alasannya. **[Owner]** |
| KEL-19 | Isi dompet bersama memakai enkripsi end-to-end. Hanya anggotanya yang bisa membaca, sedangkan server dan pengelolanya tidak. **[Owner]** Server tetap menolak permintaan yang tidak sesuai peran (KEL-5, KEL-8, KEL-17). |
| KEL-20 | Setelah anggota keluar atau aksesnya dicabut, kunci dompet diganti. Perubahan sesudahnya tidak bisa ia buka, walau ia masih menyimpan kunci lama. Salinan yang sudah ia lihat tidak bisa ditarik (KEL-9). **[Owner]** |
| KEL-21 | Dua anggota bisa mencocokkan kode keamanan di HP masing-masing untuk memastikan tidak ada yang menyamar. Aplikasi memberi tahu bila kode seorang anggota berubah. **[Owner]** |

Aturan di atas berstatus usulan, kecuali pemisahan saldo bersama dari total kekayaan pribadi di KEL-14. **[Owner]** Batas waktu undangan (KEL-2), siapa yang boleh menjadi pengganti pemilik dan masa hanya baca sebelum dihapus (KEL-12), serta jumlah anggota (KEL-18) sudah ditetapkan. **[Owner]**

### 2.11 Fitur AI

Di versi pertama, satu-satunya fitur AI adalah foto struk. Pengaturan ini juga dipakai fitur AI lain bila kelak ada.

| Kode | Kriteria |
|---|---|
| AI-1 | Preferensi memuat "Fitur AI" dengan dua jalur: server aplikasi, atau kunci API milik pengguna dari penyedia yang cocok dengan format OpenAI. Satu pilihan berlaku untuk seluruh fitur AI. **[Owner]** |
| AI-2 | Jalur server memerlukan akun dan dibatasi 50 foto struk per akun per bulan (STRUK-14). Kunci sendiri tidak memerlukan akun dan tidak dibatasi aplikasi. **[Owner]** |
| AI-3 | Kunci API hanya disimpan di tempat aman HP itu. Kunci tidak dikirim ke server aplikasi, tidak ikut sinkron, dan tidak ikut ekspor. Dengan kunci sendiri, foto dikirim langsung dari HP ke penyedia AI. Di HP kedua, kunci diisi lagi. **[Owner]** |
| AI-4 | Untuk memakai kunci sendiri, pengguna mengisi alamat penyedia, kunci, dan nama model. Aplikasi memeriksa sambungannya sebelum menyimpan. **[Owner]** |
| AI-5 | Kunci yang tersimpan tidak pernah ditampilkan utuh, serta bisa diganti dan dihapus. Menghapus data di HP ikut menghapus kunci. Setelah kunci dihapus, tidak ada jalur yang terpilih sampai pengguna memilih lagi. **[Owner]** Sesuai AI-3, kunci tidak masuk laporan error dan statistik. |
| AI-6 | Izin diminta terpisah untuk setiap jalur dan menyebut siapa yang membaca foto. Untuk kunci sendiri, aplikasi menjelaskan bahwa lama simpan mengikuti aturan penyedia itu. **[Owner]** |
| AI-7 | Bila kunci ditolak, saldonya habis, atau modelnya tidak bisa membaca gambar, aplikasi menjelaskan penyebabnya dan menawarkan isi manual. Aplikasi tidak pindah jalur diam-diam. **[Owner]** |
| AI-8 | Bila pengguna pindah ke server aplikasi, kunci sendiri tetap tersimpan di HP itu tanpa dipakai. Pengguna bisa kembali memakainya tanpa mengisi ulang, dan bisa menghapusnya kapan saja. **[Owner]** |
| AI-9 | Bila pengguna punya akun tetapi belum memilih jalur, ikon kamera menampilkan pilihan server aplikasi atau kunci sendiri, lalu lanjut ke izin foto. Pilihannya disimpan, jadi hanya ditanya sekali. **[Owner]** |

---

## 3. Tahap pengerjaan dan rilis

Keempat area, empat fitur tambahan, dan empat fitur hasil riset (R-1 sampai R-4) masuk versi pertama. Tahap di bawah adalah **urutan pengerjaan**, bukan pengurangan lingkup. **[Usulan]**

```mermaid
flowchart LR
  A[1. Catat uang] --> B[2. Akun dan sinkronisasi]
  B --> C[3. Anggaran]
  C --> D[4. Tagihan]
  D --> E[5. Kekayaan]
  E --> F[6. Laporan]
  F --> G[7. Impor]
  G --> H[8. Foto struk]
  H --> I[9. Dompet bersama]
  I --> J[10. Siap publik]
```

| Tahap | Bagian terkecil yang berguna | Selesai bila | Alasan urutan |
|---|---|---|---|
| 1. Catat uang | Dompet, uang masuk dan keluar, transfer, koreksi, kategori bawaan, favorit, bagi kategori | CAT-1 sampai CAT-13, R-3.1, R-3.2, R-3.3, dan R-4.2 lulus di satu HP. Saldo pada R-4.1 benar | Semua fitur memakai catatan ini |
| 2. Akun dan sinkronisasi | Akun opsional, cadangan, dua HP dengan data sama | SINK-1 sampai SINK-23 lulus untuk fitur yang sudah ada, dan CAT-9 diuji ulang | Risiko data hilang atau ganda diuji lebih awal |
| 3. Anggaran | Satu batas per kategori, sisa, peringatan di aplikasi, awal bulan ikut gajian | ANG-1 sampai ANG-12, R-2.1, R-2.2, R-2.3, dan R-4.1 lulus untuk anggaran | Langsung memakai data tahap 1 |
| 4. Tagihan | Tagihan sekali, bulanan, dan tahunan, daftar jatuh tempo, tanda bayar, pengingat, transaksi berulang | TAG-1 sampai TAG-21, R-1.1, dan R-1.2 lulus, termasuk uji HP | Pembayaran memakai catatan tahap 1 |
| 5. Kekayaan | Target tabungan, utang manual, nilai investasi manual, total kekayaan | KAY-1 sampai KAY-8 lulus | Perlu data dompet dan cicilan |
| 6. Laporan | Ringkasan bulan, kategori, perbandingan, tren 6 bulan | LAP-1 sampai LAP-7 dan LAP-9 lulus, juga dengan awal tanggal 25 (R-2) | Semua sumber angka pribadi sudah ada |
| 7. Impor | Berkas CSV ke satu dompet, pratinjau, cek ganda, pembatalan | IMP-1 sampai IMP-12 lulus, termasuk Excel | Laporan membantu memeriksa hasil impor |
| 8. Foto struk | Satu struk menjadi satu draf transaksi | STRUK-1 sampai STRUK-10 dan STRUK-12 sampai STRUK-17, serta AI-1 sampai AI-9 lulus, termasuk uji HP | Menambah cara mengisi, bukan aturan uang baru |
| 9. Dompet bersama | Satu dompet, dua anggota, tiga peran, cabut akses | KEL-1 sampai KEL-21, IMP-13, STRUK-11, dan LAP-8 lulus | Perlu sinkronisasi yang sudah terbukti benar |
| 10. Siap publik | Semua syarat bagian 5 | Daftar periksa 5.7 lengkap | Gerbang terakhir sebelum rilis |

- Kebutuhan sinkronisasi dan hak akses dirancang sejak tahap 1, agar catatan tidak perlu dibangun ulang nanti.
- Setiap tahap setelah tahap 2 menguji ulang kriteria SINK untuk data barunya.
- Keamanan, privasi, aksesibilitas, ekspor, dan hapus data **dirancang sejak tahap 1**. Tahap 10 memeriksanya secara menyeluruh, bukan baru membuatnya.
- UMUM-1 sampai UMUM-8 diperiksa ulang di setiap tahap yang terkait.
- Setiap tahap bisa dicoba terbatas memakai data contoh. Rilis publik menunggu semua tahap selesai.
- Urutan rilis: Android lebih dulu, lalu iPhone. iPhone menyusul setelah MVP. **[Owner]**

### 3.1 MVP

MVP adalah tahap 1 sampai 9 di Android, untuk owner dan beberapa orang dekat. Berkas aplikasinya dibagikan langsung. Pembayaran dan tahap 10 tidak termasuk. **[Owner]**

- **Pengerjaan:** tim berjalan terus tahap demi tahap, dan QA menguji setiap tahap. Owner memeriksa sekali saat MVP selesai. Kolom "Selesai bila" pada tahap 2 sampai 9 dibuktikan dengan server lokal, dan foto struk dengan layanan AI tiruan.
- **Data:** hanya data contoh sampai semua syarat di bawah terpenuhi.

**Syarat sebelum dibagikan dengan uang sungguhan**

- [ ] AMAN-3, AMAN-7, DATA-1 sampai DATA-3, DATA-5, DATA-6, DATA-8, dan jalur aplikasi di DATA-4 lulus.
- [ ] Penjelasan data untuk pemakai dan penilaian dampak UU PDP selesai (5.2).
- [ ] Bagian bertanda "uji HP" lulus di HP Android asli.
- [ ] Untuk fitur server: server yang bisa dijangkau pemakai sudah dipilih owner, dan AMAN-1, AMAN-2, serta AMAN-6 lulus di server itu.
- [ ] Untuk foto struk lewat server: SumoPod lulus uji dengan struk contoh.
- [ ] Owner sudah memeriksa dan menerima MVP.

---

## 4. Aturan data uang

Aturan ini berlaku di semua area dan perangkat. **[Usulan]**

### 4.1 Ketepatan dan pembulatan

| Kode | Aturan |
|---|---|
| UANG-1 | Nominal disimpan secara tepat. Jangan memakai jenis angka perkiraan yang bisa membuat selisih kecil. |
| UANG-2 | Setiap nominal selalu punya kode mata uang. |
| UANG-3 | Jumlah angka desimal mengikuti mata uang. [Daftar ISO 4217](https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml) mencatat 2 untuk rupiah, 0 untuk yen, dan 3 untuk dinar Kuwait. |
| UANG-4 | Rupiah bulat ditampilkan tanpa desimal, misalnya Rp25.500. Bila ada sen, sen tetap ditampilkan dan tidak dibuang diam-diam. |
| UANG-5 | Pembulatan hanya dilakukan di akhir hitungan, ke satuan terkecil mata uang. Nilai tepat di tengah dibulatkan menjauhi nol. |
| UANG-6 | Sisa pembagian masuk ke cicilan terakhir. Contoh: Rp1.000.000 dibagi 3 menjadi Rp333.333,33, Rp333.333,33, dan Rp333.333,34. Totalnya harus sama persis. |
| UANG-7 | Persentase hanya untuk tampilan. Penentuan ambang 80% dan 100% memakai nominal asli, bukan persentase yang sudah dibulatkan. |

Bila tagihan resmi dari pemberi cicilan berbeda dengan hitungan aplikasi, pengguna memakai angka dari tagihan resmi.

### 4.2 Mata uang

- Versi pertama hanya memakai rupiah. **[Owner]**
- Mata uang berbeda tidak boleh dijumlahkan langsung.
- Bila kelak ada mata uang lain, setiap konversi wajib menyimpan kurs, tanggal, dan sumbernya.

### 4.3 Transfer

- Transfer adalah **satu kejadian** dengan dompet asal dan tujuan. Mengubah atau menghapusnya selalu mengubah kedua sisi. Pengecualian: setelah akses ke dompet bersama berakhir, sisi pribadi dan sisi bersama berdiri sendiri, dan perubahan di satu sisi tidak mengubah sisi lain.
- Dompet asal dan tujuan harus berbeda.
- Biaya transfer dicatat sebagai pengeluaran terpisah yang terhubung dengan transfernya.
- Menghapus atau memulihkan transfer berlaku juga untuk biayanya. Mengetuk baris biaya membuka transfernya, dan biaya diubah dari sana. **[Owner]**

### 4.4 Koreksi

- Saldo dihitung dari saldo awal ditambah semua catatan. Saldo tidak diganti langsung.
- Bila saldo tidak cocok dengan kenyataan, aplikasi membuat catatan "Penyesuaian saldo" yang terlihat, dan tidak dihitung sebagai pendapatan atau pengeluaran. Penyesuaian yang sudah tersimpan tidak bisa diubah. Pengguna membuat penyesuaian baru atau menghapus yang lama. Rincian hitungan saldo memuat baris "Penyesuaian" bila dompetnya punya penyesuaian. **[Owner]**
- Bila tanggal catatan lebih lama dari tanggal saldo awal, aplikasi memberi dua pilihan: ganti tanggal, atau majukan saldo awal ke tanggal catatan itu sehingga saldo sekarang tetap sama. **[Owner]** Contoh: saldo awal Rp100.000 pada 21 Desember dan pengeluaran Rp25.500 pada 19 Desember. Saldo awal menjadi Rp125.500 pada 19 Desember, dan saldo sekarang tetap Rp100.000.
- Setiap perubahan menyimpan waktu dan nilai sebelumnya, agar bisa dijelaskan dan dibatalkan.
- Catatan yang dihapus masuk ke tempat sampah selama 30 hari, lalu terhapus permanen (CAT-6). Lama simpan ini ditulis di kebijakan privasi.
- Penghapusan akun mengalahkan penyimpanan riwayat ini. Lihat 5.4. Catatan di dompet bersama mengikuti KEL-11 dan KEL-12.

### 4.5 Tanggal dan zona waktu

| Kode | Aturan |
|---|---|
| TGL-1 | Transaksi menyimpan tanggal setempat saat dicatat dan zona waktunya. Pindah zona waktu tidak memindahkan transaksi ke hari atau bulan lain. Tanggal setelah hari ini tidak bisa dipilih. **[Owner]** |
| TGL-2 | Jatuh tempo adalah tanggal saja, tanpa jam. Tanggalnya sama di WIB, WITA, dan WIT. |
| TGL-3 | Pengingat tagihan muncul sekitar pukul 09.00 waktu setempat perangkat. **[Owner]** |
| TGL-4 | Tagihan disebut terlambat mulai hari setelah jatuh tempo, menurut tanggal setempat. |
| TGL-5 | Pengguna bisa memilih tanggal awal bulan untuk anggaran dan laporan pribadi. Bawaannya tanggal 1. Kata "bulan" di anggaran dan laporan pribadi berarti periode ini, juga di Beranda, Transaksi, dan halaman dompet. **[Owner]** Bila tanggalnya tidak ada di suatu bulan, periode mulai pada hari terakhir bulan itu. Laporan dompet bersama memakai bulan kalender, karena tanggal gajian anggotanya bisa berbeda. |
| TGL-6 | Aplikasi tidak menggeser jatuh tempo karena akhir pekan atau hari libur. |

---

## 5. Syarat rilis publik

> Ini hasil baca dokumen resmi pada 21 Desember 2026, **bukan nasihat hukum**. Penerapan pada aplikasi ini perlu dipastikan oleh ahli hukum sebelum rilis.

### 5.1 Akun

- Aplikasi bisa dipakai tanpa akun. Akun diperlukan hanya untuk sinkronisasi, cadangan, dompet bersama, dan foto struk lewat server aplikasi. **[Owner]**
- Setiap anggota keluarga memakai akunnya sendiri. Akun dan kata sandi tidak dibagi.
- Pengguna tanpa akun harus diberi tahu bahwa data bisa hilang bila HP rusak atau aplikasi dihapus.
- Apple meminta aplikasi bisa dipakai tanpa login bila tidak punya fitur penting berbasis akun. [Pedoman Apple 5.1.1(v)](https://developer.apple.com/app-store/review/guidelines/)
- Bila tersedia login pihak ketiga, Apple umumnya meminta pilihan login setara yang membatasi data dan bisa menyembunyikan email, dengan beberapa pengecualian. [Pedoman Apple 4.8](https://developer.apple.com/app-store/review/guidelines/)

### 5.2 Privasi

| Aturan yang dibaca | Dampak untuk aplikasi |
|---|---|
| Data keuangan pribadi termasuk data **spesifik**. [UU 27/2022, Pasal 4](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) | Perlakukan semua catatan uang sebagai data sensitif |
| Pemrosesan wajib punya dasar, misalnya persetujuan yang sah untuk tujuan jelas (Pasal 20), dan persetujuan bisa ditarik (Pasal 9). [UU 27/2022](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) | Tujuan ditulis jelas, dan cara menarik persetujuan mudah ditemukan |
| Penilaian dampak wajib untuk pemrosesan berisiko tinggi, termasuk data spesifik (Pasal 34). [UU 27/2022](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) | Buat penilaian dampak sebelum data pengguna nyata diproses |
| Data anak memerlukan persetujuan orang tua atau wali (Pasal 25). [UU 27/2022](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) | Belum ditentukan. Usulan P-5 tidak diambil owner |
| Pengiriman data ke luar negeri punya syarat pelindungan atau persetujuan (Pasal 56). [UU 27/2022](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) | Lokasi penyimpanan dan pemrosesan harus diketahui sebelum layanan dipakai. Catatan pengguna disimpan di Indonesia. SumoPod belum menyebut tempat foto struk diproses, jadi hal ini dipastikan sebelum tahap 8 |
| Petugas pelindungan data wajib dalam keadaan tertentu, termasuk data spesifik berskala besar (Pasal 53). [UU 27/2022](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) | Perlu saran hukum. [Halaman BPK](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022) juga mencantumkan Putusan MK 151/PUU-XXII/2024, yang isinya **belum dicek** |
| Kebijakan privasi wajib ada di halaman toko dan di dalam aplikasi. [Apple 5.1.1(i)](https://developer.apple.com/app-store/review/guidelines/), [Google Play](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en) | Siapkan satu kebijakan yang mudah dibaca dan sesuai kenyataan |
| Google meminta formulir Data safety, termasuk bila tidak ada data yang dikumpulkan. [Google Play](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) | Isi sesuai perilaku aplikasi yang sudah diuji |
| Bila dasarnya persetujuan, pengguna harus diberi tahu antara lain tujuan, jenis data, dan lama penyimpanan (Pasal 21). [UU 27/2022](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) | Jelaskan terpisah untuk sinkronisasi, foto struk, dan dompet bersama |
| Kerahasiaan dijaga dan akses tidak sah dicegah (Pasal 36 dan 39). [UU 27/2022](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) | Hak akses anggota diperiksa di server, dan data pribadi anggota lain tidak ikut terkirim |
| Izin jelas diperlukan sebelum data pribadi dibagikan ke pihak ketiga, termasuk AI pihak ketiga. [Apple 5.1.2(i)](https://developer.apple.com/app-store/review/guidelines/) | Jalur server memakai layanan luar, yaitu SumoPod dengan model DeepSeek. Nama layanan itu, atau alamat penyedia pada kunci sendiri, disebut dan izinnya diminta lebih dulu (STRUK-9, AI-6) |
| Bila memungkinkan, pakai pemilih bawaan sistem, bukan akses penuh ke foto. [Apple 5.1.1(iii)](https://developer.apple.com/app-store/review/guidelines/). Google juga membatasi izin akses luas ke foto. [Google Play](https://support.google.com/googleplay/android-developer/answer/14115180?hl=en) | Pengguna memilih satu gambar struk, bukan membuka seluruh galeri |

**Kriteria tambahan**

- PRIV-1: tidak ada nominal, nama dompet, atau catatan pengguna di laporan error dan statistik pemakaian.
- PRIV-2: data keuangan tidak dijual dan tidak dipakai untuk iklan.
- PRIV-3: aplikasi hanya meminta izin perangkat saat fiturnya dipakai, disertai alasan.
- PRIV-4: foto struk bisa memuat nama, lokasi belanja, atau sebagian nomor kartu. Foto dan isinya tidak masuk laporan error, statistik, iklan, atau pelatihan AI. Karena itu, penyedia di jalur server harus menyatakan tidak menyimpan foto dan tidak memakainya untuk melatih AI. Untuk kunci sendiri, aplikasi tidak bisa menjamin perlakuan penyedia, jadi hal itu dijelaskan sebelum foto dikirim (AI-6).
- PRIV-5: sebelum bergabung, anggota keluarga melihat data apa yang dibagikan, kepada siapa, dan apa yang terjadi saat keluar. Anggota menyetujuinya sendiri.
- PRIV-6: mengundang anggota tidak memerlukan akses ke seluruh daftar kontak.
- PRIV-7: izin sinkronisasi dan kebijakan privasi menyebut dengan jujur apa yang tetap terlihat server: email, waktu sinkronisasi, jumlah dan ukuran data, serta siapa berbagi dompet dengan siapa. Keduanya juga menyebut bahwa foto struk yang dibaca AI tidak memakai enkripsi end-to-end, karena AI harus melihat fotonya. **[Owner]**

### 5.3 Keamanan

UU PDP mewajibkan langkah teknis dan tingkat keamanan yang sesuai dengan risiko data. [UU 27/2022, Pasal 35](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf). Usulan minimum:

| Kode | Kriteria |
|---|---|
| AMAN-1 | Data dienkripsi (diacak agar tidak terbaca pihak lain) saat dikirim dan saat disimpan. Untuk catatan yang disinkronkan, SINK-14 berlaku. Bila data di HP tidak bisa dibuka, aplikasi menawarkan "Coba lagi" atau mulai baru. Mulai baru meminta konfirmasi dan menjelaskan bahwa data lama tidak bisa dibuka. Berkas lama tidak dihapus otomatis. **[Owner]** |
| AMAN-2 | Pengguna A tidak bisa membaca atau mengubah data pengguna B, kecuali dompet bersama sesuai perannya. Ini diuji di setiap jenis data, langsung ke server. |
| AMAN-3 | Tersedia kunci aplikasi dengan PIN atau biometrik perangkat. Aplikasi terkunci lagi setelah 1 menit ditinggalkan. Pengguna yang lupa PIN membuktikan diri dengan kunci layar HP, lalu membuat PIN baru. **[Owner]** |
| AMAN-4 | Setelah 5 kali salah kata sandi, percobaan berikutnya menunggu 15 menit. **[Owner]** Pengguna bisa keluar dari semua perangkat. |
| AMAN-5 | Aplikasi tidak pernah meminta PIN bank, OTP, kata sandi bank, atau nomor kartu lengkap. |
| AMAN-6 | Cadangan data diuji dengan pemulihan sungguhan, bukan hanya dibuat. |
| AMAN-7 | Ada prosedur kebocoran data. UU PDP meminta pemberitahuan tertulis paling lambat 3 x 24 jam kepada pemilik data dan lembaga terkait. [Pasal 46](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) |
| AMAN-8 | Setelah akses dompet bersama dicabut, permintaan baca atau tulis berikutnya langsung ditolak server. |
| AMAN-9 | Rancangan dan kode enkripsi end-to-end diperiksa ahli keamanan dari luar tim sebelum rilis publik. Temuan beratnya sudah diperbaiki. **[Usulan baru]** |

### 5.4 Hapus dan ekspor data

**Dasar aturan**

- UU PDP memberi hak memperoleh salinan data (Pasal 7), menghapus data (Pasal 8), dan mendapatkan data dalam format yang umum serta bisa dibaca sistem elektronik (Pasal 13). [UU 27/2022](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf)
- Apple meminta penghapusan akun bisa dimulai dari dalam aplikasi. Menonaktifkan akun saja tidak cukup. [Apple](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion)
- Google meminta jalur penghapusan di dalam aplikasi **dan** lewat tautan web, jadi satu halaman web tetap diperlukan walau tidak ada aplikasi web. [Google Play](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)

| Kode | Kriteria |
|---|---|
| DATA-1 | Pengguna bisa mengekspor semua datanya ke format umum tanpa menghubungi tim. |
| DATA-2 | Jumlah catatan dan total nominal per dompet di hasil ekspor sama dengan di aplikasi. |
| DATA-3 | Pengguna diberi peringatan bahwa berkas ekspor berisi data keuangan sensitif. |
| DATA-4 | Penghapusan akun bisa dimulai dari aplikasi dan dari satu halaman web sederhana, memerlukan konfirmasi ulang, dan menjelaskan apa yang dihapus. Jalur di aplikasi masuk MVP, dan halaman web dibuat sebelum tahap 10. Di HP yang dipakai untuk menghapus akun, pengguna memilih menyimpan atau menghapus catatannya. HP lain tetap menyimpan catatannya. **[Owner]** |
| DATA-5 | Setelah selesai, akun tidak bisa dibuka dan datanya terhapus dari sistem aktif. Bila ada data di cadangan atau data yang wajib disimpan, jenis, alasan, dan lamanya diberitahukan. Cadangan server disimpan paling lama 30 hari. **[Asumsi]** |
| DATA-6 | Pengguna tanpa akun bisa menghapus semua data di perangkatnya. |
| DATA-7 | Halaman web bisa menerima permintaan hapus akun tanpa memasang ulang aplikasi, memastikan pemohon adalah pemilik akun, dan tidak menampilkan data keuangan. |
| DATA-8 | Ekspor dan hapus akun mencakup foto struk yang disimpan. Catatan di dompet bersama mengikuti KEL-11, KEL-12, dan KEL-16, serta dijelaskan sebelum pengguna mengonfirmasi. |

### 5.5 Aksesibilitas

Usulan target adalah [WCAG 2.2](https://www.w3.org/TR/WCAG22/) tingkat AA. Kewajiban hukum aksesibilitas di Indonesia **belum dicek**.

| Kode | Kriteria |
|---|---|
| AKSES-1 | Status uang masuk, keluar, dan terlambat tidak dibedakan hanya dengan warna (1.4.1). |
| AKSES-2 | Kontras teks biasa minimal 4,5:1, dan teks besar minimal 3:1 (1.4.3). |
| AKSES-3 | Teks bisa diperbesar sampai 200% tanpa kehilangan isi atau fungsi (1.4.4). |
| AKSES-4 | Halaman web hapus akun bisa dipakai dengan papan ketik saja (2.1.1). |
| AKSES-5 | Pembaca layar menyebut nama tombol, nominal, dan statusnya dengan benar (4.1.2). |
| AKSES-6 | Perubahan atau penghapusan data bisa dibatalkan, diperiksa, atau dikonfirmasi (3.3.4). |
| AKSES-7 | Grafik selalu punya versi angka atau teks. |

### 5.6 Aturan Indonesia dan toko aplikasi

| Topik | Yang tertulis di sumber resmi | Arti untuk proyek |
|---|---|---|
| Pendaftaran PSE (penyelenggara sistem elektronik) | PSE lingkup privat wajib mendaftar **sebelum** sistem mulai digunakan. [Permenkominfo 5/2020, Pasal 2](https://peraturan.bpk.go.id/Download/197017/Nomor%205%20Tahun%202020.pdf), [portal PSE Komdigi](https://pse.komdigi.go.id/home) | Siapkan sebagai syarat rilis. Kepastian kategori untuk aplikasi ini perlu saran hukum. Isi perubahannya, [Permenkominfo 10/2021](https://peraturan.bpk.go.id/Details/203121/permenkominfo-no-10-tahun-2021), **belum dicek** |
| OJK, agregasi | Agregasi mencakup menghimpun, menyaring, atau membandingkan informasi produk jasa keuangan. [POJK 4/2025, Pasal 1 dan 3](https://peraturan.bpk.go.id/Download/378837/peraturan-ojk-no-4-tahun-2025.pdf) | Versi pertama tidak menampilkan atau menawarkan produk keuangan. Apakah aplikasi pencatat perlu izin OJK **belum dipastikan** |
| Apple, pengelolaan uang | Aplikasi untuk perdagangan keuangan, investasi, atau **pengelolaan uang** sebaiknya diajukan oleh lembaga keuangan yang menjalankan layanan itu. [3.2.1(viii)](https://developer.apple.com/app-store/review/guidelines/) | **Risiko ditolak.** Apple tidak menjelaskan di situ apakah aplikasi pencatat termasuk |
| Apple, jenis penerbit | Aplikasi di bidang yang diatur ketat, atau yang memerlukan informasi sensitif, sebaiknya diajukan oleh badan hukum, bukan pengembang perorangan. [5.1.1(ix)](https://developer.apple.com/app-store/review/guidelines/) | Lihat P-1 |
| Google, fitur keuangan | Semua aplikasi wajib mengisi deklarasi fitur keuangan, termasuk untuk uji tertutup. [Google Play](https://support.google.com/googleplay/android-developer/answer/13849271?hl=en) | Isi sebelum uji tertutup |
| Google, aturan lokal | Aplikasi dengan produk atau layanan keuangan harus mengikuti aturan setempat. [Google Play](https://support.google.com/googleplay/android-developer/answer/9876821?hl=en) | Pertahankan batas "hanya mencatat" |
| Google, uji sebelum rilis | Akun pengembang **perorangan** yang dibuat setelah 13 November 2023 perlu uji tertutup dengan minimal 12 penguji selama 14 hari berturut-turut. [Google Play](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) | Berlaku bila owner memakai akun perorangan baru |
| Google, membaca SMS | Izin SMS dibatasi. Pengelolaan uang berbasis SMS adalah kemungkinan pengecualian yang harus diajukan. [Google Play](https://support.google.com/googleplay/android-developer/answer/10208820?hl=en) | Versi pertama tidak membaca SMS |
| Apple, fitur berbayar | Membuka fitur digital di aplikasi umumnya harus memakai pembelian dalam aplikasi, dengan pengecualian tertentu. [3.1.1](https://developer.apple.com/app-store/review/guidelines/) | Berpengaruh pada P-3 |

### 5.7 Daftar periksa sebelum rilis

- [ ] Semua kriteria terima lulus, dan bagian bertanda "uji HP" sudah dicoba di HP asli.
- [ ] Bentuk penerbit dan akun toko sudah disetujui owner.
- [ ] Ahli hukum memeriksa kategori PSE, posisi terhadap OJK, dan UU PDP.
- [ ] Pendaftaran PSE selesai bila memang wajib.
- [ ] Penilaian dampak, kebijakan privasi, dan prosedur kebocoran data siap.
- [ ] Formulir toko sesuai perilaku aplikasi yang sebenarnya.
- [ ] Ekspor, hapus akun lewat aplikasi dan halaman web, serta pemulihan cadangan sudah diuji.
- [ ] Pemisahan data pribadi dan pencabutan akses dompet bersama sudah diuji langsung ke server.
- [ ] Enkripsi end-to-end sudah diperiksa ahli keamanan dari luar tim (AMAN-9). **[Usulan baru]**
- [ ] Ada saluran bantuan pengguna.

### 5.8 Belum dicek

- Isi PP 71/2019 tentang sistem elektronik. Berkas resminya tidak berhasil dibaca.
- Isi Permenkominfo 10/2021 dan Putusan MK 151/PUU-XXII/2024.
- POJK 3/2024 tentang inovasi teknologi keuangan, dan aturan Bank Indonesia.
- Aturan turunan serta rincian sanksi UU PDP.
- Aturan pajak, perlindungan konsumen, cookie halaman web, dan merek dagang.
- Aturan negara selain Indonesia.
- Potongan toko aplikasi. Biaya akunnya sudah ada di `USULAN-TEKNOLOGI.md`.
- Ketepatan waktu notifikasi di iPhone.
- Apakah melepas nama dari catatan bersama (KEL-11) sudah memenuhi hak hapus UU PDP. Perlu ahli hukum.
- Apakah dompet bersama termasuk "konten buatan pengguna" menurut [Apple 1.2](https://developer.apple.com/app-store/review/guidelines/), yang meminta antara lain cara melapor dan memblokir.
- Ketepatan membaca struk Indonesia lewat SumoPod, biaya sebenarnya, dan tempat fotonya diproses. Rinciannya di `USULAN-TEKNOLOGI.md` bagian 4.1.
- Aturan Apple dan Google untuk aplikasi yang meminta pengguna mengisi kunci API sendiri.
- Format berkas dari setiap bank dan dompet digital.

---

## 6. Risiko dan asumsi

### 6.1 Risiko

| Risiko | Dampak | Cara mengurangi |
|---|---|---|
| Apple menolak karena jenis penerbit atau kategori pengelolaan uang | Versi iPhone tertunda atau batal | Utamakan badan hukum, jelaskan bahwa aplikasi hanya mencatat, dan tanyakan ke Apple sebelum pengajuan |
| Kebocoran data keuangan | Kerugian pengguna dan kewajiban hukum | Kunci catatan di HP sebelum dikirim (SINK-14), kumpulkan data sesedikit mungkin, uji pemisahan akun, siapkan prosedur kejadian |
| Semua HP dan kode pemulihan pengguna hilang | Catatan di server tidak bisa dibuka lagi, dan tim tidak bisa membantu | Wajibkan langkah menyimpan kode, jelaskan akibatnya, dan sediakan pembuatan kode baru (SINK-15, SINK-18, SINK-19) |
| Kesalahan pada enkripsi end-to-end | Data bocor, atau catatan tidak bisa dibuka | Pakai pustaka yang sudah teruji, dan uji dua HP sejak tahap 2. Pemeriksaan ahli sebelum rilis masih usulan (AMAN-9) |
| Lingkup versi pertama besar: empat area, empat tambahan, dan sinkronisasi di Android dan iPhone | Mutu tidak merata | Kerjakan per tahap, dan jangan menambah fitur di luar R-1 sampai R-4 tanpa keputusan owner |
| Data pribadi terlihat oleh anggota keluarga | Kepercayaan pengguna rusak | Pisahkan dompet pribadi, uji KEL-3 di semua layar dan langsung ke server |
| Anggota yang dikeluarkan masih menyimpan salinan lama | Data keluarga tetap terbaca | Tolak di server, hapus saat tersambung, dan jelaskan batasnya (KEL-9) |
| Struk salah dibaca | Nominal salah tersimpan | Wajib diperiksa pengguna, dan tandai bagian yang meragukan |
| Foto struk bocor dari server | Data pribadi pengguna terbuka | Hapus segera setelah dibaca (STRUK-13), dan jangan simpan di log |
| Biaya membaca struk naik mengikuti jumlah pemakai | Biaya server tidak terkendali saat aplikasi gratis | Jalur server wajib akun, dibatasi 50 foto per akun per bulan, dan berhenti saat biaya semua akun mencapai Rp30.000 per bulan (AI-2, STRUK-14). Jalur kunci sendiri tetap tersedia |
| Kunci API pengguna bocor | Saldo pengguna di penyedia AI terpakai orang lain | Simpan hanya di tempat aman HP, jangan kirim ke server atau ekspor (AI-3, AI-5) |
| Impor ganda atau salah format | Saldo dan laporan salah | Pratinjau, cek ganda, dan pembatalan sekali impor |
| Angka salah atau dihitung dua kali | Pengguna kehilangan kepercayaan | Uji semua aturan bagian 4 dan hubungan antararea |
| Sinkronisasi menghapus atau menggandakan catatan | Data rusak | Uji mode tanpa internet, pengiriman berulang, dan perubahan dari dua perangkat sejak tahap 2 |
| Pengingat tidak muncul | Tagihan terlewat | Sediakan daftar di aplikasi, dan jangan menjanjikan waktu tepat |
| Mencatat manual terasa melelahkan | Pengguna berhenti memakai | Buat pencatatan singkat, lalu uji dengan calon pengguna |
| Batas "hanya mencatat" bergeser | Aturan jasa keuangan bisa berlaku | Periksa aturan sebelum menambah koneksi bank, saran, atau penawaran |

### 6.2 Asumsi

1. Aplikasi bisa dipakai tanpa akun, dan akun hanya untuk sinkronisasi, cadangan, dompet bersama, dan foto struk lewat server aplikasi.
2. Data dimasukkan sendiri oleh pengguna lewat ketikan, impor berkas, atau foto struk.
3. Satu akun dipakai oleh satu orang. Dompet bersama menghubungkan beberapa akun.
4. Semua anggota dompet bersama adalah orang dewasa.
5. Aplikasi hanya mencatat dan tidak memindahkan uang. "Setoran" ke dompet bersama hanyalah catatan.
6. Harga investasi diisi sendiri, bukan harga langsung dari pasar.
7. Masalah pengguna di bagian 1.2 belum dibuktikan lewat riset pengguna.

---

## 7. Fitur hasil riset

> R-1 sampai R-4 **masuk versi pertama**. **[Owner]** R-5 dan R-6 **ditunda** dan tidak masuk tahap pengerjaan. Rincian kriterianya tetap berstatus usulan sampai PRD disetujui. Alasan dan sumbernya ada di `RISET-FITUR.md`.

| Kode | Fitur | Manfaat | Beban | Versi pertama |
|---|---|---|---|---|
| R-1 | Transaksi berulang untuk gaji dan transfer rutin | Transaksi rutin tidak perlu diketik ulang | Kecil | ✓ |
| R-2 | Awal bulan sesuai tanggal gajian | Anggaran mengikuti siklus uang pengguna | Sedang | ✓ |
| R-3 | Transaksi favorit | Hal yang sering berulang lebih cepat dicatat | Kecil | ✓ |
| R-4 | Satu transaksi dibagi ke beberapa kategori | Satu struk bisa memuat beberapa jenis belanja | Sedang | ✓ |
| R-5 | Perkiraan sisa uang setelah tagihan mendatang | Kekurangan uang terlihat sebelum jatuh tempo | Kecil sampai sedang | — |
| R-6 | Pengingat mencatat | Membantu pengguna yang sering lupa mencatat | Kecil | — |

**Kriteria terima singkat**

| Kode | Kriteria |
|---|---|
| R-1.1 | Gaji Rp5.000.000 setiap tanggal 25 muncul sebagai "menunggu konfirmasi". Saldo baru berubah setelah dikonfirmasi, dan setiap periode hanya tercatat sekali. |
| R-1.2 | Bila aplikasi tidak dibuka selama dua periode, keduanya muncul. Aturan akhir bulan mengikuti TAG-1. |
| R-2.1 | Dengan awal tanggal 25, transaksi 24 Desember masuk periode 25 November sampai 24 Desember. Transaksi 25 Desember masuk periode berikutnya. |
| R-2.2 | Mengubah tanggal awal tidak mengubah periode yang sudah lewat. Anggaran dan laporan pribadi memakai periode yang sama sesuai TGL-5. |
| R-2.3 | Saat tanggal awal diubah, aplikasi menampilkan rentang periode peralihan sebelum disimpan. Setiap transaksi masuk tepat satu periode, tanpa hari yang terlewat atau dihitung dua kali. Bila tanggal awal yang baru sudah lewat, bulan baru mulai dari tanggal itu, dan kedua periode memakai batas penuh. **[Owner]** |
| R-3.1 | Memilih favorit "Kopi" hanya mengisi nama. Nominal, kategori, dompet, dan tanggal tidak berubah. Pengguna masih bisa mengubah nama itu sebelum menyimpan. **[Owner]** Daftar favorit terpisah untuk pengeluaran, pemasukan, dan transfer. **[Owner]** |
| R-3.2 | Mengubah atau menghapus favorit tidak mengubah transaksi lama. |
| R-3.3 | Favorit tampil paling banyak dua baris di layar catat. Tombol terakhir menambah favorit baru. **[Owner]** Yang terakhir dipakai ada di depan, dan nama yang sama ditolak di daftar yang sama. **[Owner]** Rincian teknis: favorit dianggap dipakai saat namanya dipilih. |
| R-4.1 | Dibuka dari pilihan kategori di Catat transaksi, baris "Bagi ke beberapa kategori". **[Owner]** Belanja Rp100.000 dibagi menjadi makan Rp70.000 dan rumah Rp30.000. Saldo berkurang sekali Rp100.000, dan setiap anggaran memakai bagiannya. Nominal diisi dulu, lalu dibagi ke minimal dua kategori berbeda sampai jumlahnya pas. Kategori yang sudah dipilih di isian menjadi bagian pertama dengan nominal kosong. Saringan per kategori hanya menghitung bagian kategori itu. **[Owner]** |
| R-4.2 | Untuk belanja Rp100.000, pembagian Rp60.000 dan Rp30.000 belum bisa disimpan, dan aplikasi menampilkan sisa Rp10.000. Simpan di Bagi kategori kembali ke isian, lalu catatan disimpan dari sana. Setiap bagian bisa dihapus, juga saat tinggal dua, dan Simpan tetap ditolak sampai ada dua kategori. **[Owner]** |
| R-5.1 | Saldo pribadi Rp2.000.000, uang disisihkan Rp300.000, dan tagihan mendatang Rp750.000 menghasilkan perkiraan Rp950.000. |
| R-5.2 | Hasilnya diberi label "perkiraan" beserta rentang tanggal dan rinciannya, tanpa saran keuangan. Uang masuk yang belum diterima tidak dihitung. |
| R-6.1 | Pengingat mati secara bawaan. Setelah diaktifkan, pengguna memilih jamnya, dan pengingat tidak muncul bila hari itu sudah ada catatan. |

---

## 8. Menunggu owner

### 8.1 Pertanyaan yang sudah dijawab

| No. | Pertanyaan | Jawaban owner, 21 Desember 2026 | Akibatnya |
|---|---|---|---|
| 1 | Apakah foto struk dibaca di HP atau dikirim ke server, dan apakah fotonya disimpan? | Dibaca di server. Penyimpanan foto diputuskan 23 Desember 2026 (P-6). Jalur kunci API sendiri ditambahkan 23 Desember 2026 (AI-1). | Perlu internet, izin pengiriman, dan biaya server. Ketepatannya belum diuji. |
| 2 | Apakah saldo dompet bersama ikut dihitung dalam total kekayaan pribadi? | Tidak, terpisah. | Uang yang sama tidak dihitung penuh oleh beberapa orang. Pengguna melihat dua angka. |
| 3 | Usulan riset R-1 sampai R-6 mana yang masuk versi pertama? | R-1 sampai R-4. | R-2 dan R-4 mengubah aturan dasar, jadi dirancang sejak tahap 1. R-5 dan R-6 menyusul. |

### 8.2 Usulan yang dipakai sampai owner memutuskan

| Kode | Topik | Status | Rekomendasi | Perlu diputuskan |
|---|---|---|---|---|
| P-1 | Penerbit | [Owner] Diubah | Android memakai akun perorangan dulu. Badan hukum diputuskan lagi untuk iPhone. | Sebelum pengajuan iPhone |
| P-2 | Urutan rilis | [Owner] Diambil | Android lebih dulu, lalu iPhone. | Sudah diputuskan |
| P-3 | Model biaya | [Owner] Diubah | Catatan di HP gratis. Sinkronisasi, cadangan, dompet bersama, dan foto struk lewat server berbayar. Selama masa uji semuanya gratis. | Harganya sebelum pembayaran dibuat |
| P-4 | Pasar dan mata uang | [Owner] Diambil | Indonesia, Bahasa Indonesia, dan rupiah. Pilihan bahasa lain (i18n) menyusul. | Sudah diputuskan |
| P-5 | Usia minimum | [Owner] Tidak diambil | Tidak ada baris usia dan tidak ada persetujuan tambahan di aplikasi. | Sudah diputuskan |
| P-6 | Simpan foto struk | [Owner] Diubah | Dihapus, kecuali pengguna menyalakan penyimpanan di Preferensi. | Sudah diputuskan |
| P-7 | Akun untuk foto struk | [Owner] Diubah | Jalur server wajib akun dan dibatasi per akun. Kunci API sendiri tanpa akun dan tanpa batas dari aplikasi. | Sudah diputuskan. Batasnya 50 foto per akun per bulan |
| P-8 | Biaya masa uji | [Owner] Diambil | Server, email, dan AI paling banyak Rp200.000 per bulan selama masa uji. | Sudah diputuskan |

### 8.3 Langkah berikutnya

1. PRD disetujui owner pada 23 Desember 2026.
2. Usulan teknologi dan biaya disetujui owner pada 24 Desember 2026. Penyedia AI di jalur server adalah SumoPod dengan model DeepSeek, dan batasnya 50 foto per akun per bulan.
3. Repo dibuat di laptop ini, lalu tahap 1 (Catat uang) dimulai dengan data contoh.
4. Enkripsi end-to-end diputuskan owner pada 27 Desember 2026. Spesifikasinya ditulis sebelum kode tahap 2 dimulai.
5. P-1 sampai P-3 dijawab owner pada 29 Desember 2026. Pekerjaan berikutnya adalah tahap 2 sampai 9 menuju MVP (3.1).
