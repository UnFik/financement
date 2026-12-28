# Catatan Eksplorasi Desain — Batch 2 v2 (Rombak Total Desain 06–10)

Tanggal: 21 Desember 2026  
Penyusun: UI/UX Designer 2  
Acuan: `BRIEF.md`, `PRD.md` (Draf 3), `REFERENSI-DESAIN.md`, `PROJECT.md`, `CARA-KERJA.md`, dan keputusan tinjauan Tech Lead (rombak total dari nol agar 5 desain benar-benar terpisah secara arsitektur dan bebas nama kompetitor di UI).

---

## 1. Daftar Berkas & Verifikasi Dimensi

Seluruh berkas berada di `C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\eksplorasi-desain\batch-2\`. Folder `_chrome_tmp` sudah dihapus; `batch-1\` dan `BRIEF.md` tidak disentuh.

| # | Konsep Desain | Berkas HTML | Ukuran HTML | Berkas PNG (`sheets\`) | Dimensi PNG | Ukuran PNG | Audit Nama Kompetitor di UI |
|---|---|---|---:|---|---:|---:|---|
| 06 | **Mint & Gelap Kontras** | `design-06.html` | 67.429 B | `06-mint-gelap-kontras.png` | `2160 × 3180 px` | 761.754 B | **0 kebocoran** |
| 07 | **Nordik Lembut** | `design-07.html` | 57.754 B | `07-nordik-lembut.png` | `2160 × 3180 px` | 719.124 B | **0 kebocoran** |
| 08 | **Midnight Indigo** | `design-08.html` | 58.895 B | `08-midnight-indigo.png` | `2160 × 3180 px` | 1.291.462 B | **0 kebocoran** |
| 09 | **Garis Tegas Neo-Swiss** | `design-09.html` | 50.439 B | `09-garis-tegas-neoswiss.png` | `2160 × 3180 px` | 568.831 B | **0 kebocoran** |
| 10 | **Hangat Bumi & Keluarga** | `design-10.html` | 61.338 B | `10-hangat-bumi-keluarga.png` | `2160 × 3180 px` | 751.243 B | **0 kebocoran** |

---

## 2. Pembeda Arsitektur Nyata Antar 5 Desain (Bukan Reskin)

| # | Desain & Mode | Beranda & Navigasi | Catat & Struk | Anggaran | Tagihan & Kalender | Laporan & Kekayaan |
|---|---|---|---|---|---|---|
| 06 | **Mint & Gelap Kontras** (Hibrida) | Header pinus penuh + kartu saldo mengambang (*overlapping hero*), dompet **baris horizontal lega**, pill `+ Catat` mengambang | Nominal besar di header pinus, **kartu struk tepi bergerigi**, grid 4 ikon kategori bulat berwarna | Ringkasan total di atas + **bar ekstra tebal 26px** dengan label menyatu di bar + mini-bar riwayat 4 bulan | Header gelap + ilustrasi SVG besar, daftar tagihan **linimasa vertikal** ber-badge tanggal kiri | Tab periode gelap, **kurva area + batang halus**, kurva Net Worth 6 bln bertitik (`139,8→148,75 jt`), avatar horizontal |
| 07 | **Nordik Lembut** (Terang) | Kanvas slate terbuka tanpa kotak berat, wawasan alami langsung di atas, **kartu dompet bertumpuk**, nav kapsul mengambang | **Thumbnail struk miring kiri** + rincian kanan, 2 chip bagi kategori lega, keypad pil bulat | **Baris terbuka tanpa 4 kotak**, kapsul Sisa rata kanan + banner atas pindah dana | Ilustrasi Skandinavia pastel, **kalender terbuka tanpa grid kotak**, daftar pemisah tipis | Wawasan alami di bawah judul, **batang pil penuh** 6 bln, kurva Net Worth bergelombang, kartu keanggotaan keluarga |
| 08 | **Midnight Indigo** (Gelap) | Hero **gradien aurora navy**, **dompet asimetris 2+1**, kartu tagihan duotone malam | **Floating dark bottom sheet**, nominal besar tengah, **scanner viewfinder sudut**, keypad tanpa garis | Header rasio **85% terpakai vs 90% waktu**, bar gradasi gelap + **mini spark-bars 4 bln** | Ilustrasi malam duotone (kalender + lonceng), penanda cincin, daftar **indikator tepi kiri** | Sankey navy bercahaya, **kurva + titik bercahaya** (bukan batang), **2 kartu Aset vs Utang** di atas rincian |
| 09 | **Garis Tegas Neo-Swiss** (Terang) | **Editorial Swiss bergaris 1,5px** (tanpa kartu membulat), angka 36px, **tabel dompet Swiss**, nav tab bergaris tegas | **Kalkulator Braun/Rams**, display gelap berbingkai, struk thermal, 2 kolom bagi sejajar, **flush gapless keypad** | Blok peringatan hitam/oranye, **bar persegi + skala penggaris 90%**, tabel kanan tegas | Ilustrasi geometris Bauhaus, blok `3 TAGIHAN` raksasa, **kalender sel persegi**, jadwal tegas | Judul raksasa, batang tajam, **neraca Swiss + garis ganda pemisah** ke blok biru ultramarin Dompet Bersama |
| 10 | **Hangat Bumi & Keluarga** (Terang) | Hero zaitun + ilustrasi sudut rumah/daun, **pemisahan Pribadi (pasir) vs Keluarga (denim + 3 avatar)** paling menonjol | **Pemilih ruang Pribadi vs Belanja Rumah** langsung di atas, kartu struk kertas hangat | **Kartu wawasan & tombol tutup di puncak**, ikon bumi, bar pil penuh + pin hangat | Ilustrasi rumah tangga berlapis, kalender membulat lembut, teks lega ramah semua usia | Judul *Fraunces*, Sankey palet bumi, cerita bulanan, **kartu besar Keluarga** berisi profil 3 anggota & ringkasan hak akses |

---

## 3. Token Palet, Tipografi & Hasil Cek Kontras WCAG 2.2 AA

Semua 25 pasangan warna utama & status yang diukur lewat Python **LULUS WCAG AA (≥ 4,5:1)**:

| Desain | Pasangan Elemen | Teks (FG) | Latar (BG) | Rasio | Status |
|---|---|---|---|---:|---|
| 06 | Teks hero di header pinus | `#FFFFFF` | `#0F2922` | **15,43:1** | LULUS (AAA) |
| 06 | Teks utama di kartu putih | `#111827` | `#FFFFFF` | **17,74:1** | LULUS (AAA) |
| 06 | Teks sekunder di latar | `#4B5563` | `#F3F6F5` | **6,95:1** | LULUS (AA) |
| 06 | Aksen mint gelap di putih | `#0A7350` | `#FFFFFF` | **5,86:1** | LULUS (AA) |
| 06 | Teks putih di bar amber (diperbaiki) | `#FFFFFF` | `#A14B00` | **5,96:1** | LULUS (AA) |
| 06 | Status merah di badge merah | `#C81E1E` | `#FDE8E8` | **4,89:1** | LULUS (AA) |
| 07 | Teks utama di kartu putih | `#1E293B` | `#FFFFFF` | **14,63:1** | LULUS (AAA) |
| 07 | Teks sekunder di latar slate | `#475569` | `#F1F5F9` | **6,92:1** | LULUS (AA) |
| 07 | Fjord gelap di putih | `#22414A` | `#FFFFFF` | **10,92:1** | LULUS (AAA) |
| 07 | Moss gelap di moss bg | `#36541D` | `#EBF4E3` | **7,61:1** | LULUS (AAA) |
| 07 | Plum gelap di plum bg | `#5B1E91` | `#F3E8FF` | **8,73:1** | LULUS (AAA) |
| 08 | Teks utama di latar navy | `#F1F5F9` | `#0B1020` | **17,28:1** | LULUS (AAA) |
| 08 | Teks utama di kartu navy | `#F1F5F9` | `#131B31` | **15,60:1** | LULUS (AAA) |
| 08 | Teks sekunder di kartu navy | `#94A3B8` | `#131B31` | **6,67:1** | LULUS (AA) |
| 08 | Aksen teal di kartu navy | `#2DD4BF` | `#131B31` | **9,18:1** | LULUS (AAA) |
| 08 | Status rose di kartu navy | `#FB7185` | `#131B31` | **6,35:1** | LULUS (AA) |
| 09 | Teks utama di putih | `#18181B` | `#FFFFFF` | **17,72:1** | LULUS (AAA) |
| 09 | Teks sekunder di zinc | `#52525B` | `#F4F4F5` | **7,03:1** | LULUS (AAA) |
| 09 | Putih di biru ultramarin | `#FFFFFF` | `#1D4ED8` | **6,70:1** | LULUS (AA) |
| 09 | Putih di oranye vermilion | `#FFFFFF` | `#C2410C` | **5,18:1** | LULUS (AA) |
| 10 | Teks utama di cream | `#2A2520` | `#FBF7F2` | **14,23:1** | LULUS (AAA) |
| 10 | Putih di hero zaitun | `#FFFFFF` | `#3D5A45` | **7,65:1** | LULUS (AAA) |
| 10 | Putih di kartu keluarga denim | `#FFFFFF` | `#3B5B78` | **7,11:1** | LULUS (AAA) |
| 10 | Terakota gelap di terra bg | `#933C1E` | `#FCECE6` | **6,29:1** | LULUS (AA) |
| 10 | Denim gelap di denim bg | `#274057` | `#E6EFF7` | **9,22:1** | LULUS (AAA) |

---

## 4. Perbaikan Selama Inspeksi v2

1. **Audit bebas nama kompetitor otomatis:** seluruh 30 layar (`6 layar × 5 desain`) diaudit dengan skrip regex Python terhadap 11 nama kompetitor (`Spendee`, `Cashew`, `YNAB`, `Monarch`, `Rocket Money`, `Monveo`, `Money Lover`, `Money+`, `Wallet`, `Copilot`, `Bara`) → hasil **`0 kebocoran`**.
2. **Kontras bar peringatan Desain 06:** saat audit WCAG pertama, teks putih di atas `#C26705` terukur `4,01:1`; dipergelap ke `#A14B00` sehingga naik ke **`5,96:1`** (lulus AA).
3. **Kerapian label slot Layar 4:** judul slot pada Desain 07, 08, dan 10 diringkas agar sejajar 1 baris tanpa terbungkus.

---

## 5. Hal yang Belum Dicek

- Perilaku tata letak saat ukuran font sistem diperbesar hingga **200%** (WCAG 1.4.4 / PRD AKSES-3).
- Uji keterbacaan, kontras layar OLED/LCD, dan area sentuh minimal 44–48pt langsung di **HP Android dan iPhone nyata**.
- Pengujian urutan fokus dan pembacaan nominal oleh **pembaca layar** (TalkBack / VoiceOver — PRD AKSES-5).
- Tampilan fallback tipografi lokal jika berkas dibuka **100% offline** tanpa cache Google Fonts.
