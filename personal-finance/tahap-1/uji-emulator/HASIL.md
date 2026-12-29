# Hasil uji emulator, tahap 1

**Ringkas (uji ulang 29 Desember 2026, commit `1c1cf33`): tahap 1 belum siap di-push.** Perbaikan QA-5 sampai QA-9 dan QA-11 lulus. Penyebab lama D-1 sudah beres, tetapi nominal **biaya transfer** masih salah saat diketik cepat di layar kecil, karena papan angkanya bergeser (QA-14, tinggi). Tombol Simpan di panel itu juga masih tertutup (QA-10). Dari 12 tugas uji HP: **6 lulus, 2 sebagian, 4 belum diuji, 0 gagal**. Rincian ada di **bagian 8**.

Bagian 1 sampai 7 adalah hasil uji pertama dan tidak diubah.

- **Tanggal:** 28 Desember 2026
- **Versi aplikasi:** APK uji rilis dari commit `fc0b2fd`
- **Alat:** emulator Android 8.0, layar 360 x 640 dp (HP kecil). Sebagian diulang di 360 x 800 dp (ukuran HP umum).
- **Data:** hanya data contoh. Kode, `tasks.md` dan dokumen lain tidak diubah.
- **Batas:** "lulus" di sini berarti lulus di emulator. Kecepatan, animasi dan perilaku Android baru tidak dinilai.
- **Tingkat cacat:** sama dengan `TINJAUAN-QA-TAHAP-1.md`. Tinggi = angka salah atau data hilang. Sedang = langkah penting macet atau membingungkan, data aman. Rendah = jarang terjadi atau hanya mengganggu.

## 1. Status tiap tugas

### `add-app-foundation`

| Tugas | Status | Bukti |
|---|---|---|
| 9.1 Expo Go di Android | **Belum diuji** | Yang dipasang adalah APK, bukan Expo Go. Di APK ini huruf dan perkenalan tampil benar (gambar 01 sampai 06b). |
| 9.2 Database terkunci (AMAN-1) | **Lulus** | Pemberitahuan data contoh tidak muncul. Salinan database (143.360 byte) dinilai TERENKRIPSI oleh `periksa-database-hp.mjs`. SQLite di perangkat menolak: "file is encrypted or is not a database". Kata dari data contoh tidak ada di dalam berkas. Diuji pada APK rilis, bukan development build. |
| 9.3 Layar pembuka tanpa kilat putih | **Sebagian** | Tidak ada kilat putih di gambar yang terambil, terang dan gelap. Gambar hanya terambil tiap 2 sampai 4 detik, jadi kilat singkat bisa terlewat. Lihat D-3. |
| 9.4 Perkenalan pada huruf 200% (AKSES-3) | **Lulus** | Semua teks tiga langkah lengkap dan semua tombol terjangkau (01 sampai 06b). Beberapa kata terpotong antarbaris, lihat QA-12. |

### `add-money-records`

| Tugas | Status | Bukti |
|---|---|---|
| 7.1 Mode pesawat dan tutup paksa (CAT-9) | **Lulus** | Alur utama, kategori baru, cari dan saring dipakai tanpa jaringan. Aplikasi dimatikan paksa 0,24 detik (Permen) dan 0,75 detik (Renang) sesudah "Catatan tersimpan" muncul. Keduanya tetap ada satu kali dan saldonya benar (31, 102). Dimatikan saat masih menyimpan: catatan masuk utuh atau tidak masuk sama sekali, tidak pernah setengah. |
| 7.2 Simpan diketuk dua kali (CAT-8) | **Lulus** | Ketukan ganda pada pengeluaran, transfer, dompet, kategori, penyesuaian dan pulihkan: selalu satu hasil. Tiga ketukan cepat (0, 114, 322 ms) juga satu (30). |
| 7.3 Huruf 200%, terang dan gelap (AKSES-2, AKSES-3) | **Gagal** | Isian catatan baru tidak bisa dipakai di layar kecil (QA-5) dan judul Beranda pecah (QA-7). Layar lain yang dibuka terbaca lengkap (58 sampai 82). Gelap dengan huruf biasa: 12 layar terbaca baik (90 sampai 101). **Belum diuji:** gelap bersama huruf 200%, dan halaman Bagi kategori pada 200%. |
| 7.4 TalkBack atau VoiceOver (AKSES-5) | **Belum diuji** | Tidak tersedia di emulator. Butuh HP asli. |
| 7.5 Warna abu-abu (AKSES-1) | **Belum diuji** | Butuh HP asli. |
| 7.6 Jakarta ke Jayapura dekat tengah malam (TGL-1) | **Lulus** | Catatan pukul 23.54 WIB tanggal 28 Des tetap 28 Des setelah pindah ke Jayapura (29 Des 01.54 WIT). "Hari ini" pindah ke 29 Des dan semua saldo tetap (41 sampai 43). |
| 7.7 Android dibanding iPhone (UMUM-4) | **Belum diuji** | Butuh iPhone. |
| 7.8 Lalu lintas jaringan dan log (PRIV-1, AMAN-1) | **Lulus** | Penghitung jaringan untuk aplikasi: 0 paket selama jaringan menyala. Tidak ada sambungan terbuka. Seluruh log perangkat dicari: tidak ada nama atau nominal contoh, dan tidak ada tulisan "Rp". |

Mode gelap: Android 8 tidak punya tombol mode gelap, dan di versi itu aplikasi mengikuti **hemat baterai**. Uji gelap dilakukan dengan menyalakan hemat baterai. Garis merah di atas dan bawah gambar 90 sampai 101 berasal dari Android, bukan aplikasi.

## 2. Alur utama dan saldo

Nomor langkah mengikuti `uji-hp/UJI-HP-TAHAP-1.md`. Semua angka sama dengan yang diharapkan.

| Langkah | Saldo pribadi | Masuk | Keluar | Hasil |
|---|---:|---:|---:|---|
| C1 sampai C4: dua dompet, Makan 25.500, Gaji 5.000.000 | Rp 6.074.500 | 5.000.000 | 25.500 | Lulus |
| C5: transfer 50.000, biaya 2.500 | Rp 6.072.000 | 5.000.000 | 28.000 | Lulus |
| C6: belanja dibagi 70.000 dan 30.000 | Rp 5.972.000 | 5.000.000 | 128.000 | Lulus |
| C7: Makan diubah jadi 20.000 | Rp 5.977.500 | 5.000.000 | 122.500 | Lulus |
| C8: belanja dihapus | Rp 6.077.500 | 5.000.000 | 22.500 | Lulus |
| C9: belanja dipulihkan | Rp 5.977.500 | 5.000.000 | 122.500 | Lulus |
| C10: saldo Tunai disesuaikan −5.000 | Rp 5.972.500 | 5.000.000 | 122.500 | Lulus |
| C11: Parkir dua hari lalu, saldo awal dimajukan | Rp 5.972.500 | 5.000.000 | 127.500 | Lulus |
| C12: dompet diarsipkan | tetap | tetap | tetap | Lulus |
| D1: Kopi 18.000 | Rp 5.954.500 | 5.000.000 | 145.500 | Lulus |
| D3 dan D4: Permen 1.000, dimatikan paksa, jaringan dinyalakan | Rp 5.953.500 | 5.000.000 | 146.500 | Lulus |

D2, D5 dan D6 (ketukan ganda, arsip kategori, "Buang isian ini?") juga lulus. Log crash tidak berisi crash aplikasi. Satu baris yang ada berasal dari perintah `am` milik alat uji.

## 3. QA-1 sampai QA-4 dari tinjauan sebelumnya

| Nomor | Status | Yang terlihat |
|---|---|---|
| QA-1 Tetap di halaman yang sama sesudah mengarsipkan | **Sudah beres** | Halaman Dompet dan Kategori langsung terbuka (28, 29) |
| QA-2 Nama dompet dengan saldo sangat besar | **Sudah beres** | Nama baru tersimpan (38) |
| QA-3 Ketukan ganda membuka halaman dua kali | **Sudah beres** | Enam pintu masuk dicoba, satu kali kembali cukup |
| QA-4 Catatan atau saldo awal bertanggal besok | **Sudah beres** | Nama keduanya bisa diubah (35) |

## 4. Cacat baru

Semua cacat di bagian ini terlihat minimal dua kali. QA-13 juga dipastikan dari berkas gambarnya.

### QA-5. Isian catatan baru tidak bisa dipakai pada huruf 200% di layar kecil (Sedang, dahulukan)
- **Langkah:** layar 360 x 640 dp, ukuran huruf 200%, ketuk +.
- **Diharapkan:** nominal, nama, kategori dan dompet terlihat atau bisa digulir (AKSES-3).
- **Nyata:** kepala halaman dan papan angka memenuhi layar. Semua isian tersembunyi dan tidak bisa digulir, jadi catatan tidak bisa dibuat.
- **Di layar lain:** pada 360 x 800 dp hanya tanggal dan sebagian nominal terlihat, tetapi isian bisa digulir dan catatan tersimpan. Pada huruf 130% di layar kecil, bagian bawah nominal tertutup.
- **Sumber:** `components/Keypad.tsx`, `features/record-entry/EntryPage.tsx`. Panel papan angka tidak menyusut.
- **Bukti:** 51, 52, 83 (layar kecil), 54, 55 (layar umum), 84 (huruf 130%).
- **Catatan:** Android 14 ke atas memperbesar huruf besar lebih sedikit, jadi ukur juga di HP asli.

### QA-6. Pesan "Wajib dipilih" tertutup papan angka (Sedang)
- **Langkah:** layar 360 x 640 dp, huruf biasa. Ketuk +, isi 7.000, jangan pilih kategori, ketuk Simpan.
- **Diharapkan:** layar menunjukkan apa yang kurang.
- **Nyata:** layar tidak berubah, seolah tombol Simpan rusak. Pesan baru terlihat setelah digulir. Pada 360 x 800 dp pesan nama terlihat, pesan kategori terpotong.
- **Bukti:** 12, 86, 87, 88.
- **Saran:** gulir otomatis ke isian pertama yang salah.

### QA-7. Judul "Hari ini" di Beranda pecah satu huruf per baris pada 200% (Sedang)
- **Langkah:** huruf 200%, buka Beranda saat hari ini ada pengeluaran.
- **Diharapkan:** judul terbaca, jumlah keluar turun ke baris bawah bila perlu.
- **Nyata:** judul jadi kolom huruf setinggi hampir setengah layar. Catatan hari ini terdorong keluar layar.
- **Sumber:** `components/SectionHeading.tsx`, judul boleh menyusut sehingga tidak pernah pindah baris.
- **Bukti:** 50, 53.

### QA-8. Isian catatan baru kosong setelah jam HP mundur (Rendah)
- **Langkah:** biarkan aplikasi terbuka, mundurkan jam HP 8 menit, kembali ke aplikasi, ketuk +.
- **Diharapkan:** isian tampil.
- **Nyata:** layar tetap kosong sampai aplikasi ditutup dan dibuka lagi, atau jam melewati waktu lama. Tidak ada data hilang. Terulang pada mundur 8 menit dan 4 jam 45 menit. Pindah zona waktu saja tidak memicunya.
- **Sumber:** `features/record-entry/NewRecordScreen.tsx`, menunggu `isFetchedAfterMount`, padahal data "dari masa depan" tidak dibaca ulang.
- **Bukti:** 39.

### QA-9. Isian yang belum disimpan hilang saat ukuran huruf HP diganti (Rendah)
- **Langkah:** ketuk +, isi angka, ganti ukuran huruf di pengaturan HP, kembali.
- **Diharapkan:** isian tetap ada, seperti janji "Buang isian ini?".
- **Nyata:** Beranda terbuka dan isian hilang tanpa pertanyaan. Perkenalan juga mulai lagi dari langkah 1.
- **Bukti:** catatan uji, dua kali. Tidak ada gambar.

### QA-10. Tombol di panel bawah sebagian tertutup tombol navigasi HP (Rendah)
- **Langkah:** Android 8 dengan tiga tombol navigasi. Buka panel nominal atau panel tanggal.
- **Diharapkan:** tombol utama terlihat utuh.
- **Nyata:** sepertiga bawah "Simpan" tertutup, tetapi masih bisa diketuk. Pada 200%, tulisan "Pakai 29 Desember" ikut tertutup.
- **Sumber:** `components/Sheet.tsx`, jarak aman bawah tidak bekerja di Android 8. Bandingkan di HP asli.
- **Bukti:** 18, 72, 75, 100.

### QA-11. Saringan di Transaksi menempel ke tepi layar (Rendah)
- **Langkah:** buka Transaksi dengan huruf biasa.
- **Diharapkan:** tiga saringan kecil dalam satu baris dengan jarak tepi, seperti `figcraft/tahap-1/12-beranda-transaksi-tukar-terang.png`.
- **Nyata:** dua baris, menempel di kiri dan kanan layar.
- **Sumber:** `features/record-history/RecordFilters.tsx`.
- **Bukti:** 19, 23, 92.

### QA-12. Kata terpotong di tengah pada 200% (Rendah)
- **Langkah:** huruf 200%, buka perkenalan, Dompet, Kategori, Pengaturan dan isian catatan.
- **Diharapkan:** kata utuh.
- **Nyata:** "Le/w/at/i", "Penge/luaran", "Dompet/mu", "Pengatur/an". Teks lengkap tetapi sulit dibaca.
- **Bukti:** 01, 51, 66, 76, 77.

### QA-13. Layar pembuka masih memakai gambar bawaan (Rendah)
- **Langkah:** tutup aplikasi, buka lagi.
- **Diharapkan:** logo aplikasi.
- **Nyata:** gambar lingkaran dan garis bantu contoh.
- **Sumber:** `mobile/assets/splash-icon.png`.
- **Bukti:** 103.

## 5. Dugaan, belum disebut cacat

| Nomor | Yang terlihat | Mengapa belum pasti |
|---|---|---|
| **D-1** | **Angka hilang saat mengetik cepat.** 100000 pernah menjadi Rp 10.000. Pada jarak ketukan 0,2 sampai 0,3 detik beberapa angka hilang, pada 0,4 detik lengkap. | Bisa jadi hanya emulator yang lambat. Angka yang salah terlihat di layar sebelum disimpan. **Bila terulang di HP asli, ini cacat Tinggi.** Titik awal pemeriksaan: `components/Keypad.tsx`, tombol menghitung dari nilai yang terakhir digambar. |
| D-2 | Menu bawah masuk ke balik tombol navigasi HP sesudah ukuran huruf berubah (85). | Terlihat satu kali. Tidak terulang pada minimal 12 kali pembuatan ulang layar sesudahnya. |
| D-3 | Layar polos singkat antara layar pembuka dan Beranda. Abu-abu gelap pada mode gelap, hampir putih pada mode terang. | Lamanya tidak bisa dinilai di emulator. |

## 6. Yang masih butuh HP Android asli

1. **D-1:** ketik 123456789 secepat mungkin, lima kali, dan cocokkan angkanya.
2. Huruf 200% di isian catatan dan Beranda (QA-5, QA-7), terang dan gelap.
3. TalkBack: simpan, ubah dan hapus catatan (7.4).
4. Warna abu-abu: daftar, saringan dan pesan salah (7.5).
5. Layar pembuka, terang dan gelap (9.3).
6. Mode gelap lewat tombol HP, Android 10 ke atas.
7. Tombol di panel bawah, dengan tiga tombol navigasi dan dengan gerakan (QA-10).
8. Kecepatan, animasi, dan perkenalan di Expo Go (9.1).

Perbandingan dengan iPhone (7.7) butuh iPhone.

## 7. Keadaan emulator sesudah uji

Jam, zona waktu, ukuran huruf, ukuran layar, jaringan dan hemat baterai sudah dikembalikan. Aplikasi kini berisi data contoh dari uji ini. Data contoh sebelumnya (satu dompet Tunai Rp 0) dihapus di awal uji.

## 8. Uji ulang, 29 Desember 2026

### 8.1 Yang diuji

- **Commit:** `1c1cf333a2c9f09030e9c03b15d45668744c56aa`, commit terakhir `main` saat build dimulai.
- **APK:** `personal-finance-1.0.0-test-1c1cf33-x86_64.apk`, 48.601.568 byte, SHA-256 `81a79da370d81df696a517f3c90765e971f95df6399487430c8152e904a2a512`. Berkas yang terpasang sudah dicocokkan.
- **Commit sesudahnya:** sampai `ae14e72` tidak ada perubahan pada papan angka, panel bawah atau isian catatan. Yang berubah di komponen bersama hanya `InfoCard.tsx`. Commit itu sendiri belum diuji.
- **Alat:** emulator Android 8.0 yang sama, 360 x 640 dp. Sebagian juga di 360 x 800 dp. Hanya data contoh.
- **Halaman akun:** tautan "Sudah punya akun? Masuk" dan kartu "Belum ada akun" sudah muncul. Hanya dicatat, tidak dinilai.

### 8.2 Status cacat lama

| Nomor | Status | Yang terlihat | Bukti |
|---|---|---|---|
| D-1 Angka hilang saat mengetik cepat | **Penyebab lama beres, gejala masih ada di biaya transfer** | Nominal, bagi kategori dan saldo awal selalu benar pada huruf biasa. Biaya transfer salah karena sebab lain, lihat QA-14 dan tabel 8.3. | 122, 123, 150 |
| QA-5 Isian baru pada 200% | **Beres** | Pengeluaran Rp 999.999.999.999 selesai dicatat, terang dan gelap. Nominal mengecil dan utuh, isian bisa digulir, papan angka dan Simpan tetap di layar. | 160 sampai 168 |
| QA-6 Pesan "Wajib dipilih" tertutup | **Beres** | Layar bergulir ke isian yang kurang pada pengeluaran, transfer dan bagi kategori. | 130 sampai 133, 136 |
| QA-7 Judul "Hari ini" pecah | **Beres** | Judul utuh, jumlah keluar turun ke baris bawah, terang dan gelap. | 173 |
| QA-8 Isian kosong sesudah jam mundur | **Beres** | Mundur 8 menit dan 5 jam: isian langsung tampil, catat dan ubah berhasil, saldo benar. | 134, 135 |
| QA-9 Isian hilang saat ukuran huruf diganti | **Beres** | Nominal, nama, kategori dan dompet tetap ada dari 100% ke 130%, 200%, lalu kembali ke 100%, dan catatan tersimpan benar. Perkenalan tetap di langkah 3. | 120, 137 |
| QA-10 Tombol panel tertutup navigasi | **Belum beres** | Menu jenis dompet dan panel saldo awal pada huruf biasa sudah aman. Di panel biaya transfer pada 360 x 640 dp, Simpan setengah tertutup setelah angka diketik. Bila biaya sudah ada, atau huruf 130%, Simpan tidak terlihat sebelum digulir. Pada 200% panel saldo awal dan bagi kategori juga harus digulir. **Usul: naikkan ke Sedang.** | 113, 114, 121, 123, 150, 170 |
| QA-11 Saringan menempel ke tepi | **Beres** | Satu baris dengan jarak tepi pada huruf biasa. Pada 130% dan 200% barisnya bisa digeser. Nama yang dipilih sulit dibaca, lihat QA-15. | 140, 141, 142 |
| QA-12 Kata terpotong pada 200% | **Sebagian beres** | "Lewati", "Pengeluaran", "Dompetmu" dan "Pengaturan" kini utuh. Masih terpotong di perkenalan langkah 3: "Reke/ning bank" dan "Dom/pet digital". | 112, 118, 160, 174, 175 |
| QA-13 Gambar pembuka bawaan | **Menunggu pilihan logo pemilik** | Gambar masih sama. | 180, 181 |

### 8.3 Mengetik 123456789 cepat, lalu langsung Simpan

Ketukan otomatis memakai letak tombol saat panel baru dibuka, seperti jari yang sudah hafal tempatnya. Android tidak menolak satu ketukan pun.

| Isian | Layar | Huruf | Benar |
|---|---|---|---:|
| Nominal | 360 x 640 | biasa | 10 dari 10 |
| Bagi kategori | 360 x 640 | biasa | 6 dari 6 |
| Saldo awal | 360 x 640 | biasa | 8 dari 8 |
| **Biaya transfer** | 360 x 640 | biasa | **0 dari 8** |
| **Biaya transfer** | 360 x 640 | 130% | **0 dari 4** |
| Biaya transfer | 360 x 800 | biasa | 4 dari 4 |
| Biaya transfer | 360 x 800 | 130% | 4 dari 4 |
| **Biaya transfer** | 360 x 800 | 200% | **0 dari 4** |

Dua catatan nominal cepat juga disimpan sungguhan, keduanya Rp 123.456.789.

### 8.4 Cacat baru

#### QA-14. Papan angka bergeser saat mengetik, sehingga angka lain yang masuk (Tinggi, kondisi terbatas, dahulukan)
- **Langkah:** layar 360 x 640 dp, huruf biasa. Buat transfer, buka Biaya transfer, ketik 123456789 dengan cepat.
- **Diharapkan:** Rp 123.456.789.
- **Nyata:** masuk Rp 1, Rp 12, Rp 123 atau Rp 1.234. Pada 130% masuk angka yang tampak wajar, misalnya Rp 123.123.456.
- **Penyebab terukur:** setelah angka pertama muncul baris "Total berkurang Rp ... dari ...". Tombol turun 57 lalu 95 piksel, hampir satu baris tombol, jadi ketukan jatuh di sela atau di tombol lain. Bila letak tombol dibaca ulang untuk tiap angka, semua angka benar.
- **Pada huruf 200%:** panel saldo awal di 360 x 640 dp naik sampai 158 piksel karena nominal mengecil. Tombol hapus pindah ke tempat angka 9: 12 ketukan menghasilkan Rp 9.999 (dicoba satu kali).
- **Tidak terjadi:** 360 x 800 dp dengan huruf biasa atau 130%.
- **Dampak:** nominal salah bisa tersimpan. Angkanya terlihat di layar sebelum disimpan.
- **Sumber:** `components/FeeSheet.tsx` (baris tambahan), `components/Keypad.tsx` (tinggi area nominal ikut berubah), `components/Sheet.tsx`.
- **Saran:** sediakan tempat tetap untuk baris itu dan untuk nominal, lalu taruh papan angka dan Simpan di luar bagian yang bergulir. Ini sekaligus membereskan QA-10.
- **Bukti:** 113, 114, 122, 123, 150.

#### QA-15. Nama saringan yang dipilih terlalu pendek (Rendah)
- **Langkah:** huruf biasa, Transaksi, pilih dompet bernama panjang dan kategori "Makan & Minum".
- **Diharapkan:** pilihan bisa dikenali.
- **Nyata:** tertulis "Tabungan ..." dan "M...". Pada 130% dan 200% nama lebih terbaca karena barisnya bisa digeser.
- **Sumber:** `features/record-history/RecordFilters.tsx`, saringan menyusut supaya muat satu baris.
- **Bukti:** 140-saringan-dompet-panjang-100, 140-saringan-dua-100.

#### QA-16. Nominal sangat besar terpotong ke dua baris (Rendah)
- **Langkah:** catat Rp 999.999.999.999, buka Beranda.
- **Diharapkan:** nominal mengecil dan tetap satu baris.
- **Nyata:** "−Rp 999.999.999./999" di daftar, juga pada huruf biasa. Pada 200% juga di "Catatan tersimpan", judul hari, kartu dompet dan pilihan dompet (di pilihan dompet sudah terjadi pada ratusan juta). Semua angka tetap ada.
- **Bukti:** 142-saringan-pilih-dompet-200, 166, 173, 175 (gelap), 180-pembuka-gelap-3.

### 8.5 Status terbaru 12 tugas uji HP

| Tugas | Status | Keterangan |
|---|---|---|
| 9.1 Expo Go | **Belum diuji** | Yang dipasang adalah APK. |
| 9.2 Database terkunci | **Lulus** | Diperiksa ulang: SQLite di perangkat menolak berkas, dan kata contoh tidak ada di dalamnya. |
| 9.3 Layar pembuka tanpa kilat putih | **Sebagian** | Terang: tidak ada kilat lain. Gelap: tidak ada kilat putih, dua kali, tetapi ada layar abu-abu (#303030) sebelum Beranda (180, 181). Gambar tidak diambil terus-menerus, jadi tetap perlu HP asli. Lihat D-3 dan D-5. |
| 9.4 Perkenalan pada 200% | **Lulus** | Diulang, terang dan gelap (110 sampai 119). Sisa kata terpotong ada di QA-12. |
| 7.1 Mode pesawat dan tutup paksa | **Lulus** | Hasil 28 Desember, tidak diulang. |
| 7.2 Simpan diketuk dua kali | **Lulus** | Diulang pada simpan dan pulihkan: satu hasil. |
| 7.3 Huruf 200%, terang dan gelap | **Sebagian** | Sebelumnya gagal. Semua layar yang diminta kini bisa dipakai, termasuk bagi kategori (169 sampai 172). Belum lulus karena panel nominal: Simpan dan sebagian angka di luar layar (QA-10) dan tombol bergeser (QA-14). |
| 7.4 TalkBack atau VoiceOver | **Belum diuji** | Butuh HP asli. |
| 7.5 Warna abu-abu | **Belum diuji** | Butuh HP asli. |
| 7.6 Jakarta ke Jayapura | **Lulus** | Hasil 28 Desember, tidak diulang. |
| 7.7 Android dibanding iPhone | **Belum diuji** | Butuh iPhone. |
| 7.8 Jaringan dan log | **Lulus** | Diperiksa ulang sesudah semua uji, tanpa membuka halaman akun: 0 paket, tidak ada sambungan, tidak ada nama atau nominal contoh di log. |

### 8.6 Alur utama dan saldo

| Langkah | Saldo pribadi | Keluar | Hasil |
|---|---:|---:|---|
| Dua dompet, Makan 25.500, Gaji 5.000.000 | Rp 6.074.500 | 25.500 | Lulus |
| Transfer 50.000, biaya 2.500 | Rp 6.072.000 | 28.000 | Lulus |
| Belanja dibagi 70.000 dan 30.000 | Rp 5.972.000 | 128.000 | Lulus |
| Makan diubah jadi 20.000 | Rp 5.977.500 | 122.500 | Lulus |
| Belanja dihapus | Rp 6.077.500 | 22.500 | Lulus |
| Belanja dipulihkan | Rp 5.977.500 | 122.500 | Lulus |

Saldo dompet sesudahnya: Tunai Rp 30.000 dan Rekening Utama Rp 5.947.500. Saldo tetap cocok sampai catatan terakhir. Tidak ada crash aplikasi yang ditemukan di log. Baris crash yang ada berasal dari perintah alat uji.

### 8.7 Pengamatan, belum disebut cacat

| Nomor | Yang terlihat |
|---|---|
| D-2 | Sesudah ukuran huruf diganti ke 200% saat isian nama aktif, Simpan setengah tertutup navigasi (137-isian-sesudah-200). Terlihat satu kali. |
| D-3 | Layar polos sebelum Beranda masih ada: abu-abu pada gelap (180-pembuka-gelap-2-abu), hampir putih pada terang. |
| D-4 | Bila ukuran huruf diganti saat aplikasi terbuka di depan, sebagian teks tetap ukuran lama sampai halaman digambar ulang (120, 138). |
| D-5 | Android 8 dengan hemat baterai saja: layar pembuka putih, lalu Beranda gelap (182). Terlihat dua kali. Uji gelap di 9.3 memakai mode gelap sistem dan hemat baterai bersama, supaya mirip HP yang lebih baru. |

### 8.8 Rekomendasi

**Jangan push dulu.** Yang harus dibereskan:
1. QA-14: papan angka tidak boleh bergeser saat mengetik.
2. QA-10: Simpan di panel nominal selalu terlihat utuh.

Sesudah itu cukup uji ulang tabel 8.3, panel nominal pada 100%, 130% dan 200%, dan tugas 7.3. QA-12, QA-15 dan QA-16 boleh menyusul. QA-13 menunggu pilihan logo.

**Tetap butuh HP Android asli:** 7.4, 7.5, 9.1, 9.3, mengetik cepat dengan jari, dan tombol panel dengan navigasi gerakan.

### 8.9 Keadaan emulator

Jam, zona waktu, ukuran huruf, ukuran layar, mode gelap dan hemat baterai sudah dikembalikan. Emulator masih menyala dan bebas dipakai. Data contoh uji ini masih ada di aplikasi.
