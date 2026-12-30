# Layar tahap 4 di fitur-1-3.figcraft

Dibuat 30 Desember 2026 untuk tugas 1.1 sampai 1.6 dari perubahan `add-bills`, sesuai keputusan 149 sampai 155. Berkas utama tetap satu: `figcraft/fitur-1-3.figcraft`. Satu nomor berlaku untuk terang dan gelap: versi gelap memakai mode variabel Semantic = Dark. Gambar di folder ini adalah ekspor dari berkas itu, dengan nama `-terang.png` dan `-gelap.png`. Data contoh saja.

Masuk dan Keluar berisi nomor layar dari tautan ketuk, tanpa tautan di bilah status dan judul. Angka dalam kurung adalah nomor bagian lain. "keadaan saja" berarti tidak ada tombol biasa yang menuju ke sana.

## Ringkasan

79 layar baru di 11 bagian: 3.16 sampai 3.20, 2.13, 1.34 sampai 1.36, 0.29, dan 0.30. Huruf Z di akhir nomor berarti teks 200%. Pilihan beberapa batas dari tahap 3 ada di `figcraft/tahap-3/LAYAR-TAHAP-3.md`.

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

## 79 layar baru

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
| 83757 | 56 / Jadwal gaji, dengan kategori | R-1, R-1.1 | 56C, 58B (1.36) | 09 (1.04) |
| 83835 | 56A / Jadwal transfer, dua dompet | R-1, CAT-3 | 56B, 56C | 09 (1.04), 56B, 56C |
| 83915 | 56B / Pilih dompet tujuan | R-1, CAT-3 | 56A | 56A, 18 (1.08) |
| 83991 | 56C / Transaksi rutin, dua jadwal | R-1, R-1.1 | 56A, 56AZ, 57G (1.35) | 05 (0.03), 58 (1.36), 56A, 56 |
| 84033 | 56Z / Jadwal gaji, teks 200% | R-1, AKSES-3 | keadaan saja | 09 (1.04) |
| 84069 | 56AZ / Jadwal transfer, teks 200% | R-1, AKSES-3 | keadaan saja | 09 (1.04), 56C |

### 1.35 Konfirmasi dan lewati periode

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 84107 | 57 / Konfirmasi Gaji 25 Okt | R-1.1, R-1.2 | 09 (1.04), 57A, 57C, 57D, 57E, 58B (1.36) | 09 (1.04), 58 (1.36), 57A, 57C, 57E |
| 84189 | 57A / Nominal Gaji 25 Okt | R-1.1 | 57, 57B, 57D | 57, 58 (1.36) |
| 84286 | 57B / Konfirmasi Gaji, nominal diganti | R-1.1 | keadaan saja | 57A, 58 (1.36), 09 (1.04), 57C, 57E |
| 84368 | 57C / Gaji 25 Okt sudah dicatat | R-1.1 | 57, 57B, 57Z | 05 (0.03), 57, 58 (1.36) |
| 84421 | 57D / Konfirmasi Gaji, nominal kosong | R-1.1 | keadaan saja | 57, 58 (1.36), 09 (1.04), 57A, 57E |
| 84507 | 57E / Gaji 25 Okt dilewati | R-1.1 | 57, 57B, 57D, 57F, 57Z, 57DZ | 05 (0.03), 57, 58 (1.36) |
| 84560 | 57F / Dompetnya diarsipkan | R-1.1, CAT-1 | keadaan saja | 09 (1.04), 58 (1.36), 16 (1.07), 57E |
| 84644 | 57G / Konfirmasi transfer 26 Des | R-1.1, CAT-3 | keadaan saja | 56C (1.34) |
| 84709 | 57Z / Konfirmasi Gaji, teks 200% | R-1.1, AKSES-3 | keadaan saja | 09 (1.04), 57C, 57E |
| 84737 | 57DZ / Nominal kosong, teks 200% | R-1.1, AKSES-3 | keadaan saja | 09 (1.04), 57E |

### 1.36 Hentikan jadwal

| Node | Layar | Kode PRD | Masuk dari | Keluar ke |
| --- | --- | --- | --- | --- |
| 84769 | 58 / Ubah jadwal Gaji | R-1, R-1.1 | 09 (1.04), 56C (1.34), 57 (1.35), 57A (1.35), 57B (1.35), 57C (1.35), 57D (1.35), 57E (1.35), 57F (1.35), 58A, 58AZ | 09 (1.04), 58A |
| 84842 | 58A / Hentikan Gaji | R-1.1 | 58 | 58, 58B |
| 84904 | 58B / Gaji dihentikan | R-1.1 | 58A, 58AZ | 05 (0.03), 57 (1.35), 56 (1.34) |
| 84944 | 58AZ / Hentikan Gaji, teks 200% | R-1.1, AKSES-3 | keadaan saja | 58, 58B |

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
| 82629 | 53 / Listrik, 19 Des dilewati | TAG-4 | 12 (3.03) | 01 (3.01), 07 (3.02), 03 (3.01) |
| 82680 | 53A / Listrik dihentikan, masih terlambat | TAG-16, TAG-4 | 03C (3.05) | 01 (3.01), 07 (3.02), 53B |
| 82715 | 53B / Tagihan dihentikan | TAG-16 | 53A | 01 (3.01) |
| 82769 | 53C / Internet, tanggal periode ini diubah | TAG-6 | keadaan saja | 01 (3.01), 07A (3.02), 03 (3.01) |
| 82813 | 53D / Pembayaran tidak bisa dipulihkan | TAG-3, CAT-6 | keadaan saja | 15 (1.06) |
| 82848 | 53E / Cicilan motor, 12 dari 12 lunas | TAG-7 | keadaan saja | 01 (3.01) |
| 82922 | 53Z / Listrik, dilewati, teks 200% | TAG-4, AKSES-3 | keadaan saja | 01 (3.01), 07 (3.02), 03 (3.01) |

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

## Layar lama yang diubah

| Node | Perubahan |
| --- | --- |
| 4015 | 07 Bayar Listrik: baris "Nominal" yang bisa diubah |
| 2822 | Pengaturan: satu baris pengingat, "Diatur di setiap tagihan" |
| 3952, 22116 | Cicilan motor: Rp 620.000 dihitung penuh, dengan catatannya |
| 28050 | 04C: "Kategori Transportasi tetap aktif setelah tagihannya lunas." |
| 3806 | Daftar tagihan: teks pengingat |
| 2276, 37091, 39846, 40102 | Beranda: Keluar Rp 6.128.000 |
| 4128 | Layar terkunci: 09.00, Selasa 22 Desember |
| 2507, 71636 | Persetujuan sinkronisasi: tagihan dan transaksi rutin |

Empat tautan lama juga diarahkan ke layar baru: 3173 ke 57, 3175 ke 58, 4168 ke 53, dan 22584 ke 53A.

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

## Perbedaan dan hal yang belum diatur spesifikasi

- **Mengembalikan periode yang dilewati:** spesifikasi tidak punya caranya, jadi tidak ada tombolnya.
- **Menghapus tagihan:** tidak ada (keputusan 154). Yang ada hanya "Hentikan tagihan".
- **Pintu masuk "Bayar sebagian":** spesifikasi tidak menyebut tempatnya. Tombolnya digambar di detail tagihan.
- **Melewati periode rutin:** spesifikasi tidak meminta konfirmasi, jadi tidak digambar.
- **Dompet yang diarsipkan:** periode yang menunggu tetap memakai dompetnya. Karena itu 57F hanya menawarkan mengaktifkan dompet, bukan mengganti jadwal.
- **"Tidak, lewati" di 59C dan 59E:** layar menyebut catatannya pindah ke Tempat sampah. Ini anggapan desain dan perlu dipastikan di spesifikasi.
- **Teks hapus catatan:** ada layar yang menyebut "saldo", ada yang "saldo dan anggaran".
- **Angka lama:** Laporan (4612) dan Beranda lama (59211, 75073, 75155, 75237, 75319) masih Rp 5.628.000. Laporan milik tahap berikutnya.
- **Ikon Air:** memakai ikon kalender, karena pustaka belum punya ikon air.
- **Contoh tambahan:** "Uang sekolah", "Kartu belanja", "Tabungan bulanan", "Lampu", serta angka di 55B dan 58 adalah contoh tampilan, bukan dari skenario.

## Tidak digambar

- Dua versi satu jadwal rutin. Pakai bentuk 59B.
- Teks 200% untuk layar hasil dan pemilih. Isian, pilihan antar HP, dan izin notifikasi sudah punya.

## Belum diuji

HP asli, emulator, dan pembaca layar belum dipakai.
