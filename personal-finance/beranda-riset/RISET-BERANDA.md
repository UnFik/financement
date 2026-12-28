# Riset dan 5 usulan Beranda (UI/UX Designer)

Status: opsi D dipilih pemilik dan sudah terpasang di file utama pada 22 Desember 2026. Lihat [hasilnya](beranda-d-terpasang.png). Semua angka adalah data contoh.

## Yang kurang di Beranda sekarang
Saldo, masuk, keluar, satu anggaran dan satu tagihan sudah ada. Yang belum terjawab: sisa yang boleh dibelanjakan, letak uang per dompet, catatan terakhir, dan perbandingan dengan periode lalu. Tagihan Listrik yang terlambat di halaman Tagihan juga tidak muncul di Beranda.

## Temuan
| Aplikasi | Pola yang terlihat | Dipakai di |
|---|---|---|
| [Copilot](https://help.copilot.money/en/articles/6045480-dashboard-tab-overview) | Sisa belanja, perlu ditinjau, anggaran, tagihan, selisih bulan ini | B, D, E |
| [Money Lover](https://apps.apple.com/us/app/money-lover-money-manager/id486312413) | Saldo dengan ikon mata, lalu daftar dompet | A |
| [Cashew](https://apps.apple.com/us/app/cashew-expense-budget-tracker/id6463662930) | Penanda hari ini dan jatah belanja harian | B |
| [Rocket Money](https://apps.apple.com/us/app/rocket-money-bills-budgets/id1130616675) | Total tagihan 7 hari dan kalender (halaman tagihan, bukan beranda) | C |
| [Spendee](https://apps.apple.com/us/app/spendee-budget-expenses/id635861140) | Arus uang bulanan, transaksi per hari | D, E |
| [Wallet](https://apps.apple.com/us/app/wallet-daily-budget-profit/id1032467659) | Akun di atas, lalu pengeluaran per kategori | A, D |
| [Money Manager](https://apps.apple.com/us/app/money-manager-expense-budget/id560481810) | Masuk, keluar, lalu daftar transaksi harian | E |

Prinsip urutan: [NN/g, progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/), yang terpenting dulu, rincian di halaman lain.

Batas riset: dilihat dari gambar App Store dan halaman bantuan, aplikasinya tidak dicoba langsung. Halaman bantuan Monarch dan PocketGuard tidak bisa dibuka.

## Rumus data contoh
- Sisa anggaran 6.500.000 − 5.508.000 = 992.000. Dibagi 4 hari (21 sampai 24 Des) = 248.000 per hari.
- Tagihan sampai 27 Des: Listrik 485.000 + Internet 350.000 = 835.000. Saldo setelahnya 27.565.000.
- Selisih 8.500.000 − 5.508.000 = 2.992.000. Pembanding 5.200.000 pada tanggal yang sama periode lalu.

## Belum ada di UMUM-1
Dari daftar ini, opsi D memakai kategori terbesar dan tombol sembunyikan nominal. Aturannya masih perlu ditulis di PRD.

Jatah per hari, saldo setelah tagihan, tombol sembunyikan nominal, ringkasan dompet, transaksi terakhir, kategori terbesar.

## Sebelum masuk file utama
Komponen usulan memakai warna dan gaya teks Hening, tetapi posisinya masih tetap. Tata letak otomatis, teks 200%, nominal sangat panjang, keadaan kosong dan tautan prototype dikerjakan untuk opsi terpilih saja.
