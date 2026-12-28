# Catatan Batch 1 (Revisi Total) — Eksplorasi Desain Personal Finance (Desain 01–05)

Tanggal: 21 Desember 2026  
Pelaksana: UI/UX Designer  
Folder: `C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\eksplorasi-desain\batch-1\`

---

## 1. Perbaikan Utama dari Iterasi Sebelumnya

Iterasi pertama ditolak karena kelima desain memakai struktur HTML yang sama (sekadar ganti warna/huruf) dan terlalu banyak kotak berlapis. Pada revisi ini, **setiap desain dibangun dari nol dengan arsitektur tata letak, pola kartu, navigasi, dan bahasa visual yang benar-benar terpisah** mengikuti praktik terbaik referensi:

- **01 Tenang Nusantara**: kanvas editorial terbuka tanpa kotak berlapis, judul & nominal *Fraunces*, dek dompet horizontal berwarna (hijau zamrud / sage / pasir), bar anggaran Cashew tebal dengan label mengambang `Hari ini · 90%`, grafik riwayat mini 4 kolom, serta bilah navigasi bawah kapsul melayang.
- **02 Obsidiana Bersih**: mode gelap arang OLED ala Monveo + Copilot (`#0C0E12` / `#151921`) tanpa garis tepi kasar, ikon gradien 3D lembut, daftar dompet vertikal ramping, layar Catat bergaya *modal sheet*, angka monospace `JetBrains Mono`, dan grafik Net Worth + Sankey bercahaya terkendali.
- **03 Ilustrasi Ceria**: header melengkung penuh warna Biru Royal & Koral ala Rocket Money dengan kartu arus kas menumpuk, dompet pastel warna-warni, ilustrasi flat ceria, keypad taktil ala Money+, dan kartu wawasan ramah ala Spendee.
- **04 Bento Terstruktur**: grid modular Bento 2 kolom asimetris, kartu dompet berstrip warna atas tegas (ungu khusus Dompet Bersama), kapsul sisa uang rata kanan ala YNAB pada layar Anggaran, blok KPI 2 kolom di Tagihan, serta strip 3 KPI di Laporan & Kekayaan.
- **05 Kertas Saku**: buku catatan *Kakeibo* terbuka tanpa bayangan atau kotak berat, dipisahkan garis tipis & garis ganda, tipografi `Instrument Serif`, stempel status merah bata (`Melebihi`, `Terlambat`), kalender dinding minimalis, dan neraca aset/utang bergaris buku kas.

---

## 2. Daftar Berkas & Verifikasi Ukuran

Semua 5 lembar dirender berurutan memakai Chrome headless (`--force-device-scale-factor=1.5`, `--window-size=1440,2120`) dan diverifikasi dimensinya **`2160 × 3180 px`** dengan Python Pillow. Folder `_chrome_tmp` sudah dihapus.

| # | Nama Desain | Berkas HTML | Ukuran HTML | Berkas PNG | Dimensi Piksel | Ukuran PNG |
|---|---|---|---:|---|---:|---:|
| 01 | **Tenang Nusantara** | `design-01.html` | 59.022 B | `sheets\01-tenang-nusantara.png` | `2160 × 3180` | 758.452 B |
| 02 | **Obsidiana Bersih** | `design-02.html` | 50.573 B | `sheets\02-obsidiana-bersih.png` | `2160 × 3180` | 845.741 B |
| 03 | **Ilustrasi Ceria** | `design-03.html` | 50.095 B | `sheets\03-ilustrasi-ceria.png` | `2160 × 3180` | 818.544 B |
| 04 | **Bento Terstruktur** | `design-04.html` | 45.984 B | `sheets\04-bento-terstruktur.png` | `2160 × 3180` | 643.828 B |
| 05 | **Kertas Saku** | `design-05.html` | 43.089 B | `sheets\05-kertas-saku.png` | `2160 × 3180` | 588.534 B |

---

## 3. Token Palet, Tipografi, & Cek Kontras WCAG AA (>= 4,50:1)

Seluruh pasangan warna utama, sekunder, aksen, peringatan, header berwarna, dan Dompet Bersama pada ke-5 desain **LULUS WCAG AA**:

| # | Desain | Palet Utama | Tipografi | Rentang Rasio Kontras WCAG AA |
|---|---|---|---|---|
| 01 | **Tenang Nusantara** | `#FAF8F4`, `#FFFFFF`, `#18201D`, `#0F6B54`, `#C95D3A` (`#A64121` teks), `#2D4963` (bersama) | `Fraunces`/`Georgia` + `Plus Jakarta Sans` | `6,18:1` s.d. `15,67:1` (Lulus AA) |
| 02 | **Obsidiana Bersih** | `#0C0E12`, `#151921`, `#4EA8DE` (`#6CC0F2` teks), `#38D39F`, `#F4A261`, `#A78BFA` (bersama) | `Inter` + `JetBrains Mono` | `6,87:1` s.d. `17,63:1` (Lulus AA) |
| 03 | **Ilustrasi Ceria** | `#F7F9FC`, `#FFFFFF`, `#2451F2`, `#C83225` (header koral), `#FF6B5B`, `#F5B700`, `#6D28D9` (bersama) | `Plus Jakarta Sans` | `5,15:1` s.d. `16,82:1` (Lulus AA) |
| 04 | **Bento Terstruktur** | `#F1F5F9`, `#FFFFFF`, `#0F172A`, `#0284C7` (`#0369A1` teks), `#0D9488`, `#6D28D9` (bersama) | `Inter` | `4,86:1` s.d. `16,30:1` (Lulus AA) |
| 05 | **Kertas Saku** | `#F8F8F5`, `#E2E1D9`, `#141413`, `#264673` (`#1F3B63` teks), `#B83B2A` (`#9C2F20` teks), `#493B66` | `Instrument Serif`/`Georgia` + `Inter` | `6,43:1` s.d. `17,32:1` (Lulus AA) |

---

## 4. Pemetaan Referensi & Verifikasi Visual

- **Rocket Money**: header berwarna melengkung, ilustrasi tagihan, ringkasan `"7 Hari ke Depan · 3 tagihan · Rp 1.895.000"`, dan kalender Desember 2026 akurat (1 Des Selasa, 21 Des Senin).
- **Money Lover**: kartu pratinjau Foto Struk (`Pasar Segar Mart · Rp 100.000`) dengan catatan privasi hapus otomatis di server, garis rata-rata 3 bulan `Rp 8,65 jt` pada tren 6 bulan, serta `tabular-nums` agar nominal jutaan tetap satu baris rapi.
- **Cashew**: bar anggaran tebal dengan garis vertikal penanda `"Hari ini · 90%"` dan jatah belanja per hari.
- **YNAB**: kapsul sisa uang berwarna di sisi kanan (terutama menonjol di Desain 04), tombol `"Tutup dari Hiburan"` pada anggaran jebol, dan daftar anggota keluarga beserta peran (`Budi · Pemilik`, `Sari · Pencatat`, `Ibu · Pembaca`).
- **Spendee**: riwayat 4 periode `Makan & Minum` (`Sep 2,35 jt – Des 2,68 jt`) dan wawasan bahasa sehari-hari.
- **Wallet**: kartu pembeda per dompet dan judul laporan berupa pertanyaan `"Ke mana uang saya pergi?"`.
- **Monarch**: diagram aliran uang Sankey SVG lengkap dengan angka, grafik kekayaan bersih pribadi `Rp 148.750.000`, dan pemisahan tegas `Dompet Bersama (Tidak masuk kekayaan pribadi)`.
- **Monveo**: space switcher `Ruang Pribadi ▾`, ikon mata sembunyikan saldo, pintu `+` serbaguna, dan arah visual gelap elegan pada Desain 02.
- **Money+**: keypad nominal taktil + tombol Simpan ergonomis pada Layar 2.
- **Temuan perbaikan QA**: pada Desain 03, kontras header koral `#D93E30` (`4,49:1`) digelapkan ke `#C83225` (`5,30:1`), label `"Hari ini · 90%"` yang sempat terlipat diberi `white-space: nowrap`, dan teks wawasan dibersihkan dari nama rujukan.

---

## 5. Bagian yang Belum Dicek

- Uji perbesaran huruf 200% (*Dynamic Type* / aksesibilitas ukuran font sistem).
- Uji langsung di layar fisik ponsel Android dan iPhone.
- Simulasi pembaca layar (*TalkBack* / *VoiceOver*) dan urutan fokus.
- Uji tampilan 100% offline tanpa Google Fonts (fallback lokal `Georgia`, `Segoe UI`, `Consolas` sudah dipasang namun render dijalankan dengan Google Fonts aktif).
