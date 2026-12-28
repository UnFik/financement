# Layar tahap 1 di fitur-1-3.figcraft

24 Desember 2026. Satu nomor berlaku untuk terang dan gelap: versi gelap memakai mode variabel Semantic = Dark. Masuk dan Keluar berisi nomor layar dari tautan ketuk, tanpa tautan di bilah status. Sebagian keadaan dibuka lewat ketukan judul layar, hanya untuk prototype: 03C, 03D, 11H, 24E, 29, 29A, dan 09A. Daftarnya paling banyak 4 nomor (sisanya dalam kurung, daftar lengkap di `present-links.csv`). "keadaan saja" berarti layar itu keadaan, dan tidak ada tombol biasa yang menuju ke sana.

## 201 layar baru

### 0.12 Beranda versi uji

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 59211 | 03B / Beranda tahap 1 | 2276, 59512, 59610, 59691 (+5) | 59327, 58100, 47381, 59778 (+2) |
| 59327 | 03C / Beranda tahap 1, belum ada catatan hari ini | 59211 | 59443, 58100, 47381, 59778 (+2) |
| 59443 | 03D / Beranda tahap 1, kosong | 59327 | 59512, 58100, 59610, 59778 |
| 59512 | 01AQ / Catat, versi uji | 59211, 59327, 59443, 59850 | 59211, 11760, 3084, 59850 (+7) |

### 0.13 Pengaturan dan bagian tahap berikutnya

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 59610 | 05F / Pengaturan tahap 1 | 59211, 59327, 59443, 59691 (+9) | 59211, 59691, 59814, 3506 |
| 59691 | 05G / Pengaturan tahap 1, digulir | 59610 | 59211, 59778, 59814, 59610 (+1) |
| 59778 | 28 / Dibuat di tahap berikutnya | 59211, 59327, 59443, 59691 | 59211, 59814 |
| 59814 | 28A / Dibuat di tahap berikutnya, dari Pengaturan | 59610, 59691, 59778 | 59610, 59850 |
| 59850 | 28B / Dibuat di tahap berikutnya, dari Catat | 59512, 59814 | 59512, 59886 |

### 0.14 Data tidak bisa dibuka

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 59886 | 29 / Data belum bisa dibuka | 59850, 59922 | 59922, 59211 |
| 59922 | 29A / Mulai baru? | 59886 | 2336, 59211, 59886, 2229 |

### 1.12 Pilih dompet

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 40824 | 01O / Pilih dompet, awal | 59512, 2863, 3003, 6025 (+13) | 2276, 11760, 3084, 5051 (+10) |
| 40922 | 01P / Dompet Rekening Utama, awal | 40824 | 2276, 11760, 3084, 5051 (+6) |
| 41020 | 01Q / Dompet digital, awal | 40824 | 2276, 11760, 3084, 5051 (+6) |
| 41118 | 01R / Pilih dompet | 11346, 11442, 11538, 11634 (+20) | 2276, 11760, 3084, 5051 (+9) |
| 41216 | 01S / Dompet Rekening Utama dipilih | 41118 | 2276, 11760, 3084, 5051 (+5) |
| 41314 | 01T / Dompet digital dipilih | 41118 | 2276, 11760, 3084, 5051 (+5) |
| 41412 | 24A / Tersimpan, Rekening Utama | 41216 | 3003, 41469, 2276, 3242 |
| 41469 | 24B / Tersimpan, Dompet digital | 41314, 41412 | 3003, 41526, 2276, 3242 |
| 41526 | 02I / Pilih dompet pemasukan | 2932, 13399, 13490, 30043 (+12) | 2276, 11943, 3084, 12325 (+6) |
| 41617 | 02J / Pemasukan ke Dompet digital | 41526 | 2276, 11943, 3084, 12325 (+2) |
| 41708 | 02K / Pemasukan ke Tunai | 41526 | 2276, 11943, 3084, 12325 (+2) |

### 1.13 Dompet transfer dan dompet baru

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 41799 | 03D / Pilih dompet asal | 2967, 13785, 13877, 41983 (+12) | 2276, 12097, 3084, 12325 (+4) |
| 41891 | 03E / Pilih dompet tujuan | 2967, 13785, 13877, 41983 (+12) | 2276, 12097, 3084, 12325 (+4) |
| 41983 | 03F / Transfer dari Dompet digital | 41799 | 2276, 12097, 3084, 12325 (+3) |
| 42075 | 03G / Transfer ke Dompet digital | 41891 | 2276, 12097, 3084, 12325 (+3) |
| 42167 | 03H / Transfer, baru punya satu dompet | keadaan saja | 2276, 12097, 3084, 12325 (+4) |
| 42258 | 18A / Tambah dompet, awal catat | 40824 | 40824, 42307 |
| 42307 | 01U / Dompet baru dipilih, awal | 42258 | 2276, 11760, 3084, 5051 (+6) |
| 42405 | 18B / Tambah dompet, dari pengeluaran | 41118 | 41118, 42454 |
| 42454 | 01V / Dompet baru dipilih | 42405, 57524 | 2276, 11760, 3084, 5051 (+6) |
| 42552 | 18C / Tambah dompet, dari pemasukan | 41526 | 41526, 42601 |
| 42601 | 02L / Dompet baru untuk pemasukan | 42552 | 2276, 11943, 3084, 12325 (+2) |
| 42692 | 18D / Tambah dompet, untuk asal | 41799 | 41799, 42741 |
| 42741 | 03I / Dompet baru sebagai asal | 42692 | 2276, 12097, 3084, 12325 (+3) |
| 42833 | 18E / Tambah dompet, untuk tujuan | 41891, 42167 | 41891, 42882 |
| 42882 | 03J / Dompet baru sebagai tujuan | 42833 | 2276, 12097, 3084, 12325 (+3) |

### 1.14 Pilih tanggal

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 43175 | 01W / Pilih tanggal, awal | 59512, 2863, 3003, 11634 (+1) | 2276, 11760, 3084, 5051 (+8) |
| 43273 | 01X / 19 Des dipilih, awal | 43175, 43371 | 2276, 11760, 3084, 5051 (+9) |
| 43371 | 01Y / Tanggal lain, awal | 43273 | 2276, 11760, 3084, 5051 (+7) |
| 43469 | 01Z / Pilih tanggal | 11346, 11442, 11538, 43567 (+5) | 2276, 11760, 3084, 5051 (+8) |
| 43567 | 01AA / Bulan lain | 43469, 43665 | 2276, 11760, 3084, 5051 (+7) |
| 43665 | 01AB / 19 Des dipilih | 43469, 43763 | 2276, 11760, 3084, 5051 (+9) |
| 43763 | 01AC / Tanggal lain | 43665 | 2276, 11760, 3084, 5051 (+6) |
| 43861 | 24C / Tersimpan, tanggal lain | 43763 | 3003, 43918, 2276, 3242 |
| 43918 | 02M / Pilih tanggal pemasukan | 2932, 13399, 13490, 43861 (+1) | 2276, 11943, 3084, 12325 (+4) |
| 44009 | 02N / Pemasukan, 19 Des dipilih | 43918, 44100 | 2276, 11943, 3084, 12325 (+5) |
| 44100 | 02O / Pemasukan, tanggal lain | 44009 | 2276, 11943, 3084, 44009 (+3) |
| 44191 | 03K / Pilih tanggal transfer | 2967, 13785, 13877, 44283 (+5) | 2276, 12097, 3084, 12325 (+5) |
| 44283 | 03L / Transfer, 19 Des dipilih | 44191, 44375 | 2276, 12097, 3084, 12325 (+6) |
| 44375 | 03M / Transfer, tanggal lain | 44283 | 2276, 12097, 3084, 44283 (+4) |

### 1.15 Biaya transfer

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 45187 | 03N / Transfer tanpa biaya | 45279, 45371, 45463 | 2276, 12097, 3084, 44191 (+4) |
| 45279 | 03O / Isi biaya transfer | 2967, 13877, 45187, 58709 | 2276, 12097, 3084, 44191 (+5) |
| 45371 | 03P / Biaya transfer terisi | 45279 | 2276, 12097, 3084, 44191 (+5) |
| 45463 | 03Q / Ubah biaya transfer | 13785, 41799, 41891, 41983 (+6) | 2276, 12097, 3084, 44191 (+5) |

### 1.16 Bagi kategori

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 45778 | 05A / Tambah kategori ke pembagian | 3034 | 25251, 45816, 3034 |
| 45816 | 05B / Bagian baru, belum diisi | 45778, 45854, 45892 | 3034, 45854 |
| 45854 | 05C / Isi nominal bagian | 45816, 45892 | 25251, 45892, 45816 |
| 45892 | 05D / Tiga bagian sesuai | 45854, 45930 | 45816, 45930, 45854, 46234 |
| 45930 | 05E / Satu bagian dihapus | 45892 | 45892, 45968 |
| 45968 | 05F / Ganti kategori bagian | 3034, 45930 | 25251, 46006, 3034 |
| 46006 | 05G / Kategori bagian diganti | 45968 | 3034, 46044 |
| 46044 | 05H / Ubah nominal bagian | 3034, 46006 | 25251, 46082, 3034, 3059 |
| 46082 | 06A / Nominal bagian melebihi sisa | 3059, 46044 | 25251, 46120, 3059 |
| 46120 | 06B / Pembagian berlebih | 46082, 46158 | 3059, 46158 |
| 46158 | 06C / Perbaiki nominal bagian | 46120 | 25251, 46234, 46120, 3059 |
| 46196 | 05I / Bagian setelah nominal berubah | 46332, 46430 | 46332, 47381 |
| 46234 | 01AD / Catat, sudah dibagi | 45892, 46158, 46332 | 2276, 11760, 3084, 5051 (+7) |
| 46332 | 01AE / Nominal berubah setelah dibagi | 46196, 46234 | 2276, 11760, 3084, 5051 (+7) |
| 46430 | 24D / Tersimpan, dibagi | 46234 | 3003, 46196, 2276, 3242 |

### 1.20 Ubah yang dibagi

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 46489 | 13AG / Ubah pembagian | 46526, 46563, 46600, 51396 (+3) | 51396, 46526, 46600, 46563 |
| 46526 | 13AH / Ubah pembagian, ganti kategori | 46489 | 3034, 46563, 46489 |
| 46563 | 13AI / Ubah pembagian, tambah kategori | 46489, 46526 | 3034, 46600, 46489 |
| 46600 | 13AJ / Ubah pembagian, nominal | 46489, 46563 | 3034, 51756, 46489 |
| 51396 | 13AA / Ubah yang dibagi | 3059, 46489, 51456, 51576 (+3) | 47582, 51456, 51576, 46489 |
| 51456 | 13AB / Ubah yang dibagi, pilih dompet | 51396, 51516, 51696, 51756 (+1) | 3242, 51516, 48461, 48341 (+3) |
| 51516 | 13AC / Ubah yang dibagi, dompet diganti | 51456 | 47582, 51576, 51456, 46489 |
| 51576 | 13AD / Ubah yang dibagi, pilih tanggal | 51396, 51516, 51636, 51696 (+1) | 3242, 51636, 48461, 48341 (+2) |
| 51636 | 13AE / Ubah yang dibagi, 19 Des dipilih | 51576 | 3242, 51696, 48461, 48341 (+3) |
| 51696 | 13AF / Ubah yang dibagi, tanggal diganti | 51636 | 47582, 46489, 51576, 51456 |
| 51756 | 18N / Tambah dompet, dari Ubah yang dibagi | 46600, 51456 | 51456, 51805 |
| 51805 | 13AO / Ubah yang dibagi, dompet baru | 51756 | 47582, 52360, 51576, 51456 (+1) |

### 1.17 Detail tiap jenis

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 47381 | 11B / Transaksi, semua jenis | 59211, 59327, 46196, 47468 (+8) | 2276, 47468, 3318, 15949 (+7) |
| 47468 | 12A / Detail pemasukan | 47381, 47696, 48761, 48881 (+3) | 47381, 47525, 47696, 48761 |
| 47525 | 12B / Detail transfer dan biaya | 47381, 47468, 47764, 49977 (+6) | 47381, 47582, 47764, 49977 |
| 47582 | 12C / Detail yang dibagi | 51396, 51516, 51696, 51805 (+3) | 47381, 47639, 47832, 51396 |
| 47639 | 12D / Detail penyesuaian saldo | 47381, 47582, 47900 | 47381, 47696, 47900, 3480 |
| 47696 | 14A / Hapus pemasukan | 47468, 47639 | 47381, 47764, 47468, 47968 |
| 47764 | 14B / Hapus transfer | 47525, 47696 | 47381, 47832, 47525, 47968 |
| 47832 | 14C / Hapus yang dibagi | 47582, 47764 | 47381, 47900, 47582, 47968 |
| 47900 | 14D / Hapus penyesuaian | 47639, 47832 | 47381, 47968, 47639 |
| 47968 | 15A / Tempat sampah, semua jenis | 47696, 47764, 47832, 47900 | 47381, 48341 |

### 1.18 Ubah pengeluaran dan pemasukan

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 48341 | 13A / Ubah, pilih dompet | 3267, 51456, 51576, 51636 (+12) | 3242, 48401, 3267, 49241 |
| 48401 | 13B / Ubah, dompet diganti | 48341 | 3242, 48461, 48341, 48641 |
| 48461 | 13C / Ubah, pilih tanggal | 3267, 51456, 51576, 51636 (+11) | 3242, 48521, 3267 |
| 48521 | 13D / Ubah, 19 Des dipilih | 48461 | 3242, 48581, 3267, 48461 |
| 48581 | 13E / Ubah, tanggal diganti | 48521 | 3242, 48641, 48461, 48341 |
| 48641 | 13F / Ubah, pilih kategori | 3267, 51456, 51576, 51636 (+4) | 3242, 48701, 3267 |
| 48701 | 13G / Ubah, kategori diganti | 48641 | 3242, 48761, 48461, 48341 (+1) |
| 48761 | 13H / Ubah pemasukan | 47468, 48701, 48821, 48941 (+2) | 47468, 48821, 48941, 49121 |
| 48821 | 13I / Ubah pemasukan, pilih dompet | 48761, 48881, 49061, 49181 (+2) | 3242, 48881, 48761, 49350 |
| 48881 | 13J / Ubah pemasukan, dompet diganti | 48821 | 47468, 48941, 48821, 49121 |
| 48941 | 13K / Ubah pemasukan, pilih tanggal | 48761, 48881, 49001, 49061 (+2) | 3242, 49001, 48761 |
| 49001 | 13L / Ubah pemasukan, 19 Des dipilih | 48941 | 3242, 49061, 48761, 48941 |
| 49061 | 13M / Ubah pemasukan, tanggal diganti | 49001 | 47468, 49121, 48941, 48821 |
| 49121 | 13N / Ubah pemasukan, pilih kategori | 48761, 48881, 49061, 49181 (+1) | 3242, 49181, 48761 |
| 49181 | 13O / Ubah pemasukan, kategori diganti | 49121 | 47468, 49241, 48941, 48821 (+1) |
| 49241 | 18J / Tambah dompet, dari Ubah | 48341, 49181 | 48341, 49290 |
| 49290 | 13AK / Ubah, dompet baru dipilih | 49241 | 3242, 49350, 48461, 48341 (+1) |
| 49350 | 18K / Tambah dompet, dari Ubah pemasukan | 48821, 49290 | 48821, 49399 |
| 49399 | 13AL / Ubah pemasukan, dompet baru dipilih | 49350 | 47468, 49977, 48941, 48821 (+1) |

### 1.19 Ubah transfer

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 49977 | 13P / Ubah transfer | 47525, 49399, 50037, 50157 (+4) | 47525, 50037, 50277, 50157 (+1) |
| 50037 | 13Q / Ubah transfer, pilih asal | 49977, 50097, 50217, 50397 (+4) | 3242, 50097, 48461, 48341 (+2) |
| 50097 | 13R / Ubah transfer, asal diganti | 50037 | 47525, 50157, 50277, 50037 (+1) |
| 50157 | 13S / Ubah transfer, pilih tujuan | 49977, 50097, 50217, 50397 (+4) | 3242, 50217, 48461, 48341 (+2) |
| 50217 | 13T / Ubah transfer, tujuan diganti | 50157 | 47525, 50277, 50037, 50157 (+1) |
| 50277 | 13U / Ubah transfer, pilih tanggal | 49977, 50097, 50217, 50337 (+4) | 3242, 50337, 48461, 48341 (+1) |
| 50337 | 13V / Ubah transfer, 19 Des dipilih | 50277 | 3242, 50397, 48461, 48341 (+2) |
| 50397 | 13W / Ubah transfer, tanggal diganti | 50337 | 47525, 50457, 50277, 50037 (+1) |
| 50457 | 13X / Ubah transfer, ubah biaya | 49977, 50097, 50217, 50397 (+2) | 3242, 50517, 48461, 48341 (+1) |
| 50517 | 13Y / Ubah transfer tanpa biaya | 50457, 50577 | 47525, 50577, 50277, 50037 (+1) |
| 50577 | 13Z / Ubah transfer, isi biaya | 50517 | 3242, 50637, 48461, 48341 (+2) |
| 50637 | 18L / Tambah dompet, asal di Ubah transfer | 50037, 50577 | 50037, 50686 |
| 50686 | 13AM / Ubah transfer, asal dompet baru | 50637 | 47525, 50746, 50277, 50037 (+2) |
| 50746 | 18M / Tambah dompet, tujuan di Ubah transfer | 50157, 50686 | 50157, 50795 |
| 50795 | 13AN / Ubah transfer, tujuan dompet baru | 50746 | 47525, 51396, 50277, 50037 (+2) |

### 1.21 Saringan transaksi

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 52360 | 11C / Pilih bulan | 3208, 15949, 51805, 47381 (+4) | 2276, 52708, 3318, 15949 (+2) |
| 52447 | 11E / Pilih dompet saringan | 3208, 47381, 52708, 52816 (+1) | 2276, 52762, 3318, 15949 (+2) |
| 52534 | 11G / Pilih kategori saringan | 3208, 15949, 47381, 52708 (+3) | 2276, 52621, 3318, 15949 (+3) |
| 52621 | 11H / Pilih kategori, digulir | 52534 | 2276, 52816, 3318, 15949 (+2) |
| 52708 | 11D / Hasil bulan November | 52360 | 3208, 52447, 3318, 52360 (+1) |
| 52762 | 11F / Hasil dompet Tunai | 52447 | 3208, 52534, 3318, 52360 (+2) |
| 52816 | 11I / Hasil kategori Transportasi | 52534, 52621 | 3208, 52870, 3318, 52360 (+2) |
| 52870 | 11J / Ganti dompet saringan | 15949, 52762, 52816 | 3208, 52924, 3318, 3242 (+1) |
| 52924 | 11K / Cari Kopi di semua dompet | 52870 | 3208, 53410, 3318, 52360 (+3) |

### 1.22 Kategori

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 53410 | 22D / Kategori, digulir | 3506, 52924, 53950, 54343 (+1) | 59610, 53494, 53578, 3506 (+1) |
| 53494 | 22E / Cari kategori | 3506, 53410, 53950, 54343 (+3) | 3506, 53578, 6025, 54427 |
| 53578 | 22F / Tambah kategori | 3506, 31822, 53410, 53494 (+10) | 3506, 53627, 53725, 53823 (+1) |
| 53627 | 22G / Pilih ikon | 53578, 53676, 53823 | 3506, 53676, 53578 |
| 53676 | 22H / Tambah kategori, ikon dipilih | 53627 | 3506, 53725, 53823, 54034 (+1) |
| 53725 | 22I / Tambah kategori, terisi | 6025, 53578, 53676, 53774 (+2) | 3506, 53774, 53872, 53921 (+1) |
| 53774 | 22J / Ganti ikon | 53725, 53872, 54034 | 3506, 53823, 53725 |
| 53823 | 22K / Nama kategori kosong | 53578, 53676, 53774 | 3506, 53872, 53725, 54034 (+1) |
| 53872 | 22L / Nama kategori sudah dipakai | 53725, 53823 | 3506, 53921, 53725, 54034 (+1) |
| 53921 | 22M / Olahraga ditambahkan | 53725, 53872 | 53950 |
| 53950 | 22N / Kategori setelah ditambah | 53921 | 59610, 54034, 53578, 53494 (+3) |
| 54034 | 22O / Tambah kategori pemasukan | 53578, 53676, 53725, 53823 (+2) | 3506, 54083, 53578, 53774 |
| 54083 | 22P / Freelance ditambahkan | 54034 | 54112 |
| 54112 | 22Q / Kategori pemasukan setelah ditambah | 54083 | 59610, 54196, 53578, 3506 (+1) |

### 1.23 Ubah dan arsipkan kategori

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 54196 | 22R / Ubah kategori Hiburan | 3506, 53950, 54112, 54245 (+3) | 3506, 54245, 54294, 54719 |
| 54245 | 22S / Ganti ikon Hiburan | 54196, 54294 | 3506, 54294, 54196 |
| 54294 | 22T / Nama Hiburan diganti | 54196, 54245, 54343 | 3506, 54343, 54196, 54245 (+1) |
| 54343 | 22U / Kategori setelah ganti nama | 54294 | 59610, 54427, 53578, 53494 (+2) |
| 54427 | 22V / Ubah kategori Belanja Harian | 3506, 3533, 53494, 53950 (+2) | 3506, 54476, 3533 |
| 54476 | 22W / Belanja Harian diarsipkan | 3533, 54427, 54560 | 59610, 54560, 53578, 53494 (+1) |
| 54560 | 22X / Kategori diarsipkan, digulir | 54476, 54644, 54812 | 59610, 54644, 53578, 54476 |
| 54644 | 22Y / Belanja Harian di Diarsipkan | 54560 | 54560, 54667 |
| 54667 | 22Z / Belanja Harian aktif lagi | 54644 | 3506, 54696 |
| 54696 | 22AA / Diarsipkan kosong | 53410, 54112, 54667 | 53410, 54719 |
| 54719 | 23B / Arsipkan Hiburan | 54196, 54294, 54696 | 54196, 54812 |
| 54812 | 22AB / Hiburan diarsipkan | 54719 | 59610, 54896, 53578, 53494 (+2) |
| 54896 | 22AC / Kategori dengan tagihan | 2380, 23163, 24182, 24254 (+4) | 2380, 54980, 53578, 53494 |
| 54980 | 22AD / Kategori dengan tagihan, digulir | 28223, 54896 | 2380, 55064, 53578, 54896 (+1) |
| 55064 | 22AE / Ubah kategori Servis motor | 31822, 31906, 54980 | 31822, 57412, 31906 |

### 1.24 Simpan gagal, tanggal lama, hapus favorit

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 57412 | 24E / Gagal disimpan | 55064 | 2276, 11760, 3084, 5051 (+7) |
| 57524 | 01AN / Dompet baru, 19 Des dipilih | 42454, 57622, 57720, 57875 | 2276, 11760, 3084, 5051 (+8) |
| 57622 | 01AO / Dompet baru, tanggal lain | 57524, 57720 | 2276, 11760, 3084, 5051 (+6) |
| 57720 | 01AP / Sebelum saldo awal | 57622 | 2276, 11760, 3084, 5051 (+8) |
| 57818 | 24F / Tersimpan, saldo awal dimajukan | 57720 | 3003, 58025, 2276, 3242 |
| 57875 | 24G / Tersimpan, Uang harian | 42454 | 3003, 57524, 2276, 3242 |
| 58025 | 08A / Hapus favorit Kopi? | 3113, 57818 | 3113, 58100, 5773 |

### 1.25 Kelola dan arsipkan dompet

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 58100 | 16D / Dompet tahap 1 | 59211, 59327, 59443, 58025 (+4) | 59211, 58166, 3381 |
| 58166 | 18F / Tambah dompet Uang harian | 58100, 58215, 58264, 58379 (+2) | 58100, 58890, 58215, 58264 |
| 58215 | 18G / Pilih jenis dompet | 58166, 58330, 58890 | 58100, 58330, 58264, 58166 |
| 58264 | 16E / Dompet, Uang harian ditambahkan | 58166, 58215, 58379, 58445 (+3) | 2276, 58445, 3381, 58166 |
| 58330 | 18H / Tambah kartu kredit | 58215 | 58100, 58379, 58215, 58890 |
| 58379 | 16F / Dompet dengan kartu kredit | 58330 | 2276, 58264, 3381, 58166 |
| 58445 | 17A / Uang harian, belum ada catatan | 58264, 58509, 58546, 58801 | 58264, 58801, 58509 |
| 58509 | 20A / Ubah dompet Uang harian | 58445, 58546, 58826 | 58445, 58546 |
| 58546 | 20B / Arsipkan Uang harian | 58509 | 58445, 58583, 58509 |
| 58583 | 16G / Dompet, satu diarsipkan | 58546, 58649 | 2276, 58649, 3381, 58166 |
| 58649 | 16H / Dompet diarsipkan | 58583 | 58583, 58672, 58264 |
| 58672 | 20C / Dompet masih punya saldo | 3457, 58649 | 3381, 58709, 3457, 3480 |
| 58709 | 03R / Pindahkan saldo Tunai | 58672 | 2276, 12097, 3084, 44191 (+5) |
| 58801 | 21A / Sesuaikan saldo, saldo naik | 58445, 58826 | 58445, 58826 |
| 58826 | 17B / Uang harian, saldo disesuaikan | 58801 | 58264, 58509, 58801 |
| 58890 | 18I / Tanggal saldo awal | 58166, 58330 | 58100, 58215, 58264, 58166 |

### 3.14 Pengingat, tagihan baru

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 60085 | 02AP / Tambah tagihan, tahunan, tanpa pengingat | 33722, 38650 | 3806, 60153, 32498, 27500 (+2) |
| 60153 | 02AQ / Tambah tagihan, tahunan, pengingat hari jatuh tempo | 33722, 60085 | 3806, 60221, 32498, 27500 (+2) |
| 60221 | 02AR / Tambah tagihan, tahunan, pengingat 7 hari | 33722, 60153 | 3806, 60289, 32498, 27500 (+2) |
| 60289 | 02AS / Tambah tagihan, kartu kredit, tanpa pengingat | 33925, 60221 | 3864, 60352, 32780, 27575 (+3) |
| 60352 | 02AT / Tambah tagihan, kartu kredit, pengingat hari jatuh tempo | 33925, 60289 | 3864, 60415, 32780, 27575 (+3) |
| 60415 | 02AU / Tambah tagihan, kartu kredit, pengingat 7 hari | 33925, 60352 | 3864, 60478, 32780, 27575 (+3) |
| 60478 | 04H / Sekali bayar, tanpa pengingat | 38587, 60415 | 3864, 60541, 34533, 27924 (+3) |

### 3.15 Pengingat, ubah tagihan

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 60541 | 03T / Ubah tagihan, tanpa pengingat | 34123, 60478 | 4150, 60604, 32989, 27638 (+4) |
| 60604 | 03U / Ubah tagihan, pengingat hari jatuh tempo | 34123, 60541 | 4150, 60667, 32989, 27638 (+4) |
| 60667 | 03V / Ubah tagihan, pengingat 7 hari | 34123, 60604 | 4150, 60730, 32989, 27638 (+4) |
| 60730 | 03W / Ubah tagihan, kartu kredit, tanpa pengingat | 34323, 60667 | 3897, 60795, 33202, 27701 (+4) |
| 60795 | 03X / Ubah tagihan, kartu kredit, pengingat hari jatuh tempo | 34323, 60730 | 3897, 60860, 33202, 27701 (+4) |
| 60860 | 03Y / Ubah tagihan, kartu kredit, pengingat 7 hari | 34323, 60795 | 3897, 3952, 33202, 27701 (+4) |

### 7.03 Akses dan batas penggunaan

| Nomor | Layar | Masuk dari | Keluar ke |
| --- | --- | --- | --- |
| 60043 | 09A / Batas semua akun | 5236 | 5072, 23870, 2863, 26860 |

## 38 layar lama yang rupanya berubah

| Nomor | Layar |
| --- | --- |
| 2249 | 02 / Dompet pertama |
| 7845 | 02A / Beranda kosong |
| 7891 | 02B / Beranda kosong setelah Lewati |
| 2380 | 05 / Pengaturan |
| 23163 | 05A / Pengaturan, kunci sendiri |
| 24182 | 05B / Pengaturan digulir |
| 24254 | 05C / Pengaturan digulir, kunci sendiri |
| 24326 | 05D / Pengaturan, AI belum dipilih |
| 24398 | 05E / Pengaturan digulir, AI belum dipilih |
| 3003 | 04 / Isian belum lengkap |
| 13490 | 02C / Pemasukan belum lengkap |
| 13877 | 03C / Transfer belum lengkap |
| 3034 | 05 / Bagi kategori |
| 3059 | 06 / Pembagian sesuai |
| 3267 | 13 / Ubah transaksi |
| 3318 | 15 / Tempat sampah |
| 3457 | 20 / Ubah dompet |
| 3506 | 22 / Kategori |
| 3533 | 23 / Arsipkan kategori |
| 6025 | 18 / Kategori |
| 28298 | 22B / Servis motor aktif lagi |
| 31822 | 22C / Kategori, Servis motor aktif lagi |
| 31906 | 23A / Arsipkan kategori, Servis motor aktif lagi |
| 24663 | 01F / Pilih kategori |
| 24859 | 01H / Ganti kategori, nominal kosong |
| 24957 | 01I / Pilih kategori, nominal terisi |
| 25153 | 01K / Ganti kategori, belum ada nama |
| 25251 | 01L / Pilih kategori, favorit dipilih |
| 25349 | 01M / Ganti kategori, siap disimpan |
| 25447 | 01N / Ganti kategori, ketik nama |
| 25575 | 04A / Pilih kategori, isian belum lengkap |
| 30043 | 02D / Pilih kategori pemasukan |
| 30229 | 02F / Ganti kategori pemasukan, nominal kosong |
| 30322 | 02G / Ganti kategori pemasukan |
| 30413 | 02H / Pilih kategori pemasukan, belum lengkap |
| 38587 | 04F / Pilih pengingat, sekali bayar |
| 5051 | 01 / Izin foto struk |
| 5236 | 09 / Batas pemakaian |
