# Hasil uji emulator, tahap 1

**Ringkas:** pencatatan dan saldo benar di semua langkah. Dari 12 tugas uji HP: **6 lulus, 1 gagal, 1 sebagian, 4 belum diuji**. Ada **9 cacat: 3 sedang dan 6 rendah**. Tidak ada cacat tinggi yang terbukti, tetapi ada 1 dugaan soal angka (D-1) yang harus dicek di HP asli.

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
