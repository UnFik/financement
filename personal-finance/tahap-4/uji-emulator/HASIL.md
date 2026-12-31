# Hasil uji emulator: uji ulang tahap 3 dan uji pertama tahap 4 (Tagihan)

## Keputusan

**`main` belum bisa maju ke tahap 2 sampai 4.** Yang menahan: **QA-29** (Sedang, tahap 4). Ketukan pada pengingat bisa membuka Beranda, bukan Tagihan.

| Tahap | Siap? | Alasan |
|---|---|---|
| 2 (akun dan sinkronisasi) | Ya, dari sisi uji emulator | Uji ulang dan pembaruan lulus. |
| 3 (anggaran dan pengembalian) | Ya, dari sisi uji emulator | QA-22, 23, 25, 26, 27 lulus. |
| 4 (Tagihan) | **Belum** | QA-29 gagal pada skenario "ketuk pengingat". 11.6 dan 11.7 baru sebagian. 11.8 (HP asli) belum diuji. |

- Perbaikan tahap 3 (misalnya QA-25) dibuat di atas commit tahap 4. Memajukan tahap 2 dan 3 saja berarti harus memilih commit satu per satu, dan susunan itu belum diuji.
- Tidak ada catatan atau uang yang hilang dalam uji ini.
- QA-28, QA-30 dan QA-31 bertingkat Rendah.

## Yang diuji

- APK x86_64 dari commit `fd73135`, 49.323.004 byte, SHA-256 `97907064…d687f`. Commit sesudahnya hanya berisi dokumen dan tes, kode aplikasinya sama.
- Emulator Android 8.0 dan Android 13 (API 33), layar 360 x 640. Emulator berjalan tanpa percepatan, jadi sangat lambat.
- Server hanya di `127.0.0.1`. Data contoh saja (`dewi@example.com`). Tanggal diubah di emulator.

## Uji ulang tahap 2 dan 3

| Tugas | Cacat | Hasil | Catatan | Gambar |
|---|---|---|---|---|
| add-budgets 11.5 | QA-25 pindah batas | **Lulus** | 4 kali jalan. Batas tidak pernah menjadi 164.000, `Transportasi` dan `Hiburan` tetap. Kedua pilihan berakhir sama di dua HP. | 39 sampai 52 |
| add-budgets 11.5 | QA-22 pilihan kembar | **Lulus** | Ada 4 pilihan yang berbeda. "Dari Hiburan Rp 5.000" memberi keadaan yang belum pernah ada di HP mana pun, sesuai catatan di `design.md`. | 55 sampai 58 |
| add-budgets 11.5 | QA-23 periode di pertanyaan | **Lulus** | Kartu 30 Desember diperiksa di HP A saja. HP B diperiksa pada kasus 21 Desember, sesudah memilih. | 60, 61, 64 sampai 66 |
| add-budgets 11.5 | QA-27 teks 200% | **Lulus** | | 67 sampai 69 |
| add-account-and-sync 13.2 | QA-26 "sudah tersinkron" terlalu cepat | **Lulus** | 3 dari 3 rekaman layar. | 59 |

## Tahap 4

| Tugas | Hasil | Catatan | Gambar |
|---|---|---|---|
| 11.1 pembaruan dari tahap 1, 2, 3 | **Lulus** | Catatan, saldo, batas dan riwayat sama. Perubahan yang belum terkirim sampai. | 10 sampai 37 |
| 11.2 mode pesawat | **Lulus** | Tambah, ubah, bayar, batal, lewati, batal lewati, hentikan, bayar sebagian. Rp 320.001 ditolak. Aplikasi dimatikan 8 kali saat membayar, tidak pernah setengah jadi. | 70 sampai 96 |
| 11.3 pengingat | **Lulus** | Android 8 dan 13: aplikasi tertutup, restart, HP mati pukul 09.00, zona waktu baru, sesudah bayar. Satu pengingat atau tidak ada, tanpa nominal di layar kunci. Di Android 13, zona waktu baru dan sesudah bayar diperiksa dari jadwal alarm. Ketukan pengingat: lihat QA-29. | 97, 98, 112, 113, 162 |
| 11.4 izin notifikasi | **Lulus** | Tolak, beri, lalu matikan dari pengaturan Android. "Notifikasi mati" tampil. | 102 sampai 111, 154, 157 sampai 159 |
| 11.5 tanggal | **Lulus** | 24 dan 25 Desember, 28 Februari, 31 Maret. "Servis motor" diarsipkan, periode lama tidak berubah. Belum dibayar Rp 3.692.000 (28 Feb) dan Rp 4.893.000 (31 Mar). | 120 sampai 131 |
| 11.6 dua HP | **Sebagian** | Skenario yang dijalankan lulus, sisanya belum diuji. Lihat tabel di bawah. | 139 sampai 153 |
| 11.7 teks 200%, terang dan gelap | **Sebagian** | Semua layar baru terbaca dan bisa digulir, kecuali QA-30. Ukur waktu dengan 50 tagihan dan riwayat 3 tahun **belum**: tidak ada alat pengisi data. | 132 sampai 138 |
| 11.8 HP asli | **Tidak diuji** | Perlu HP asli (penghemat baterai, TalkBack). | |

### 11.6, per skenario `bill-sync`

HP A: Android 8, aplikasi baru. HP B: Android 13, mulai dengan aplikasi tahap 3.

| Skenario | Hasil | Catatan |
|---|---|---|
| Hanya satu HP memakai aplikasi baru | Lulus | HP lama menerima pengeluaran. |
| Tagihan pertama | Lulus | HP lama menulis "Aplikasi perlu diperbarui", catatan aman, masih bisa mencatat. |
| HP lama diperbarui | Lulus | 3 catatan yang tertunda tiba satu kali. |
| Tagihan sama dibayar di dua HP | Lulus | Dihitung satu kali. Teks tanda di halaman tagihan tidak diperiksa. |
| Pilih satu pembayaran | Lulus | Pembayaran HP lain masuk Tempat sampah, saldo tetap, pertanyaan hilang. |
| Dua cicilan sebagian yang pas | Lulus | Tanpa pertanyaan, cicilan lunas. |
| Dua nominal berbeda | Lulus | Sebelum memilih, semua HP memakai versi yang tersambung lebih dulu. |
| Bayar dan lewati | Sebagian | "Ya, pakai pembayaran" benar. "Tidak, lewati" belum dicoba. |
| Bayar dan hentikan | Lulus | Lunas dan berhenti, tanpa pertanyaan. |
| Server tidak bisa membaca tagihan | Lulus | Nama, nominal dan tanggal tagihan tidak ada di database, log dan email server. |

Hasil akhir sama di dua HP: saldo −Rp 1.370.002, Keluar Rp 1.709.000, Belum dibayar Rp 1.565.000.

**Belum diuji:** semua bagian sekaligus, kirim ulang sesudah putus, arsip kategori yang sama, tanggal jatuh tempo berbeda, "periode ini saja" lawan "ini dan seterusnya", dua versi satu jadwal, batal lewati di satu HP, lima skenario gaji (catatan rutin), dua skenario pengingat antar HP, dua tagihan bernama sama saat bergabung, dan "tanpa akun" untuk konfirmasi gaji. Alasan: waktu uji habis karena emulator lambat.

### 5.1, isi APK

| Periksa | Hasil |
|---|---|
| Receiver pengingat | Ada (`ReminderReceiver`, tidak terbuka untuk aplikasi lain) |
| `POST_NOTIFICATIONS` dan `RECEIVE_BOOT_COMPLETED` | Ada |
| Izin alarm tepat waktu | Tidak ada |
| Waktu buka, median (Android 8) | Tahap 3: 17,6 detik. Tahap 4: 18,2 detik (+0,6 detik, masih dalam naik turun emulator). |
| Sampai isi Beranda tampil | Tahap 3: 30,6 detik. Tahap 4: 32,8 detik (+2 detik). |
| Ukuran APK | +339 KB |

Angka waktu hanya pembanding. Emulator ini jauh lebih lambat daripada HP.

## Cacat baru

### QA-29. Ketukan pengingat membuka Beranda (Sedang, tahap 4)

- **Langkah:** buka aplikasi seperti biasa, tekan Home. Biarkan Android mematikan aplikasi di latar (di uji dipaksa dengan `am kill`; aplikasi tetap ada di daftar aplikasi terakhir). Ketuk pengingat.
- **Harapan:** "Tagihan" terbuka, tidak ada yang terbayar.
- **Hasil:** Beranda terbuka. Tidak ada yang terbayar.
- **Terbukti:** Android 8 dan Android 13, termasuk ketukan pada notifikasi asli.
- **Tidak terjadi:** saat aplikasi masih hidup, sesudah aplikasi ditutup paksa, dan sesudah HP restart.
- Penyebab belum dipastikan.
- **Gambar:** [ketuk di Android 13](163-13-ketuk-pengingat.png), [ketuk di Android 8](99-dari-notifikasi.png), juga 100, 119 dan 160.

### QA-28. "Ke Beranda" kembali ke Pengaturan (Rendah)

- **Langkah:** HP baru, "Lewati", buka Pengaturan, "Belum ada akun", Masuk, lanjut sinkronisasi, ketik kode pemulihan, "Buka catatanku", "Ke Beranda".
- **Harapan:** Beranda.
- **Hasil:** Pengaturan.
- **Gambar:** [sebelum](53-hp-baru-terbuka.png), [sesudah](54-sesudah-ke-beranda.png)

### QA-30. Teks pengingat terpotong di tengah kata pada 200% (Rendah, tahap 4)

- **Langkah:** teks 200%, Tagihan, "Tambah tagihan", lihat kolom "Pengingat".
- **Harapan:** baris pindah di antara kata.
- **Hasil:** "sebelu / mnya".
- **Gambar:** [kolom pengingat](135-200-pengingat-terpotong.png)

### QA-31. Baris bawah tombol angka tertutup tombol Android (Rendah, tahap 4)

- **Langkah:** Android 13, layar 360 x 640 dengan tiga tombol navigasi. Tagihan, "Tambah tagihan", "Nominal".
- **Harapan:** semua tombol angka berada di atas tombol Android.
- **Hasil:** "000", "0" dan hapus tertutup. Ketukan di daerah itu mengenai tombol Android, sehingga panel tertutup atau aplikasi pindah ke latar. Menggulir panel membuat semuanya terlihat.
- Panel angka "Catat transaksi" tidak terkena. Panel angka lain tidak diperiksa di Android 13.
- **Gambar:** [tertutup](155-keypad-tertutup-13.png), [sesudah digulir](156-keypad-sesudah-digulir-13.png)

## Catatan risiko (bukan cacat)

- Di Android 8, sistem boleh menunda pengingat jauh: sampai sekitar 17 jam untuk pengingat 22 jam ke depan, dan sampai 12 hari untuk yang 26 hari ke depan. Di emulator pengingat datang tepat waktu sesudah jam dimajukan. Android 13 boleh menunda sampai 1 jam. Perlu dicek di HP asli (11.8).
- Pada 200%, deretan hari di Beranda rapat dan "Min" turun ke baris kedua.
- Sudah diketahui, tidak dilaporkan ulang: 12.1 ("Hapus tambahan"), 12.2 ("Belum diizinkan"), logo (QA-13).

## Yang belum terbukti

- HP asli, prosesor ARM, penghemat baterai pabrikan, TalkBack.
- Kecepatan "Tagihan" dan "Anggaran" dengan data besar.
- Skenario `bill-sync` yang tercantum di "Belum diuji".
- Uji ulang tahap 2 dan 3 hanya di Android 8.
