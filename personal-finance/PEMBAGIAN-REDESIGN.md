# Pembagian redesign, 23 Desember 2026

Diminta owner: "mulai semuanya bagi rata". Dibagi per kelompok fitur supaya tidak ada layar yang dikerjakan dua kali.

| Desainer | Kelompok | Isi antrean | Jumlah layar di kelompok |
| --- | --- | --- | ---: |
| UI/UX Designer | F5, F6, F7, F8 | Laporan, Impor, Foto struk, Dompet bersama, dan halaman kosongnya | 48 |
| UI/UX Designer 2 | F4, F2, F3 | Kekayaan, Target, Utang, Investasi, peringatan anggaran, detail tagihan, dan halaman kosongnya | 36 |
| UI/UX Designer 2 | F0 dan F1 yang masih sederhana | Pengaturan, konfirmasi, onboarding, Favorit, Kategori, Jadwal rutin | sekitar 20 |

Tidak disentuh: layar yang sudah disetujui (Beranda, Catat transaksi, Masuk, Sinkronisasi, Transaksi, Dompet).

Status: F5 sampai F8 (48 layar) sudah terpasang 23 Desember 2026. F0 sampai F4 (65 layar) sudah terpasang lebih dulu.

## Aturan file utama

1. Kerja di salinan sendiri, di luar folder `figcraft/`. Buat perubahan sebagai skrip yang bisa dijalankan ulang di atas file utama terbaru.
2. Sebelum memasang, cek `figcraft/.sedang-dipasang.txt`. Bila ada, tunggu. Bila tidak ada, buat file itu berisi nama dan jam.
3. Ambil file utama terbaru, jalankan skrip di atasnya, periksa bahwa layar milik desainer lain tidak berubah, simpan cadangan, pasang, lalu hapus penanda.
4. Komponen bersama yang sudah ada (Shell, Action, Form, Sheet, Kosong) jangan diubah. Bila perlu bentuk baru, buat komponen baru dengan awalan kelompok, misalnya `Laporan/`, `Struk/`, `Bersama/`, `Impor/`, `Kekayaan/`, `Tagihan/`.
5. Pratinjau, `design.md`, dan `screens.csv` ditulis ulang saat memasang, hanya bagian sendiri.

## Gaya bersama

- Ikuti Transaksi dan Dompet yang sudah disetujui owner: satu angka utama, satu bar, baris terbuka, satu tombol utama.
- Halaman kosong: gambar kecil per topik (`Kosong/Illustration`), satu kalimat, satu tombol, sama dengan yang sudah terpasang di Transaksi dan Dompet.
- Konfirmasi: panel bawah dengan tombol merah. Hapus akun dan hapus data HP tetap satu halaman penuh.
- Angka laporan mengikuti periode gajian.
