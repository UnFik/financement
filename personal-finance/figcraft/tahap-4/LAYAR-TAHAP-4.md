# Layar tahap 4 di fitur-1-3.figcraft

Dibuat 30 Desember 2026 untuk tugas 1.1 sampai 1.8 dari perubahan `add-bills`, sesuai keputusan 149 sampai 155 dan 157. Berkas utama tetap satu: `figcraft/fitur-1-3.figcraft`. Satu nomor berlaku untuk terang dan gelap: versi gelap memakai mode variabel Semantic = Dark. Gambar di folder ini adalah ekspor dari berkas itu, dengan nama `-terang.png` dan `-gelap.png`. Data contoh saja.

Masuk dan Keluar berisi nomor layar dari tautan ketuk, tanpa tautan di bilah status dan judul. Angka dalam kurung adalah nomor bagian lain. "keadaan saja" berarti tidak ada tombol biasa yang menuju ke sana.

## Ringkasan

104 layar baru di 15 bagian: 3.16 sampai 3.22, 2.13, 1.34 sampai 1.38, 0.29, dan 0.30. Huruf Z di akhir nomor berarti teks 200%. Pilihan beberapa batas dari tahap 3 ada di `figcraft/tahap-3/LAYAR-TAHAP-3.md`.

## Skenario dan teks pastinya

Setiap kutipan dicocokkan dengan isi layar di berkas desain.

| Tugas | Skenario | Layar | Teks pasti |
| --- | --- | --- | --- |
| 1.1 | bill-payments: jumlah tagihan yang berubah | 07, 50A, 50B, 50C, 50Z | "Catat pembayaran Listrik?", "Ubah nominalnya kalau tagihannya berbeda.", "Nominal terakhir Rp 485.000.", "Perkiraan" |
| 1.1 | bill-payments: No amount | 50D, 50E, 50F, 50FZ | "Isi nominal sesuai tagihan bulan ini.", "Isi nominal", "Belum ada nominal bulan lalu.", "Isi nominal yang dibayar." |
| 1.1 | bill-payments: pembayaran sebagian | 51, 51A, 51B, 51AZ | "Bayar sebagian", "Catat sebagian", "Bayar sisa Rp 320.000", "Sisa, belum lunas" |
| 1.1 | bill-payments: More than the rest | 51C, 51CZ | "Isi paling banyak Rp 320.000." |
| 1.1 | bill-payments: The due date is paid again | 53D | "Belum dipulihkan. Listrik 19 Des sudah dibayar dengan catatan lain." |
| 1.1 | bill-payments: kartu untuk tagihan kartu kredit | 52, 52A, 52B, 52C, 52Z | "Belanjanya sudah dihitung saat terjadi.", "Dicatat sebagai transfer, bukan pengeluaran.", "Ke kartu kredit", "Pilih kartu yang dibayar.", "Keluar tidak bertambah, karena belanjanya sudah dihitung." |
| 1.1 | bill-payments: belum ada kartu | 52D | "Belum ada kartu", "Tambah kartunya dulu supaya bisa dicatat.", "Tambah kartu kredit" |
| 1.2 | bills: A necessary field is empty | 54, 54A, 54Z | "Isi nominal tagihannya.", "Isi nama tagihannya." |
| 1.2 | bills: Skip "Listrik" | 53, 53Z | "Dilewati, tidak ada yang dicatat" |
| 1.2 | bills: tagihan dihentikan | 53A, 53B | "Tidak ada jatuh tempo baru. Yang ini menunggu sampai dibayar atau dilewati.", "Tagihan dihentikan" |
| 1.2 | bills: tanggal pertama setelah perubahan | 53C | "Setelah itu", "Kembali ke tanggal 25" |
| 1.2 | installments: cicilan dihitung penuh | 3952, 22116 | "Cicilan dihitung penuh: Rp 620.000 masuk anggaran dan Keluar.", "Cicilan dihitung penuh, di anggaran dan di Keluar." |
| 1.2 | installments: 12 dari 12 lunas | 53E | "Lunas semua", "12 lunas, 0 belum", "Cicilan selesai. Tidak ada tagihan dan pengingat lagi." |
| 1.2 | bill-budgets: The name is already a category | 54B, 54C, 54D, 54BZ | "Kategori Internet sudah ada. Ganti nama atau pilih pos lain.", "Pembayaran masuk kategori Internet yang sudah ada." |
| 1.4 | bill-budgets: Archive a category in use | 54E, 54EZ | "Listrik dipakai tagihan yang masih aktif. Hentikan tagihannya atau pindahkan ke pos lain dulu." |
| 1.4 | budgets: kategori yang hanya berisi tagihan melewati batas | 55, 55A, 55Z | "Batasnya dari tagihan, jadi tidak bisa ditutup dari kategori lain." |
| 1.4 | budgets: sumber pindah batas dan "Masih ditagih" | 55B, 55C, 55D | "Uang untuk tagihan tidak bisa dipindah.", "Rp 485.000 untuk tagihan", "Masih ditagih", "Bisa dipindah", "Tagihan yang belum dibayar belum dihitung terpakai." |
| 1.3 | recurring-records: kategori pemasukan dan dompet kedua | 56, 56A, 56B, 56C, 56Z, 56AZ | "Kategori", "Dari dompet", "Ke dompet" |
| 1.3 | recurring-records: ubah nominal saat konfirmasi | 57, 57A, 57B, 57C, 57G, 57Z | "Konfirmasi Gaji 25 Okt?", "Perubahan nominal hanya untuk periode ini.", "Dari jadwal Rp 5.000.000.", "Gaji 25 Okt dicatat", "Rp 4.750.000 masuk saldo." |
| 1.3 | recurring-records: An amount of zero | 57D, 57DZ | "Isi nominal yang diterima." |
| 1.3 | recurring-records: lewati periode | 57, 57E | "Lewati periode ini", "Gaji 25 Okt dilewati", "Tidak ada catatan. Saldo tetap." |
| 1.3 | recurring-records: dompet diarsipkan | 57F | "Dompet ini diarsipkan. Aktifkan lagi dulu.", "Buka Dompet" |
| 1.3 | recurring-records: hentikan jadwal | 58, 58A, 58B, 58AZ | "Hentikan Gaji?", "Tidak ada periode baru. 25 Nov tetap menunggu, dan catatan lama tetap ada.", "Hentikan jadwal", "Jadwal Gaji dihentikan", "25 Nov masih menunggu." |
| 1.5 | bill-sync: dua pembayaran untuk satu jatuh tempo | 59A, 59F, 59G, 59AZ | "Pembayaran mana yang dipakai?", "Pakai dari HP ini", "Pakai dari HP lain", "Dibayar di dua HP. Pilih pembayaran yang dipakai.", "Pembayaran dipilih", "Yang lain ada di Tempat sampah." |
| 1.5 | bill-sync: dua versi tagihan | 59B, 59BZ | "Mana yang benar?", "Sampai kamu memilih, semua HP memakai Rp 400.000." |
| 1.5 | bill-sync: Pay and skip | 59C, 59CZ | "Listrik 19 Des dibayar?", "Ya, pakai pembayaran", "Tidak, lewati" |
| 1.5 | bill-sync: Two different amounts | 59D, 59DZ | "Gajinya berapa?", "Pakai Rp 4.750.000 dari HP ini", "Pakai Rp 5.000.000 dari HP lain" |
| 1.5 | bill-sync: Confirm and skip | 59E, 59EZ | "Gaji 25 Des sudah masuk?", "Ya, pakai catatannya", "Tidak, lewati" |
| 1.5 | sync-consent: Read the consent | 2507, 71636 | "40 catatan dan saldonya, batas anggaran, awal bulan, dana kembali, tagihan, dan transaksi rutin", "Apakah akun ini memakai anggaran, dana kembali, tagihan, atau transaksi rutin, serta jumlah perubahannya, bukan isinya", "Nominal, nama, kategori, dompet, tanggal, isi catatan tambahan, batas anggaran, awal bulan, dana kembali, tagihan, pembayaran, dan transaksi rutin" |
| 1.6 | app-navigation: The state of the notifications | 60, 60A, 60B, 60AZ | "Tidak diizinkan", "Menunggu izin dari HP", "Buka pengaturan HP", "Nonaktif", "Tidak ada pengingat. Pilihan di setiap tagihan tetap tersimpan." |
| 1.7 | bills: Take the skip of "Listrik" back, sebelum | 53, 53Z | "Dilewati, tidak ada yang dicatat", "Batal lewati" |
| 1.7 | bills: Take the skip of "Listrik" back, sesudah | 61, 61Z | "Listrik 19 Des batal dilewati", "Belum dibayar. Saldo tetap.", "Terlambat 2 hari", "Rp 485.000" |
| 1.7 | bills: Pay after the skip was taken back | 61C, 61CZ | "dibayar 21 Des", "19 Jan 2027", "Rp 485.000" |
| 1.7 | bills: A later date is already paid | 61A, 61AZ | "Listrik 19 Des batal dilewati", "Belum dibayar. Saldo tetap.", "Terlambat 2 hari", "19 Jan 2027" |
| 1.7 | bills: Two fast taps | 61, 61Z | "Listrik 19 Des batal dilewati", "Belum dibayar. Saldo tetap." |
| 1.7 | bills: The date is after the stop | 61B, 61BZ | "Tagihan dihentikan", "19 Jan 2027", "Dilewati, tidak ada yang dicatat" |
| 1.7 | recurring-records: The salary came late, sebelum | 62, 62Z | "Periode yang dilewati", "25 Okt", "Dilewati, tidak ada yang dicatat", "Batal lewati" |
| 1.7 | recurring-records: The salary came late, sesudah | 62A, 62AZ | "Gaji 25 Okt batal dilewati", "Menunggu lagi. Saldo tetap." |
| 1.7 | recurring-records: The salary came late, keduanya menunggu | 09 (3144) | "Belum masuk saldo", "Rp 10.000.000", "2 periode menunggu konfirmasimu" |
| 1.7 | recurring-records: Confirm after the skip was taken back | 62C, 62CZ | "Gaji 25 Okt dicatat", "Rp 5.000.000 masuk saldo.", "Konfirmasi 25 Nov" |
| 1.7 | recurring-records: jadwal sudah dihentikan | 62B, 62BZ | "Jadwal dihentikan", "Periode yang dilewati", "Batal lewati" |
| 1.8 | bills: Open a stopped bill, daftar | 63, 63Z | "Belum dibayar", "Rp 970.000", "Akan jatuh tempo", "Dihentikan", "Listrik" |
| 1.8 | bills: Open a stopped bill, halaman tagihan | 53B, 53BZ | "19 Des", "Dilewati, tidak ada yang dicatat", "Batal lewati" |
| 1.8 | bills: A stopped bill is still late | 63A, 63AZ | "Rp 1.455.000", "Listrik", "Terlambat 2 hari · 19 Des", "Sudah dibayar" |
| 1.8 | recurring-records: Open a stopped schedule, 25 Nov masih menunggu | 58B, 58BZ | "Rp 5.000.000", "1 periode menunggu konfirmasimu", "Menunggu", "Dihentikan", "Gaji" |
| 1.8 | recurring-records: Open a stopped schedule, tidak ada yang menunggu | 58C, 58CZ | "Belum masuk saldo", "Rp 0", "Tidak ada yang menunggu", "Dihentikan", "Gaji", "Atur jadwal" |
| 1.8 | recurring-records: Open a stopped schedule, halaman jadwal | 62B, 62BZ | "Jadwal dihentikan", "25 Okt", "Batal lewati" |
| 1.8 | recurring-records: Nothing is stopped | 09 (3144) | "Menunggu", "Berikutnya" |
| 1.8 | app-navigation: menu bawah saat teks 200% | 63BZ | "Beranda", "Anggaran", "Tagihan", "Laporan" |

## Batal lewati (tugas 1.7)

Pengguna mengetuk "Batal lewati" satu kali. Tidak ada pertanyaan sebelumnya. Nama tombol ini berbeda dari "Batal", yang menutup panel.

Teks untuk pembaca layar tidak terlihat di gambar:

| Bagian | Tagihan | Transaksi rutin |
| --- | --- | --- |
| Baris | "19 Desember 2026, dilewati, tidak ada yang dicatat" | "25 Oktober 2026, dilewati, tidak ada yang dicatat" |
| Tombol | "Batal lewati Listrik 19 Desember 2026, Rp 485.000" | "Batal lewati Gaji 25 Oktober 2026, Rp 5.000.000" |
| Hasil | "Listrik 19 Desember 2026 batal dilewati. Belum dibayar, Rp 485.000. Saldo tetap." | "Gaji 25 Oktober 2026 batal dilewati. Menunggu konfirmasi lagi, Rp 5.000.000. Saldo tetap." |

- **Yang hilang sesudah ketukan:** baris yang dilewati. Kalau tidak ada lagi periode yang dilewati, judul "Periode yang dilewati" ikut hilang.
- **Fokus pembaca layar:** pindah ke pemberitahuan hasil, karena tombolnya sudah tidak ada.
- **Belum jatuh tempo:** teks hasilnya sama. Status di kartu lalu menyebut sisa harinya, bukan "Terlambat".
- **Dua ketukan cepat:** ketukan kedua tidak mengubah apa pun, jadi layarnya sama dengan 61.
- **Tagihan yang dihentikan:** tombol tetap ada untuk tanggal sebelum tagihan dihentikan (19 Des di 53B dan 61B). Tanggal sesudahnya tidak punya tombol (19 Jan 2027 di 61B). Hasil dari 53B dan 61B adalah 53A dengan pemberitahuan dari 61.
- **Komponen baru:** "Riwayat/Baris/Dilewati, batal lewati" dengan tombol 114 x 48, serta dua bentuk 200%: baris itu dan pemberitahuan.
- **Teks 200% di 360 x 640:** layar 53Z, 53BZ, dan 61Z sampai 62CZ selebar 360. Gambarnya menunjukkan seluruh isi yang digulir. Setiap tombol muat utuh dalam tinggi 640.

## Grup "Dihentikan" (tugas 1.8)

- **Tempat:** grup terakhir di "Tagihan", sesudah "Akan jatuh tempo" dan sebelum kartu "Pengingat". Di "Transaksi rutin", sesudah "Menunggu" dan "Berikutnya", sebelum catatan tentang saldo.
- **Isi baris:** ikon, nama, dan panah. Tidak ada jumlah, tanggal, atau tombol. Seluruh baris bisa diketuk.
- **Ketukan:** "Listrik" membuka 53B atau 61B, "Gaji" membuka 62B. Tombol kembali menuju daftarnya lagi.
- **Tanpa yang dihentikan:** grup dan judulnya tidak ada (3806 dan 09).
- **Tagihan yang dihentikan tetapi terlambat:** tetap di kartu terlambat (63A) dan tidak ada di grup ini. Ketukan membuka 53A.
- **Jumlah:** grup ini tidak mengubah "Belum masuk saldo" dan jumlah periode yang menunggu. "Belum dibayar" di 63 adalah Rp 350.000 + Rp 620.000 = Rp 970.000.
- **Tidak ada yang menunggu (58C):** memakai teks yang sudah ada di 56C, "Tidak ada yang menunggu".
- **Pembaca layar:** "Dihentikan" adalah judul grup. Baris dibaca sebagai tombol dengan nama tagihan atau jadwal.
- **Komponen baru:** "Rincian/Baris/Buka, nama saja" (tinggi 68), "Teks 200%/Baris, nama saja", "Teks 200%/Kepala, dengan tindakan".

## Menu bawah saat teks besar (tugas 1.8)

Tidak ada menu "Lainnya": `app-navigation` meminta empat halaman dan tombol tambah tetap terlihat. Label juga tidak disingkat. Saat teks besar, menu menjadi dua baris.

| Bagian | Ukuran di lebar 360 |
| --- | --- |
| Kapan | Teks HP di atas 130%, sama dengan `isLargeText` |
| Menu | Tinggi 128, ditambah ruang aman di bawah layar |
| Kiri | Beranda di atas Anggaran, masing-masing 148 x 56 |
| Tengah | Tombol tambah 56 x 56 |
| Kanan | Tagihan di atas Laporan, masing-masing 156 x 56 |
| Ikon | 24 x 24, di sebelah kiri label |
| Label | 22, paling besar 1,8 kali dari 12. Pada 24, "Anggaran" menyentuh tombol tambah |
| Jumlah terlambat | Di kanan label "Tagihan", tinggi 22, teks 16. "9+" muat |

- **Halaman yang sedang dibuka:** ikon terisi dan label warna utama, sama dengan menu biasa.
- **Urutan pembaca layar:** Beranda, Anggaran, Tambah, Tagihan, Laporan. Nama tombolnya tidak berubah.
- **63BZ** menunjukkan satu layar 360 x 640. Menu memakai 128 dari 640, dan isi digulir di atasnya.
- **63Z dan 63AZ** menunjukkan seluruh isi yang digulir, dengan menu di ujung bawah.

## 104 layar baru

### 0.29 Tagihan dan gaji yang perlu dipilih

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 84964 | 59 / Lima data tagihan perlu dipilih | SINK-5, SINK-6, TAG-2, R-1.1 | 59A, 59B, 59C, 59D, 59E, 59AZ, 59BZ, 59CZ, 59DZ, 59EZ | 47 (0.28), 59A, 59B, 59C, 59D, 59E |
| 85026 | 59A / Listrik dibayar di dua HP | TAG-2, SINK-5, UMUM-5 | 59, 59F | 59, 59G |
| 85069 | 59B / Internet, dua versi tagihan | SINK-5, TAG-6 | 59 | 59 |
| 85120 | 59C / Listrik dibayar dan dilewati | SINK-6, TAG-2, TAG-4 | 59 | 59 |
| 85165 | 59D / Gaji 25 Des, dua nominal | R-1.1, SINK-5 | 59 | 59 |
| 85216 | 59E / Gaji dicatat dan dilewati | R-1.1, SINK-6 | 59 | 59 |
| 85265 | 59F / Listrik perlu dipilih | TAG-2, AKSES-1 | keadaan saja | 01 (3.01), 59A |
| 85312 | 59G / Pembayaran sudah dipilih | TAG-2, SINK-5 | 59A, 59AZ | 01 (3.01) |
| 85356 | 59AZ / Listrik dibayar dua kali, teks 200% | TAG-2, AKSES-3 | keadaan saja | 59, 59G |
| 85382 | 59BZ / Internet, dua versi, teks 200% | SINK-5, AKSES-3 | keadaan saja | 59 |
| 85408 | 59CZ / Listrik dibayar atau dilewati, teks 200% | SINK-6, AKSES-3 | keadaan saja | 59 |
| 85434 | 59DZ / Gaji dua nominal, teks 200% | R-1.1, AKSES-3 | keadaan saja | 59 |
| 85460 | 59EZ / Gaji dicatat atau dilewati, teks 200% | R-1.1, AKSES-3 | keadaan saja | 59 |

### 0.30 Notifikasi

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 85488 | 60 / Pengaturan, notifikasi tidak diizinkan | TAG-5, UMUM-7 | keadaan saja | 03 (0.01), 06 (0.03), 60A, 22AC (1.23), 09 (1.04), 01 (6.01) |
| 85540 | 60A / Notifikasi tanpa izin | TAG-5, TAG-9 | 60 | 05B (0.03) |
| 85584 | 60B / Pengingat tagihan dimatikan | TAG-5, TAG-21 | keadaan saja | 05B (0.03), 24 (0.03) |
| 85623 | 60AZ / Notifikasi tanpa izin, teks 200% | TAG-5, AKSES-3 | keadaan saja | 05B (0.03) |

### 1.34 Isian transaksi rutin

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 83757 | 56 / Jadwal gaji, dengan kategori | R-1, R-1.1 | 56C, 58B (1.36), 58C (1.38), 58BZ (1.38), 58CZ (1.38) | 09 (1.04) |
| 83835 | 56A / Jadwal transfer, dua dompet | R-1, CAT-3 | 56B, 56C | 09 (1.04), 56B, 56C |
| 83915 | 56B / Pilih dompet tujuan | R-1, CAT-3 | 56A | 56A, 18 (1.08) |
| 83991 | 56C / Transaksi rutin, dua jadwal | R-1, R-1.1 | 56A, 56AZ, 57G (1.35) | 05 (0.03), 58 (1.36), 56A, 56 |
| 84033 | 56Z / Jadwal gaji, teks 200% | R-1, AKSES-3 | keadaan saja | 09 (1.04) |
| 84069 | 56AZ / Jadwal transfer, teks 200% | R-1, AKSES-3 | keadaan saja | 09 (1.04), 56C |

### 1.35 Konfirmasi dan lewati periode

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 84107 | 57 / Konfirmasi Gaji 25 Okt | R-1.1, R-1.2 | 09 (1.04), 57A, 57C, 57D, 57E, 58B (1.36), 62C (1.37) | 09 (1.04), 58 (1.36), 57A, 57C, 57E |
| 84189 | 57A / Nominal Gaji 25 Okt | R-1.1 | 57, 57B, 57D | 57, 58 (1.36) |
| 84286 | 57B / Konfirmasi Gaji, nominal diganti | R-1.1 | keadaan saja | 57A, 58 (1.36), 09 (1.04), 57C, 57E |
| 84368 | 57C / Gaji 25 Okt sudah dicatat | R-1.1 | 57, 57B, 57Z | 05 (0.03), 57, 58 (1.36) |
| 84421 | 57D / Konfirmasi Gaji, nominal kosong | R-1.1 | keadaan saja | 57, 58 (1.36), 09 (1.04), 57A, 57E |
| 84507 | 57E / Gaji 25 Okt dilewati | R-1.1 | 57, 57B, 57D, 57F, 57Z, 57DZ | 05 (0.03), 57, 58 (1.36), 62 (1.37) |
| 84560 | 57F / Dompetnya diarsipkan | R-1.1, CAT-1 | keadaan saja | 09 (1.04), 58 (1.36), 16 (1.07), 57E |
| 84644 | 57G / Konfirmasi transfer 26 Des | R-1.1, CAT-3 | keadaan saja | 56C (1.34) |
| 84709 | 57Z / Konfirmasi Gaji, teks 200% | R-1.1, AKSES-3 | 62CZ (1.37), 58BZ (1.38) | 09 (1.04), 57C, 57E |
| 84737 | 57DZ / Nominal kosong, teks 200% | R-1.1, AKSES-3 | keadaan saja | 09 (1.04), 57E |

### 1.36 Hentikan jadwal

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 84769 | 58 / Ubah jadwal Gaji | R-1, R-1.1 | 09 (1.04), 56C (1.34), 57 (1.35), 57A (1.35), 57B (1.35), 57C (1.35), 57D (1.35), 57E (1.35), 57F (1.35), 58A, 58AZ, 62C (1.37), 62CZ (1.37) | 09 (1.04), 58A |
| 84842 | 58A / Hentikan Gaji | R-1.1 | 58, 62 (1.37), 62A (1.37) | 58, 58B |
| 84904 | 58B / Gaji dihentikan | R-1.1 | 58A, 62B (1.37) | 05 (0.03), 57 (1.35), 56 (1.34), 62B (1.37) |
| 84944 | 58AZ / Hentikan Gaji, teks 200% | R-1.1, AKSES-3 | 62Z (1.37), 62AZ (1.37) | 58, 58BZ (1.38) |

### 1.37 Batal lewati periode rutin

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 86049 | 62 / Ubah jadwal Gaji, 25 Okt dilewati | R-1.1 | 57E (1.35) | 09 (1.04), 62A, 58A (1.36) |
| 86134 | 62A / Gaji 25 Okt batal dilewati | R-1.1 | 62 | 09 (1.04), 58A (1.36) |
| 86212 | 62B / Jadwal dihentikan, 25 Okt dilewati | R-1.1 | 58B (1.36), 58C (1.38) | 58B (1.36) |
| 86257 | 62C / Gaji 25 Okt dicatat sesudahnya | R-1.1 | keadaan saja | 05 (0.03), 58 (1.36), 57 (1.35) |
| 86310 | 62Z / Ubah jadwal, 25 Okt dilewati, teks 200% | R-1.1, AKSES-3 | keadaan saja | 09 (1.04), 62AZ, 58AZ (1.36) |
| 86356 | 62AZ / Gaji batal dilewati, teks 200% | R-1.1, AKSES-3 | 62Z | 09 (1.04), 58AZ (1.36) |
| 86399 | 62BZ / Jadwal dihentikan, teks 200% | R-1.1, AKSES-3 | 58BZ (1.38), 58CZ (1.38) | 58BZ (1.38) |
| 86421 | 62CZ / Gaji dicatat sesudahnya, teks 200% | R-1.1, AKSES-3 | keadaan saja | 05 (0.03), 57Z (1.35), 58 (1.36) |

### 1.38 Jadwal yang dihentikan di daftar

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 88129 | 58C / Tidak ada yang menunggu, Gaji dihentikan | R-1.1 | keadaan saja | 05 (0.03), 62B (1.37), 56 (1.34) |
| 88160 | 58BZ / Gaji dihentikan, teks 200% | R-1.1, AKSES-3 | 58AZ (1.36), 62BZ (1.37) | 05 (0.03), 62BZ (1.37), 57Z (1.35), 56 (1.34) |
| 88198 | 58CZ / Tidak ada yang menunggu, teks 200% | R-1.1, AKSES-3 | keadaan saja | 05 (0.03), 62BZ (1.37), 56 (1.34) |

### 2.13 Batas dari tagihan

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 83486 | 55 / Listrik melebihi batas | ANG-10, TAG-11, TAG-12 | 55A | 01 (2.01), 55A |
| 83531 | 55A / Tambah batas Listrik | ANG-9, ANG-10, TAG-11 | 55, 55Z | 55, 01 (2.01) |
| 83582 | 55B / Tutup dari, pos dengan tagihan | ANG-10, TAG-12 | keadaan saja | 03 (2.01), 01C (2.05), 01D (2.05) |
| 83644 | 55C / Rumah, masih ditagih | TAG-12, ANG-10 | keadaan saja | 01 (2.01), 12 (3.03), 02 (2.01) |
| 83689 | 55D / Pos Uang sekolah, dibayar sebagian | TAG-8, TAG-12 | keadaan saja | 01 (2.01), 51B (3.17), 51C (3.17) |
| 83731 | 55Z / Listrik melebihi batas, teks 200% | ANG-10, AKSES-3 | keadaan saja | 01 (2.01), 55A |

### 3.16 Nominal saat membayar

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 81606 | 50A / Nominal Listrik | TAG-18, TAG-2 | 07 (3.02), 50B | 07 (3.02) |
| 81677 | 50B / Bayar Listrik, nominal diganti | TAG-18, TAG-2 | keadaan saja | 50A, 12 (3.03), 50C |
| 81742 | 50C / Listrik lunas, perkiraan berikutnya | TAG-18, TAG-2 | 50B, 50Z | 01 (3.01), 03 (3.01) |
| 81790 | 50D / Bayar Air, belum ada nominal | TAG-18 | 50F, 50E, 50FZ | 01 (3.01), 50E, 50F |
| 81858 | 50F / Bayar Air, nominal kosong | TAG-18 | 50D | 50D, 01 (3.01), 50E |
| 81930 | 50E / Nominal Air | TAG-18 | 50D, 50F | 50D |
| 82004 | 50Z / Bayar Listrik, teks 200% | TAG-18, AKSES-3 | keadaan saja | 12 (3.03), 50C |
| 82034 | 50FZ / Nominal kosong, teks 200% | TAG-18, AKSES-3 | keadaan saja | 50D, 01 (3.01) |

### 3.17 Bayar sebagian untuk semua tagihan

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 82068 | 51 / Uang sekolah, bisa dibayar sebagian | TAG-8, TAG-4 | 51A, 51AZ | 01 (3.01), 51A, 03 (3.01) |
| 82108 | 51A / Bayar sebagian, Uang sekolah | TAG-8 | 51 | 51, 51B |
| 82158 | 51B / Uang sekolah, sisa Rp 320.000 | TAG-8, TAG-4 | 55D (2.13), 51A, 51C, 51AZ, 51CZ | 01 (3.01), 51C, 03 (3.01) |
| 82205 | 51C / Bayar sisa, terlalu besar | TAG-8 | 55D (2.13), 51B | 51B |
| 82258 | 51AZ / Bayar sebagian, teks 200% | TAG-8, AKSES-3 | keadaan saja | 51, 51B |
| 82287 | 51CZ / Terlalu besar, teks 200% | TAG-8, AKSES-3 | keadaan saja | 51B |

### 3.18 Bayar tagihan kartu kredit

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 82315 | 52 / Kartu kredit | TAG-15, CAT-10 | 52A, 52D, 52Z | 01 (3.01), 52A, 03 (3.01) |
| 82355 | 52A / Bayar kartu kredit | TAG-15, CAT-10 | 52, 52B | 52, 52B, 52C |
| 82423 | 52B / Pilih kartu kredit | TAG-15, CAT-10 | 52A | 52A, 18H (1.25) |
| 82485 | 52C / Kartu kredit lunas | TAG-15, CAT-10 | 52A, 52Z | 01 (3.01) |
| 82529 | 52D / Belum ada kartu kredit | TAG-15, CAT-10 | keadaan saja | 52, 18H (1.25) |
| 82597 | 52Z / Bayar kartu kredit, teks 200% | TAG-15, AKSES-3 | keadaan saja | 52, 52C |

### 3.19 Dilewati, dihentikan, dan cicilan selesai

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 82629 | 53 / Listrik, 19 Des dilewati | TAG-4 | 12 (3.03), 61 (3.21), 61A (3.21) | 01 (3.01), 07 (3.02), 03 (3.01), 61 (3.21) |
| 82680 | 53A / Listrik dihentikan, masih terlambat | TAG-16, TAG-4 | 03C (3.05), 53B, 61B (3.21), 53BZ (3.21), 61BZ (3.21), 63A (3.22), 63AZ (3.22), 63BZ (3.22) | 63A (3.22), 07 (3.02), 53B |
| 82715 | 53B / Tagihan dihentikan | TAG-16 | 53A, 63 (3.22) | 63 (3.22), 53A |
| 82769 | 53C / Internet, tanggal periode ini diubah | TAG-6 | keadaan saja | 01 (3.01), 07A (3.02), 03 (3.01) |
| 82813 | 53D / Pembayaran tidak bisa dipulihkan | TAG-3, CAT-6 | keadaan saja | 15 (1.06) |
| 82848 | 53E / Cicilan motor, 12 dari 12 lunas | TAG-7 | keadaan saja | 01 (3.01) |
| 82922 | 53Z / Listrik, dilewati, teks 200% | TAG-4, AKSES-3 | 61Z (3.21), 61AZ (3.21) | 01 (3.01), 07 (3.02), 03 (3.01), 61Z (3.21) |

### 3.20 Isian tagihan yang perlu diperbaiki

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 82950 | 54 / Nominal belum diisi | TAG-1, TAG-6 | keadaan saja | 01 (3.01), 54C |
| 83021 | 54A / Nama belum diisi | TAG-1 | keadaan saja | 01 (3.01), 54C |
| 83093 | 54B / Nama sudah jadi kategori | TAG-10 | 54C | 01 (3.01), 54C |
| 83165 | 54C / Pilih kategori yang sudah ada | TAG-10, TAG-11 | 54, 54A, 54B, 54D | 54B, 01 (3.01), 54D, 02B (3.05) |
| 83276 | 54D / Tagihan memakai kategori yang ada | TAG-10, TAG-11 | 54C | 54C, 01 (3.01) |
| 83346 | 54E / Kategori dipakai tagihan | TAG-20, CAT-7 | keadaan saja | 22AD (1.23) |
| 83383 | 54Z / Nominal dan nama kosong, teks 200% | TAG-1, AKSES-3 | keadaan saja | 01 (3.01) |
| 83423 | 54BZ / Nama sudah jadi kategori, teks 200% | TAG-10, AKSES-3 | keadaan saja | 01 (3.01) |
| 83461 | 54EZ / Kategori dipakai tagihan, teks 200% | TAG-20, AKSES-3 | keadaan saja | 22AD (1.23) |

### 3.21 Batal lewati tagihan

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 85693 | 61 / Listrik 19 Des batal dilewati | TAG-4, TAG-16 | 53 (3.19) | 01 (3.01), 07 (3.02), 03 (3.01), 53 (3.19) |
| 85743 | 61A / Batal dilewati, 19 Jan sudah dibayar | TAG-4 | keadaan saja | 01 (3.01), 07 (3.02), 03 (3.01), 53 (3.19) |
| 85800 | 61B / Dihentikan, 19 Jan tanpa tombol | TAG-16, TAG-4 | keadaan saja | 63 (3.22), 53A (3.19) |
| 85856 | 61C / Dibayar sesudah batal dilewati | TAG-4, TAG-2 | keadaan saja | 01 (3.01), 03 (3.01) |
| 85904 | 53BZ / Tagihan dihentikan, teks 200% | TAG-16, AKSES-3 | 63Z (3.22) | 63Z (3.22), 53A (3.19) |
| 85932 | 61Z / Batal dilewati, teks 200% | TAG-4, AKSES-3 | 53Z (3.19) | 01 (3.01), 07 (3.02), 03 (3.01), 53Z (3.19) |
| 85962 | 61AZ / 19 Jan sudah dibayar, teks 200% | TAG-4, AKSES-3 | keadaan saja | 01 (3.01), 07 (3.02), 03 (3.01), 53Z (3.19) |
| 85995 | 61BZ / 19 Jan tanpa tombol, teks 200% | TAG-16, AKSES-3 | keadaan saja | 63Z (3.22), 53A (3.19) |
| 86023 | 61CZ / Dibayar sesudahnya, teks 200% | TAG-4, AKSES-3 | keadaan saja | 01 (3.01), 03 (3.01) |

### 3.22 Tagihan yang dihentikan di daftar

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 87787 | 63 / Tagihan, Listrik dihentikan | TAG-16 | 53B (3.19), 61B (3.21) | 02 (3.01), 12A (3.03), 05 (3.02), 53B (3.19), 11 (3.03), 03 (0.01), 01 (2.01), 01 (5.01), 01 (1.01) |
| 87864 | 63A / Listrik dihentikan, masih terlambat | TAG-16, TAG-2 | 53A (3.19) | 02 (3.01), 53A (3.19), 07 (3.02), 12A (3.03), 05 (3.02), 11 (3.03), 03 (0.01), 01 (2.01), 01 (5.01), 01 (1.01) |
| 87944 | 63Z / Tagihan, Listrik dihentikan, teks 200% | TAG-16, AKSES-3 | 53BZ (3.21), 61BZ (3.21) | 12A (3.03), 05 (3.02), 53BZ (3.21), 11 (3.03), 03 (0.01), 01 (2.01), 01 (1.01), 01 (5.01) |
| 88010 | 63AZ / Masih terlambat, teks 200% | TAG-16, TAG-2, AKSES-3 | keadaan saja | 53A (3.19), 07 (3.02), 12A (3.03), 05 (3.02), 11 (3.03), 03 (0.01), 01 (2.01), 01 (1.01), 01 (5.01) |
| 88075 | 63BZ / Menu bawah di 360 x 640, teks 200% | TAG-16, AKSES-3 | keadaan saja | 53A (3.19), 03 (0.01), 01 (2.01), 01 (1.01), 01 (5.01) |

## Layar lama yang diubah

| Node | Perubahan |
| --- | --- |
| 4015 | 07 Bayar Listrik: baris "Nominal" yang bisa diubah |
| 2822 | Pengaturan: satu baris pengingat, "Diatur di setiap tagihan" |
| 3952, 22116 | Cicilan motor: Rp 620.000 dihitung penuh, dengan catatannya |
| 28050 | 04C: "Kategori Transportasi tetap aktif setelah tagihannya lunas." |
| 3806 | Daftar tagihan: teks pengingat |
| 2276 | Beranda: Keluar Rp 6.128.000 |
| 37091, 39846, 40102 | Beranda 03D, 03E, 03F: Keluar Rp 6.128.000 (tugas 1.8). Dokumen ini sebelumnya menyebut sudah diganti, padahal belum |
| 59211, 75073, 75155, 75237, 75319 | Beranda tahap 1 dan 2, tanpa tagihan: Keluar Rp 5.508.000 (tugas 1.8) |
| 84904 | 58B: grup "Dihentikan" dengan "Gaji" (tugas 1.8) |
| 4128 | Layar terkunci: 09.00, Selasa 22 Desember |
| 82629, 82715, 82922 | 53, 53B, 53Z: tombol "Batal lewati" di baris 19 Des (tugas 1.7) |
| 2507, 71636 | Persetujuan sinkronisasi: tagihan dan transaksi rutin |

Empat tautan lama juga diarahkan ke layar baru: 3173 ke 57, 3175 ke 58, 4168 ke 53, dan 22584 ke 53A. "Atur jadwal" di 57E sekarang ke 62. Tombol kembali di 53B dan 61B sekarang ke 63, di 53BZ dan 61BZ ke 63Z, di 53A ke 63A, di 62B ke 58B, dan di 62BZ ke 58BZ. "Hentikan jadwal" di 58AZ sekarang ke 58BZ.

## Gambar

| Berkas | Layar |
| --- | --- |
| 15-nominal-saat-membayar | 07, 50A, 50B, 50C, 50D, 50E, 50F |
| 15-nominal-saat-membayar-200 | 50Z, 50FZ |
| 16-bayar-sebagian | 51, 51A, 51B, 51C, 51AZ, 51CZ |
| 17-kartu-kredit | 52, 52A, 52B, 52C, 52D, 52Z |
| 18-dilewati-dihentikan-cicilan | 53, 53A, 53B, 53C, 53D, 53E, 53Z |
| 19-isian-tagihan | 54, 54A, 54B, 54C, 54D, 54E |
| 19-isian-tagihan-200 | 54Z, 54BZ, 54EZ |
| 20-batas-dari-tagihan | 55, 55A, 55B, 55C, 55D, 55Z |
| 21-isian-transaksi-rutin | 56, 56A, 56B, 56C, 56Z, 56AZ |
| 22-konfirmasi-rutin-1 | 57, 57A, 57B, 57C, 57D, 57E |
| 22-konfirmasi-rutin-2 | 57F, 57G, 57Z, 57DZ |
| 23-hentikan-jadwal | 58, 58A, 58B, 58AZ |
| 24-pilihan-antar-hp-1 | 59, 59A, 59B, 59C, 59D, 59E |
| 24-pilihan-antar-hp-2 | 59F, 59G, 59AZ, 59BZ, 59CZ, 59DZ, 59EZ |
| 25-notifikasi | 60, 60A, 60B, 60AZ |
| 26-layar-lama-1 | 2822, 3952, 22116, 28050, 3806, 2276 |
| 26-layar-lama-2 | 2507, 71636 |
| 27-batal-lewati-tagihan | 61, 61A, 61B, 61C |
| 27-batal-lewati-tagihan-200 | 53BZ, 61Z, 61AZ, 61BZ, 61CZ |
| 28-batal-lewati-rutin | 62, 62A, 62B, 62C |
| 28-batal-lewati-rutin-200 | 62Z, 62AZ, 62BZ, 62CZ |
| 29-dihentikan-tagihan | 63, 63A, 53B, 61B |
| 29-dihentikan-tagihan-200 | 63Z, 63AZ, 53BZ |
| 30-dihentikan-rutin | 58B, 58C, 62B |
| 30-dihentikan-rutin-200 | 58BZ, 58CZ, 62BZ |
| 31-menu-bawah-200 | 63BZ, komponen "Teks 200%/Menu bawah", satu bentuk untuk tiap halaman |
| 32-jumlah-beranda | 37091, 39846, 40102, 59211 |
| 32-jumlah-beranda-2 | 75073, 75155, 75237, 75319 |

## Perbedaan dan hal yang belum diatur spesifikasi

- **Periode yang dilewati:** bisa dikembalikan dengan "Batal lewati" (keputusan 157). Sebelumnya dokumen ini menyebut tidak ada tombolnya.
- **Halaman jadwal yang sudah dihentikan (62B):** jalannya sekarang diatur, lewat grup "Dihentikan" di "Transaksi rutin".
- **Menu bawah dua baris:** spesifikasi meminta layar tetap lengkap pada 200%, tetapi tidak menyebut bentuk menunya. Bentuk ini pilihan desain dan perlu persetujuan.
- **"Halaman jadwal":** untuk jadwal yang masih jalan, ini adalah "Ubah jadwal" (62). Tidak ada halaman baru.
- **Menghapus tagihan:** tidak ada (keputusan 154). Yang ada hanya "Hentikan tagihan".
- **Pintu masuk "Bayar sebagian":** spesifikasi tidak menyebut tempatnya. Tombolnya digambar di detail tagihan.
- **Melewati periode rutin:** spesifikasi tidak meminta konfirmasi, jadi tidak digambar.
- **Dompet yang diarsipkan:** periode yang menunggu tetap memakai dompetnya. Karena itu 57F hanya menawarkan mengaktifkan dompet, bukan mengganti jadwal.
- **"Tidak, lewati" di 59C dan 59E:** layar menyebut catatannya pindah ke Tempat sampah. Ini anggapan desain dan perlu dipastikan di spesifikasi.
- **Teks hapus catatan:** ada layar yang menyebut "saldo", ada yang "saldo dan anggaran".
- **Laporan (4612) tetap Rp 5.628.000:** kategori di layar itu berjumlah sama, dan Laporan hanya menghitung bunga Rp 120.000 dari cicilan. Beranda menghitung cicilan penuh, jadi Rp 6.128.000.
- **Beranda tanpa tagihan Rp 5.508.000:** PRD tidak memberi contoh untuk tahap 1 dan 2. Angka ini dari perubahan `add-budgets` (proposal dan `home`).
- **Ikon Air:** memakai ikon kalender, karena pustaka belum punya ikon air.
- **Contoh tambahan:** "Uang sekolah", "Kartu belanja", "Tabungan bulanan", "Lampu", serta angka di 55B dan 58 adalah contoh tampilan, bukan dari skenario.

## Tidak digambar

- Dua versi satu jadwal rutin. Pakai bentuk 59B.
- Teks 200% untuk layar hasil dan pemilih, kecuali hasil "Batal lewati" dan "Jadwal Gaji dihentikan". Isian, pilihan antar HP, dan izin notifikasi sudah punya.

## Belum diuji

HP asli, emulator, dan pembaca layar belum dipakai.
