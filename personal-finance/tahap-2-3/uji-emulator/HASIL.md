# Hasil uji emulator, tahap 2 dan 3

## Uji ulang 30 Desember, build `a2b794d`

### Keputusan

**Tahap 2 dan 3 belum siap masuk `main`.**

| Tahap | Siap? | Alasan |
|---|---|---|
| **2** (akun dan sinkronisasi) | **Ya** | QA-20 beres, 12.1 lulus penuh (`u2-22` sampai `u2-27`), pembaruan dari aplikasi lama lulus. |
| **3** (anggaran dan pengembalian) | **Belum** | Satu cacat Sedang yang baru: **QA-25**. Pertanyaan pindah batas salah bila kategori sumber sudah pernah dipindah pada periode itu. |

Yang menahan hanya QA-25. Tidak ada catatan atau uang yang hilang dalam uji ini.

APK: x86_64 dari salinan bersih commit `a2b794d`, SHA-256 `8ff615a9…d0c24`. Emulator `qa-api26` (Android 8.0, 360 x 640), tanggal 30 Desember 2026, server hanya di `127.0.0.1`, data contoh. Cara uji dan batasnya sama dengan uji pertama di bawah.

### Pembaruan dari aplikasi lama

| Dari | Hasil | Yang diperiksa | Bukti |
|---|---|---|---|
| `c70af41` berisi data dan 5 perubahan belum terkirim | **Lulus** | Catatan, saldo, batas, pemindahan dan riwayat tetap sama. 5 perubahan tetap ada lalu terkirim. Migrasi 007 dengan SQLCipher jalan tanpa crash. Yang berbeda hanya teks Tempat sampah (disengaja) dan satu saran tutup yang baru. | `u2-02`, `u2-03-*`, `u2-04` |
| v0.1.0 (bernama paket baru) | **Lulus** | Saldo Rp 1.915.500, Masuk Rp 1.500.000, Keluar Rp 84.500, transfer dan Tempat sampah sama. Pulihkan dan anggaran jalan. | `u2-18` sampai `u2-21` |

### Keadaan cacat lama

| Cacat | Keadaan | Catatan | Bukti |
|---|---|---|---|
| QA-20 HP kosong ditanya "Gabungkan catatan?" | **Beres** | HP yang menekan "Lewati" tidak ditanya dan akun tidak mendapat "Tunai" kosong. Kontrol: satu catatan, dompet yang diganti namanya, dan dompet yang dibuat di perkenalan tetap ditanya, dan tidak ada yang hilang. | `u2-07` sampai `u2-17` |
| QA-17 "Hapus biaya" tidak terlihat | **Beres** | Terlihat tanpa menggeser pada teks 100% dan 200%. | `u2-102`, `u2-103` |
| QA-18 Nominal panel terpotong pada 200% | **Beres** | Saldo awal, biaya, bagi kategori, batas dan pengembalian: nominal awal utuh, semua tombol angka dan "Simpan" terjangkau. Nominal panjang Rp 123.456.789 juga utuh. Catatan kecil: pada panel biaya transfer yang sudah tersimpan, judul terpotong separuh saat baru dibuka dan terlihat sesudah geser sedikit. | `u2-103` sampai `u2-111` |
| QA-21 Halaman tidak menutup sesudah dana kembali penuh | **Beres** | Kembali ke detail belanja dengan pesan berhasil, 2 dari 2. | `u2-98`, `u2-99` |
| QA-22 Dua pilihan kembar | **Sebagian (Rendah)** | Lihat bawah. | `u2-38`, `u2-39`, `u2-44`, `u2-45` |
| QA-23 Periode di pertanyaan awal bulan | **Belum beres (Rendah)** | Lihat bawah. | `u2-91`, `u2-92`, `u2-93` |
| QA-24 Peringatan baru sesudah awal bulan diganti dari HP lain | **Beres** | Tidak ada peringatan baru di kedua HP. | `u2-94` sampai `u2-97` |

**QA-22.** Tiga pilihan sekarang berbeda: "Dari Transportasi", "Dari Hiburan, Rp 10.000" dan "Dari Hiburan, Rp 12.000". Yang masih salah: teks menyebut "tiga HP" padahal dua, tidak ada kartu "Dipakai sekarang", dan tidak ada pilihan yang sama dengan keadaan saat ini (kedua pemindahan terpakai). Memilih Rp 12.000 membatalkan tutup Rp 10.000, sehingga muncul "Lebih Rp 10.000".

**QA-23.** Awal bulan 1. Tanpa internet pada 30 Desember, HP A memilih 25 dan HP B memilih 28. B tersambung dulu. Kartu "25" menulis "Peralihan 28 Des – 24 Jan" (seharusnya 1–24 Des, lalu 25 Des – 24 Jan). Kartu "28" menulis "Peralihan 28 Des – 27 Jan" (seharusnya 1–27 Des, lalu 28 Des – 27 Jan). Sama di kedua HP. Hasil sesudah memilih sudah benar. Dugaan: perbaikannya hanya berlaku bila perubahan dibuat sebelum tanggal baru, seperti contoh 21 Desember di spec.

### Cacat baru

#### QA-25. Pertanyaan pindah batas salah bila sumber sudah pernah dipindah (Sedang, tahap 3)

- **Langkah:** pada periode yang sudah punya satu pemindahan dari kategori X, matikan internet di kedua HP. HP A: "Tutup Rp 6.000 dari Transportasi" (batas Rp 192.000). HP B: ubah batas Transportasi menjadi Rp 170.000. Sambungkan A dulu, lalu B.
- **Diharapkan (spec `budget-sync`, "The move arrives before the change of the source"):** pemindahan yang dipakai, karena diterima lebih dulu: Makan Rp 141.000, Transportasi Rp 186.000.
- **Nyata:** perubahan HP B yang "Dipakai sekarang" (Makan Rp 135.000, Transportasi Rp 170.000). Kartu "Pindah batas" menulis Transportasi **Rp 164.000**, yaitu 170.000 dikurangi 6.000. Angka ini tidak pernah dibuat siapa pun dan memakai kedua perubahan sekaligus, padahal halaman menulis hanya satu yang bisa dipakai.
- **Diulang:** 2 dari 2. Pertama dengan Hiburan: seharusnya Rp 373.000, kartu menulis Rp 335.000, dan memilihnya menyimpan Rp 335.000 di kedua HP.
- **Kontrol:** bila sumber belum pernah dipindah, hasilnya benar (`u2-84`, `u2-85`).
- **Sementara:** pilihan "Pakai ubah batas" memberi angka yang benar.
- **Dugaan sumber:** `moveState.ts`, syarat `isClean`.
- **Bukti:** `u2-86`, `u2-87`, `u2-70`, `u2-71`, `u2-82`, `u2-83`.

#### QA-26. "Semua sudah tersinkron" muncul padahal ada pertanyaan (Rendah, tahap 2)

- **Langkah:** di HP yang punya data perlu dipilih, buka Pengaturan, lalu Sinkronisasi.
- **Diharapkan:** daftar pertanyaan, atau tanda sedang memuat.
- **Nyata:** selama beberapa detik tertulis "Semua sudah tersinkron" dan "Tidak ada yang perlu kamu lakukan", baru daftar muncul. Terlihat 2 kali. Emulator lambat, jadi lamanya di HP asli belum diketahui.
- **Dugaan sumber:** `ActiveSync.tsx` menganggap daftar yang masih dimuat sebagai kosong.
- **Bukti:** `u2-33`.

#### QA-27. Judul pecah di tengah kata pada 200% (Rendah, tahap 3)

- **Langkah:** teks 200%, buka pertanyaan dana kembali.
- **Nyata:** judul tertulis "Penge / mbalian / dana".
- **Bukti:** `u2-55`, `u2-58`.

### Pertanyaan akhir dan dana kembali dari dua HP

- **Dana kembali yang masih muat** dari dua HP: keduanya dihitung tanpa pertanyaan.
- **Lebih dari belanja**, dan **hapus lawan dana kembali**: pertanyaannya benar. Sebelum dipilih hanya Rp 60.000 yang dihitung. "Ubah Rp 70.000" dibatasi ke Rp 40.000. "Hapus keduanya" sama di dua HP. Terang, gelap dan 200%: semua tombol terjangkau. Bukti `u2-47` sampai `u2-66`.
- **Pertanyaan gabungan:** halaman utuh di terang, gelap dan 200% (`u2-70` sampai `u2-81`). Angkanya salah pada kasus QA-25.

### Fungsi utama tahap 1

Tambah, ubah (Rp 12.000 menjadi Rp 15.000), cari, hapus, pulihkan dan transfer dalam mode pesawat: **lulus**. Saldo Rp 1.805.000 dan Keluar Rp 195.000 cocok, lalu tersinkron sesudah online. Tidak ada crash aplikasi. Bukti `u2-112`, `u2-113`, `u2-115`, `u2-116`.

### Belum terbukti

- HP asli (12.5 dan 10.8), TalkBack, kamera dan pindai QR.
- Dua HP yang menyala bersamaan. Di sini data ditukar di satu emulator.
- Kecepatan dan data 5.000 catatan.
- Halaman web bukti email di browser.
- QA-23 dengan perubahan bertanggal sebelum tanggal baru (contoh 21 Desember).
- Penyebab QA-23 dan QA-25 hanya dugaan dari membaca kode.
- Migrasi 007 pada data yang sudah punya tagihan: aplikasi lama belum punya tagihan.
- Ukuran layar selain 360 x 640 dan Android selain 8.0.

---

# Uji pertama, commit `c70af41`

## Ringkas

| Tahap | Siap masuk `main`? | Alasan |
|---|---|---|
| **2** (akun dan sinkronisasi) | **Belum** | Semua tugas 12.1 sampai 12.4 jalan, tetapi ada satu cacat Sedang: **QA-20**. HP baru yang masih kosong ditanya "Gabungkan catatan?", lalu dompet "Tunai" kosong ikut masuk ke akun. Dompet seperti itu menumpuk: "Tunai (2)", "Tunai (3)". Ini berlawanan dengan spec. |
| **3** (anggaran dan pengembalian) | **Ya, untuk commit `c70af41`** | Semua tugas 10.1 sampai 10.7 lulus di emulator. Yang tersisa hanya cacat Rendah (QA-21 sampai QA-24). Halaman sinkron yang baru sesudah `c70af41` belum diuji. |

- **Untuk seluruh penggabungan:** yang menahan hanya QA-20. Sesudah diperbaiki, cukup uji ulang skenario itu. Tidak ada cacat Tinggi: tidak ada angka salah pada data tersimpan dan tidak ada data hilang dalam uji ini.
- **Yang diuji bukan HEAD:** hanya `c70af41`. Sesudahnya ada commit baru, antara lain `a53f226` (halaman akhir pertanyaan gabungan dan dua pengembalian, menggantikan halaman sementara yang diuji di sini), `ce47a85` (teks Tempat sampah) dan commit tagihan atau pengingat. Semuanya **belum diuji di HP**. Berkas penyebab QA-20 (`openRecords.ts`) tidak berubah.
- **Masih terbuka:** 12.5 dan 10.8 butuh HP asli.

## Alat dan versi

- **Tanggal di emulator:** 30 Desember 2026.
- **APK:** x86_64 dari commit `c70af41`, SHA-256 `996c6626…7fbe`, sama dengan yang terpasang. APK ini tidak saya bangun ulang. Ia hasil skrip `build-android-test.sh` yang dijalankan Mobile Developer dari salinan bersih commit itu.
- **Emulator:** `qa-api26`, Android 8.0, 360 x 640 dp.
- **Server:** server sinkron lokal (`127.0.0.1:8787` lewat `adb reverse`), tanpa tunnel. Email masuk ke berkas lokal.
- **Data:** hanya data contoh. Kode dan `tasks.md` tidak diubah.

### Cara uji dan batasnya

- **Dua HP** disimulasikan dengan menukar data aplikasi di satu emulator. Dua HP tidak pernah menyala bersamaan.
- **Bukti email** dikirim sebagai permintaan langsung ke server, karena emulator tidak punya browser. Tampilan halaman web itu belum diuji.
- **Tanpa internet** = sambungan ke server diputus dan mode pesawat dinyalakan.
- **Mode gelap** Android 8 mengikuti hemat baterai. Garis merah di gambar gelap berasal dari Android.
- **Kecepatan** tidak diukur.

## Status tiap tugas

### Tahap 2

| Tugas | Status | Yang diperiksa |
|---|---|---|
| 12.1 Akun, bukti email, sinkron pertama, HP kedua | **Lulus, dengan QA-20** | Kata sandi pendek ditolak. Kelompok kode yang salah disebut nomornya. Huruf kecil diterima. HP kedua terkunci sampai kode pemulihan benar, lalu datanya sama. Isi catatan, email, kata sandi dan kode dicari di penyimpanan server: 0 temuan. |
| 12.2 Berhenti saat mengirim, mode pesawat | **Lulus** | Pesan tanpa internet muncul, "Belum terkirim 2 perubahan". Aplikasi dihentikan saat mengirim: terkirim lagi sesudah dibuka, tepat satu kali di dua HP. |
| 12.3 Pembaruan dari v0.1.0 | **Lulus, dengan catatan** | v0.1.0 asli tidak bisa diperbarui langsung karena nama paketnya sengaja diganti (keputusan 112). Yang diuji: v0.1.0 bernama paket baru. Saldo Rp 2.200.000, Masuk Rp 1.500.000, Keluar Rp 82.000 sama sebelum dan sesudah (`d-01`, `d-03`). |
| 12.4 Teks 200%, terang dan gelap | **Lulus di emulator** | Lihat bagian "Teks 200%". |
| 12.5 HP asli | **Terbuka** | |

### Tahap 3

| Tugas | Status | Yang diperiksa |
|---|---|---|
| 10.1 Pembaruan dari v0.1.0 dan dari tahap 2 dengan perubahan belum terkirim | **Lulus** | Tiga perubahan belum terkirim tetap ada dan terkirim sesudah pembaruan. Saldo Rp 729.000, Masuk Rp 750.000, Keluar Rp 21.000 sama (`e-01`, `e-03`). "Belum ada batas" tampil. |
| 10.2 Batas tanpa internet, berhenti saat menyimpan | **Lulus** | Tambah, ubah, salin dan pindah tanpa internet sesuai skenario. Aplikasi dihentikan 0 sampai 8 detik sesudah "Simpan batas" (6 kali): batas tetap nilai lama atau sudah nilai baru yang utuh, dan totalnya cocok. |
| 10.3 Awal bulan dan ganti tanggal | **Lulus** | 24 dan 25 Desember, 27 dan 28 Februari, 31 Maret. |
| 10.4 Peringatan 80% dan 100% | **Lulus** | Termasuk lompat langsung ke 100% dan dua peringatan sekaligus. Tidak ada notifikasi dan tidak ada permintaan izin. "Turun lalu naik lagi di antara dua batas" belum diuji terpisah. |
| 10.5 Pengembalian dana | **Lulus, dengan QA-21** | Dicatat, diubah, dihapus dan dipulihkan. Sebagian: sisa Rp 15.000 dari Rp 25.000, "Lebih Rp 42.000" menjadi "Lebih Rp 32.000, 140%", Keluar Rp 170.500 menjadi Rp 160.500, saldo Rp 3.044.500. Diubah jadi Rp 12.000: saldo Rp 3.046.500. Dihapus: Rp 3.034.500, Keluar Rp 170.500. Dipulihkan: Rp 3.046.500 lagi. Anggaran ikut berubah. Lebih dari maksimum ditolak. Belanja dibagi menanyakan bagian. Bulan yang hanya berisi pengembalian: "Keluar Rp 0" dan "Rp 200.000 kembali". |
| 10.6 Dua HP: batas, pindah, awal bulan | **Lulus, dengan QA-22 sampai QA-24** | Batas sama di dua HP. Dua pemindahan tanpa internet menghasilkan satu pertanyaan dan total tetap Rp 980.000. Pindah lawan ubah sumber lulus (memilih "pindah" pada kasus itu belum diuji). Awal bulan 28 lawan 25 lulus. |
| 10.7 Teks 200%, terang dan gelap | **Lulus di emulator** | Lihat bagian "Teks 200%". |
| 10.8 HP asli (TalkBack) | **Terbuka** | |

## Uji ulang tahap 1 dan tugas 6.5

| Butir | Hasil | Catatan |
|---|---|---|
| QA-15 Nama saringan terpotong | **Beres** | |
| QA-16 Nominal besar pecah dua baris | **Beres** | Di Beranda, struk, Tempat sampah dan konfirmasi hapus pada 200% dan 130%, angka utuh. |
| QA-17 "Hapus biaya" tidak terlihat | **Belum beres (Rendah)** | Lihat bawah. |
| QA-18 "Rp 0" terpotong | **Sebagian (Rendah)** | Lihat bawah. |
| QA-19 Nama pecah di tengah kata pada 130% | **Beres** | |
| QA-10 dan QA-14 Tombol bergeser atau di luar layar | **Tidak kambuh** | Posisi angka, hapus dan Simpan sama sebelum dan sesudah mengetik: biaya, saldo awal, batas, pengembalian. |
| QA-12 Kata terpotong di perkenalan | **Tidak kambuh** | |
| 6.5 Tanggal di Beranda | **Lulus** | Awal bulan 25 menampilkan tanggal periode. Awal bulan 1 tidak menampilkan tanggal. |

## Temuan

Tingkat: Tinggi = angka salah atau data hilang. Sedang = langkah penting macet atau membingungkan, data aman. Rendah = jarang atau hanya mengganggu.

### QA-20. HP kosong ditanya "Gabungkan catatan?" dan menambah dompet kosong (Sedang, tahap 2)

- **Langkah:** pasang di HP baru. Lewati perkenalan. Buka Pengaturan, masuk ke akun yang sudah berisi data, masukkan kode pemulihan. Ketuk "Gabungkan".
- **Diharapkan:** spec `new-phone`, "The app asks before it joins two sets of records": pertanyaan hanya muncul bila HP sudah punya catatan lain.
- **Nyata:** pertanyaan muncul, padahal halaman itu sendiri menulis "Di HP ini, Tanpa catatan". Sesudah digabung, akun mendapat "Tunai (2)" Rp 0 di semua HP. HP kosong berikutnya menambah "Tunai (3)". Saldo tidak berubah.
- **Tidak terjadi** bila masuk lewat "Sudah punya akun? Masuk" di perkenalan.
- **Dugaan sumber:** `openRecords.ts` selalu memakai `join_question`, tanpa memeriksa apakah HP hanya berisi dompet bawaan yang kosong.
- **Bukti:** `b-08-gabung-hp-kosong.png`, `b-14-gabung-tanpa-catatan-200.png`, `b-15-tunai-3-200.png`.

### QA-21. Halaman "Pengembalian dana" tidak menutup sesudah dana kembali penuh (Rendah, tahap 3)

- **Langkah:** buka belanja, catat pengembalian sebesar seluruh sisanya, Simpan.
- **Diharapkan:** kembali ke halaman sebelumnya, seperti pengembalian sebagian.
- **Nyata:** tetap di halaman "Pengembalian dana" yang hanya berisi "Semua dana belanja ini sudah kembali." Catatan tersimpan benar. Terjadi 3 dari 3 kali.
- **Dugaan sumber:** `RefundFormScreen.tsx`, syarat `isMissing` memakai `!canRefund`.
- **Bukti:** `f-43-semua-kembali.png`.

### QA-22. Saat pertanyaan pindah belum dijawab, pindah kedua menghasilkan dua pilihan kembar (Rendah, tahap 3)

- **Langkah:** buat pertanyaan pindah batas dari dua HP. Sebelum menjawab, di Anggaran ketuk "Tutup Rp 10.000 dari Hiburan", lalu buka pertanyaannya.
- **Diharapkan:** spec `budget-sync`: pilihan bisa dibedakan dan menggambarkan sumber yang berbeda dari dua HP.
- **Nyata:** dua pilihan sama-sama "Dari Hiburan" dengan angka sama, dua tombol "Pakai dari Hiburan", dan teks "ditutup di dua HP saat tanpa internet" yang tidak benar. Sinkronisasi hanya menghitung "1 data perlu dipilih". Jumlah uang benar.
- **Catatan:** diuji pada halaman sementara. Uji ulang di halaman akhir.
- **Bukti:** `g-08-panel-tutup-saat-pertanyaan.png`, `g-12-dua-tombol-sama.png`.

### QA-23. Contoh periode di pertanyaan awal bulan salah (Rendah, tahap 3)

- **Langkah:** awal bulan 1. Tanpa internet, ubah ke 25 di HP A dan 28 di HP B. Sambungkan, buka pertanyaannya.
- **Diharapkan:** spec `budget-sync`, "Two different days": pilihan 25 berarti 1–24 Des lalu 25 Des–24 Jan.
- **Nyata:** kartu "Tanggal 25" menulis peralihan "28 Des – 24 Jan". Sesudah dipilih, periode lalu benar "1–24 Des", jadi contohnya yang keliru, bukan hasilnya.
- **Catatan:** diuji pada halaman sementara. Uji ulang di halaman akhir.
- **Bukti:** `g-15-pilih-awal-bulan.png`, `g-16-sesudah-pilih-25.png`.

### QA-24. HP penerima menampilkan peringatan saat awal bulan diganti dari HP lain (Rendah, tahap 3)

- **Langkah:** ganti awal bulan di HP A, sinkronkan, buka HP B.
- **Diharapkan:** spec `budget-period`: "The change SHALL give no warning".
- **Nyata:** HP B menampilkan "Makan & Minum sudah 153%" dan menyimpannya di riwayat peringatan.
- **Bukti:** `g-19-peringatan-hp-penerima.png`.

### QA-17. "Hapus biaya" belum terlihat saat panel biaya dibuka (Rendah, belum beres)

- **Langkah:** ubah transfer yang punya biaya, buka panel biaya.
- **Diharapkan:** "Hapus biaya" terlihat tanpa menggeser.
- **Nyata:** tidak terlihat pada keempat ukuran yang dicoba. Muncul sesudah digeser satu kali.
- **Bukti:** `r-17-biaya-640-100.png`, `r-17-biaya-640-100-digeser.png`, `r-17-biaya-640-200.png`.

### QA-18. Nominal awal di panel masih terpotong pada 200% (Rendah, sebagian)

- **Langkah:** teks 200%, 360 x 640, buka panel nominal.
- **Diharapkan:** "Rp 0" atau nominal awal terbaca utuh.
- **Nyata:** bagian bawah angka terpotong di panel saldo awal, biaya, bagi kategori, batas anggaran ("Rp 80.000") dan pengembalian. Angka panjang yang diketik tampil utuh.
- **Sudah beres:** bagi kategori pada 130% dan saldo awal di 360 x 800.
- **Bukti:** `r-18-saldo-awal-200.png`, `r-18-biaya-200.png`, `r-18-bagi-200.png`, `r-18-batas-200.png`, `r-18-dana-200.png`.

## Teks 200%, terang dan gelap (12.4 dan 10.7)

Semua halaman berikut bisa digeser sampai semua tombol, teksnya utuh, terbaca di mode gelap, dan tidak ada crash.

- **Tahap 2:** Beranda, Pengaturan, Masuk, Daftar, Bukti email, persetujuan, kode pemulihan dan cek kode, Sinkronisasi, HP di akunmu, Hubungkan HP baru, kode baru, Hentikan sinkronisasi (kata sandi salah: sinkron tetap jalan), HP baru terkunci dan ketik kode, Keamanan, Keluar dari semua perangkat, Tentang data, Hapus akun, Keluar akun, Lepas HP, Lupa kata sandi, Kata sandi baru, HP dan kode hilang, Gabungkan catatan, Ganti nama dompet.
- **Tahap 3:** Beranda dan "Perlu ditindak", Anggaran (juga kosong), detail kategori, Ubah, Tambah dan Hapus batas, peringatan, Pindah batas, Salin batas, Awal bulan, detail dan form pengembalian, belanja dibagi.
- Layar kamera untuk pindai QR belum diuji. Hapus akun, hapus salinan dan lepas HP hanya sampai halaman kata sandi atau konfirmasi.

### Perbandingan dengan gambar desain

Perbandingan hanya dengan mata. Ukuran dp **tidak diperiksa**, jadi ini bukan kelulusan desain.

- Pada 200%, label menu bawah berdesakan: "Tagihan" menempel ke "Laporan", "Anggaran" mengecil (`s-anggaran-200.png`).
- Total di Anggaran tertulis "Rp 880.000" tanpa "dari" (gambar teks 200% menulis "dari Rp …"). Kode dan gambar 100% memang tanpa "dari".
- Kartu Anggaran menaruh "! 153%" di kanan atas, bukan baris "! 107% terpakai" seperti gambar teks 200%.

## Belum diuji

- HP asli, TalkBack, kamera dan pindai QR.
- Halaman "data perlu dipilih" dan pertanyaan gabungan pada 200% (halaman sementara).
- Pemberitahuan di HP lain.
- Perubahan anggaran yang terkirim berulang (SINK-4) dan pengembalian dari dua HP.
- Kirim kata sandi baru, lepas HP dan hapus akun sampai selesai.
- Data 5.000 catatan dan kecepatan.
- Semua commit sesudah `c70af41`.
