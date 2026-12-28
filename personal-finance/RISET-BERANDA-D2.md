# Riset Beranda dan lima usulan

Status: usulan, menunggu pilihan pemilik. File desain utama tidak diubah.
File: `beranda-lima-usulan-d2.figcraft` (terang, digulir penuh, gelap).

## Temuan di Beranda sekarang
- Sekitar sepertiga layar kosong.
- Yang tampil hanya Internet (25 Des), padahal Listrik sudah terlambat (19 Des, Rp 485.000).

## Pola dari aplikasi lain
| Aplikasi | Isi Beranda yang relevan | Cara diperiksa |
|---|---|---|
| [Copilot Money](https://help.copilot.money/en/articles/6045480-dashboard-tab-overview) | Grafik belanja terhadap laju ideal, anggaran, tagihan rutin berikutnya, perbandingan bulan lalu | Halaman bantuan dibaca |
| Rocket Money ([ulasan](https://www.thepennyhoarder.com/budgeting/rocket-money-review/), [widget](https://help.rocketmoney.com/en/articles/9217610-rocket-money-widgets)) | Rekening, tagihan mendatang, transaksi terakhir, sisa aman | Halaman dibaca |
| [PocketGuard](https://www.thepennyhoarder.com/budgeting/pocketguard-review/) | Satu angka sisa setelah tagihan dan target | Ulasan dibaca |
| [Monarch](https://help.monarch.com/hc/en-us/articles/360058127551-Customize-Your-Dashboard) | Kartu yang bisa disusun ulang | Hanya cuplikan pencarian, halaman tidak terbuka |
| [Monzo](https://mobbin.com/explore/screens/95379e3b-48a0-452a-9a93-3d4af702ac39) | Saldo, sisa uang dan sisa hari, transaksi per hari | Tangkapan layar dilihat |
| [N26](https://mobbin.com/explore/screens/3e730b86-bbd9-4d74-a35b-40a07c3a4163) | Saldo besar, satu peringatan, transaksi terakhir | Tangkapan layar dilihat |

Panduan pendukung: [NN/g, progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) dan [ScreensDesign, 14 dashboard anggaran](https://screensdesign.com/articles/budget-app-dashboard-design/).

## Usulan
- **A Ringkasan lengkap:** saldo, arus bulan ini, anggaran, tagihan, catatan terakhir.
- **B Laju belanja:** grafik pengeluaran terhadap periode lalu dan batas anggaran. Tagihan baru terlihat setelah digulir.
- **C Bisa dipakai:** satu angka sisa, Rp 992.000 - Rp 485.000 = Rp 507.000. Angka ini belum ada di PRD, jadi perlu keputusan. Anggapan: tagihan Listrik belum masuk ke anggaran.
- **D Agenda:** tujuh hari, yang perlu ditindak, hari ini, lalu yang akan datang.
- **E Petak ringkas:** isi per dompet dan kartu ringkasan.

Rekomendasi: A. Memenuhi UMUM-1 tanpa menggulir dan tanpa aturan hitung baru.

## Batas pemeriksaan
- Semua angka adalah data contoh. Bentuk garis harian di B, Makan siang, dan Kereta dibuat untuk ilustrasi.
- Pemeriksaan aksesibilitas otomatis tanpa temuan. Mode gelap diperiksa dengan mata.
- Belum diuji dengan pengguna, di ponsel, atau dengan huruf besar.
- Ikon Wi-Fi tidak terlihat di mode gelap pada komponen status bar utama. Diperbaiki di file usulan saja.
