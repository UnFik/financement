# Brief Eksplorasi Desain — 10 Konsep × 6 Halaman Sample (App Personal Finance)

Tanggal: 21 Desember 2026
Status: Eksplorasi arah visual untuk dipilih owner (belum dikunci ke FigCraft / design system)
Dokumen rujukan utama:
- `C:\Users\acer\OpenBot\Shared\software-factory\PROJECT.md`
- `C:\Users\acer\OpenBot\Shared\software-factory\CARA-KERJA.md`
- `C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\PRD.md` (Draf 3)
- `C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\REFERENSI-DESAIN.md`

---

## 1. Konteks & Batas Proyek (Wajib Dipatuhi)

- Tahap ini hanya **eksplorasi arah visual (10 konsep × 6 layar ponsel = 60 layar)** untuk ditinjau dan dipilih owner sebelum mengunci 1 design system dan membuat file utama FigCraft.
- **Dilarang** membuat repo kode, menulis kode aplikasi, atau menyentuh `C:\Users\acer\Projects\personal-finance` maupun folder proyek finance lama di `C:\Users\acer\Documents\Fikri\...`.
- **Dilarang keras** membawa merek, nama, maskot, logo, palet, tipografi, atau gaya wellness (**Bara**).
- **Bahasa antarmuka**: 100% Bahasa Indonesia yang ramah, alami, dan bebas istilah akuntansi rumit (sesuai PRD usulan P-4).
- **Data contoh fiktif saja**: tidak boleh memakai data keuangan nyata, nomor rekening asli, atau nama bank komersial tertentu. Gunakan nama generik: `Rekening Utama`, `Dompet Digital`, `Tunai`, `Kartu Kredit`, `Belanja Rumah`.
- **Batas lingkup PRD draf 3**: dilarang menampilkan fitur di luar lingkup (tidak ada tombol sambung bank otomatis, tidak ada input suara/AI, tidak ada jual-beli saham atau harga pasar langsung, tidak ada iklan atau penawaran pinjaman).
- **Pembagian folder wajib ketat**:
  - `UI/UX Designer` menulis **hanya** di `C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\eksplorasi-desain\batch-1\`
  - `UI/UX Designer 2` menulis **hanya** di `C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\eksplorasi-desain\batch-2\`
  - Jangan saling menyentuh folder batch rekan atau mengubah `BRIEF.md`.

---

## 2. Pemetaan Referensi Visual Owner

Semua rujukan ini **hanya untuk referensi internal**, dilarang menyalin tangkapan layar mentah, ikon, atau aset merek pihak ketiga.

| App Rujukan | Elemen yang Diadopsi | Lampiran Channel (`attachmentId`) |
|---|---|---|
| **Rocket Money** | Gaya ilustrasi bersih & ramah, kalender tagihan, ringkasan "7 hari ke depan", kartu ringkasan | `77793202-7559-4799-a610-9c5092ef2b9d` (`10-rocket-money.png`) |
| **Money Lover** | Foto struk, perbandingan rata-rata 3 bulan, nominal jutaan (Rupiah) tetap terbaca rapi | `2d7da152-a0fd-417f-9432-01a2ea0749be` (`03-money-lover.png`) |
| **Cashew** | Bar anggaran dengan penanda vertikal "Hari ini" dan jatah belanja per hari | `f993185f-9c5a-4995-a8ea-f88ac5e0c5c9` (`02-cashew.png`) |
| **Wallet** | Kartu per dompet, judul laporan berupa pertanyaan ("Ke mana uang saya pergi?") | `68697ed2-7c11-4ce4-b557-886dae9d9e5a` (`04-wallet.png`) |
| **YNAB** | Fokus sisa uang per kategori, alur menutup anggaran jebol, daftar anggota keluarga & peran | `9cb67358-bbff-424d-8d20-88b2d5c69c12` (`07-ynab.png`) |
| **Spendee** | Detail anggaran dengan riwayat periode lalu, wawasan kalimat sehari-hari | `51a14714-d839-4785-aed7-64f04444d247` (`05-spendee.png`) |
| **Monarch** | Total kekayaan bersih, diagram aliran uang (Sankey), penanda milik bersama atau pribadi | `4fce15b4-a296-40ac-a455-a7e8e7e9e068` (`08-monarch.png`) |
| **Monveo** | Space switcher kiri atas, tombol sembunyikan saldo (ikon mata), pintu `+` serbaguna, mode gelap rapi | `0d955eec-f7ba-4c93-baa6-1facc144c6e3` (`11-monveo.png`) |
| **Money+** *(pelengkap catat cepat)* | Pemilihan kategori + keypad nominal ergonomis dalam satu layar | `6ed4f413-df17-42f0-9085-d0ca34bb3e0a` (`06-money-plus.png`) |

`UI/UX Designer` dapat membaca berkas lokal di `C:\Users\acer\OpenBot\Agents\agent-84c35a29-dcbf-4b00-b287-91409e0fb492\ref-finance-pages\`.
`UI/UX Designer 2` dapat mengambil berkas rujukan lewat `channel_history` dengan `attachmentId` di atas.

---

## 3. Dataset Contoh Terpadu (Wajib Sama & Akurat Matematika)

Semua 10 desain wajib memakai angka contoh yang sama agar perbandingan adil dan sesuai aturan PRD (`UANG-1..7`, `KAY-1..6`, `ANG-1..4`, `LAP-1..5`, `KEL-14`, `R-1..R-4`).

### Tanggal & Kalender Asli Desember 2026
- **Hari aktif**: Senin, **21 Desember 2026**
- **Periode gajian pribadi (R-2 / TGL-5)**: `25 Nov – 24 Des 2026` (hari ke-27 dari 30 → garis penanda "Hari ini" pada bar anggaran berada di **90%** lebar bar).
- **Hari pada Desember 2026** (minggu dimulai Senin):
  - `1 Des` = Selasa
  - `12 Des` = Sabtu
  - `19 Des` = Sabtu
  - `21 Des` = **Senin (Hari ini)**
  - `23 Des` = Rabu
  - `25 Des` = Jumat
  - `31 Des` = Kamis

### Dompet Pribadi (Total = `Rp 28.400.000`)
- `Rekening Utama`: `Rp 24.800.000`
- `Dompet Digital`: `Rp 2.150.000`
- `Tunai`: `Rp 1.450.000`
- *(Catatan KAY-2: `Rp 8.500.000` disisihkan untuk Dana Darurat di dalam Rekening Utama, tidak dihitung ganda.)*

### Dompet Bersama — TERPISAH dari Saldo & Kekayaan Pribadi (KEL-14)
- `Belanja Rumah` (badge `Milik Bersama`): `Rp 4.850.000`
- Anggota & peran: `Budi (Pemilik)`, `Sari (Pencatat)`, `Ibu (Pembaca)`

### Ringkasan Arus Kas Periode `25 Nov – 24 Des 2026` (Pribadi)
- Uang Masuk: `Rp 14.250.000` (`Gaji Rp 12.500.000` + `Tambahan Rp 1.750.000`)
- Uang Keluar: `Rp 9.400.000`
  - `Kebutuhan & Makan`: `Rp 5.400.000`
  - `Tagihan & Cicilan`: `Rp 2.150.000`
  - `Gaya Hidup`: `Rp 1.850.000`
  - *(Cek: `5.400.000 + 2.150.000 + 1.850.000 = 9.400.000`)*
- Selisih (Tersimpan): `+Rp 4.850.000` *(Cek: `14.250.000 - 9.400.000 = 4.850.000`)*
- Rata-rata keluar 3 bulan lalu: `Rp 8.650.000` → selisih `+Rp 750.000` (`+8,7%` dibanding rata-rata 3 bln)
- Rentang perbandingan adil (LAP-4): `25 Nov – 21 Des vs 25 Okt – 21 Nov`

### Anggaran Bulanan (Layar 3)
| Kategori | Batas | Terpakai | Sisa / Lebih | % | Status Non-Warna | Jatah Harian (4 hari tersisa) |
|---|---:|---:|---:|---:|---|---|
| Makan & Minum | Rp 2.500.000 | Rp 2.680.000 | Melebihi Rp 180.000 | 107% | Ikon peringatan `!` + label `Melebihi` + pola arsir diagonal + tombol `"Tutup dari Hiburan"` | Rp 0/hari |
| Belanja Harian | Rp 1.800.000 | Rp 1.548.000 | Sisa Rp 252.000 | 86% | Ikon `!` + label `Hampir habis` | Rp 63.000/hari |
| Transportasi | Rp 1.200.000 | Rp 860.000 | Sisa Rp 340.000 | 72% | Ikon centang `✓` + label `Aman` | Rp 85.000/hari |
| Hiburan | Rp 1.000.000 | Rp 420.000 | Sisa Rp 580.000 | 42% | Ikon centang `✓` + label `Aman` | Rp 145.000/hari |

- Riwayat 4 periode `Makan & Minum` (ala Spendee): `Sep Rp 2,35 jt · Okt Rp 2,42 jt · Nov Rp 2,48 jt · Des Rp 2,68 jt`
- Contoh wawasan kalimat sehari-hari (Spendee): `"Makan & Minum melewati batas Rp 180.000. Kamu masih punya sisa Rp 580.000 di Hiburan untuk menutupnya."`

### Tagihan & Transaksi Berulang (Layar 4)
- Ringkasan `7 Hari ke Depan` (termasuk tunggakan): **`3 tagihan · Rp 1.895.000`** *(Cek: `485.000 + 360.000 + 1.050.000 = 1.895.000`)*
- `Listrik Rumah`: `19 Des` · `Rp 485.000` · Status `Terlambat 2 hari` (ikon `!`, tombol `Sudah dibayar`)
- `Internet Rumah`: `23 Des` · `Rp 360.000` · Status `2 hari lagi` (ikon jam, tombol `Sudah dibayar`)
- `Cicilan Motor (7/12)`: `25 Des` · `Rp 1.050.000` · Status `4 hari lagi` (ikon jam)
- `Langganan Musik`: `12 Des` · `Rp 55.000` · Status `Lunas ✓`
- `Gaji Bulanan (Berulang · R-1)`: `25 Des` · `+Rp 12.500.000` · Status `Menunggu konfirmasi` (saldo belum bertambah sebelum dikonfirmasi)

### Catat Cepat & Foto Struk (Layar 2)
- Pilihan mode: `Catat Manual` | `Foto Struk` (aktif/terlihat jelas).
- Draf hasil baca struk: `Pasar Segar Mart · 21 Des 2026 · Rp 100.000` (ikon `?` tanda `"Periksa dulu sebelum simpan"` + catatan `"Struk dibaca di server & dihapus otomatis"`).
- Bagi kategori (R-4): `Makan & Minum Rp 70.000` + `Belanja Harian Rp 30.000` (`Total cocok · Sisa Rp 0`).
- Transaksi Favorit (R-3): `Kopi Rp 18.000`, `Bensin Rp 50.000`, `Makan Siang Rp 35.000`.
- Chip tanggal & jadwal: `Hari ini` | `Pilih Tanggal` | `Berulang`.

### Total Kekayaan Bersih Pribadi & Dompet Bersama (Layar 6)
- **Total Kekayaan Bersih Pribadi**: **`Rp 148.750.000`** (`+6,4%` 6 bln, ikon mata sembunyikan saldo)
  - Dompet Pribadi: `+Rp 28.400.000` (sub-label: `Rp 8.500.000 disisihkan Dana Darurat, tidak dihitung ganda`)
  - Investasi (diisi manual): `+Rp 132.000.000` (label: `Diperbarui 15 Des 2026`)
  - Utang & Kartu Kredit: `-Rp 11.650.000` (`Cicilan Motor Rp 9.000.000` + `Kartu Kredit Rp 2.650.000`)
  - *(Cek: `28.400.000 + 132.000.000 - 11.650.000 = 148.750.000`)*
- **Seksi terpisah jelas `Dompet Bersama (Tidak masuk kekayaan pribadi)`**:
  - Kartu `Belanja Rumah · Rp 4.850.000`
  - Daftar anggota & peran: `Budi · Pemilik`, `Sari · Pencatat`, `Ibu · Pembaca`
  - Tombol `"Undang Anggota"` + catatan `"Dompet pribadi masing-masing tetap tersembunyi"`

---

## 4. Spesifikasi 6 Halaman Sample Wajib (per Desain)

1. **Layar 1 · Beranda & Dompet**: Space switcher kiri atas (`Ruang Pribadi ▾`), ikon mata sembunyikan saldo, total saldo pribadi `Rp 28.400.000`, status sync offline-first (`Tersinkron · 2 mnt lalu`), ringkasan masuk/keluar/selisih periode gajian, kartu per dompet (Wallet) + kartu terpisah berlabel `Bersama`, kartu ringkasan Tagihan `7 Hari ke Depan` dengan ilustrasi ramah (Rocket Money), cuplikan peringatan anggaran non-warna, tombol `+` serbaguna (plus bottom nav 5 menu bersih).
2. **Layar 2 · Catat Cepat & Foto Struk**: Tab/pilihan `Catat Manual` & `Foto Struk`, kartu pratinjau hasil baca struk (`Pasar Segar Mart · Rp 100.000`) dengan peringatan periksa & privasi, baris chip Favorit (`Kopi`, `Bensin`, `Makan Siang`), panel Bagi ke Beberapa Kategori (`Rp 70.000 + Rp 30.000`), chip `Hari ini | Pilih Tanggal | Berulang`, keypad nominal ergonomis / tombol Simpan.
3. **Layar 3 · Anggaran Bulanan**: Periode `25 Nov – 24 Des`, bar anggaran Cashew dengan garis vertikal penanda `"Hari ini (21 Des)"` di 90% dan info jatah harian, fokus sisa uang ala YNAB, kartu/tombol menutup anggaran jebol (`"Tutup Rp 180.000 dari Hiburan"`), penanda non-warna (ikon + teks + pola arsir pada bar melebihi batas), riwayat 4 periode + wawasan kalimat sehari-hari ala Spendee.
4. **Layar 4 · Kalender Tagihan & Langganan**: Ilustrasi header gaya Rocket Money (disesuaikan gaya desain masing-masing), kartu ringkasan `"7 Hari ke Depan · 3 tagihan · Rp 1.895.000"`, grid kalender Desember 2026 akurat (1 Des Selasa, 21 Des Senin aktif) dengan penanda non-warna (titik/ikon/bentuk berbeda untuk terlambat, jatuh tempo, lunas, gaji), daftar tagihan & gaji berulang `Menunggu konfirmasi` + tombol `"Sudah dibayar"`.
5. **Layar 5 · Laporan & Aliran Uang**: Judul berbentuk pertanyaan ala Wallet (`"Ke mana uang saya pergi?"`), diagram aliran uang SVG bergaya Monarch (Sankey halus Uang Masuk → Pos Keluar & Tersimpan lengkap dengan label nominal sesuai AKSES-7), grafik tren 6 bulan dengan garis rata-rata 3 bulan ala Money Lover (`Rp 8.650.000`), rentang perbandingan jelas (`25 Nov – 21 Des vs 25 Okt – 21 Nov`), kartu wawasan bahasa sehari-hari ala Spendee.
6. **Layar 6 · Kekayaan & Dompet Bersama**: Total Kekayaan Bersih Pribadi (`Rp 148.750.000`, badge `+6,4%`, ikon mata) + grafik garis Net Worth bersih ala Monarch/Monveo, rincian Aset vs Utang (termasuk tanggal pembaruan investasi & info dana disisihkan tidak dihitung ganda), seksi terpisah dengan batas visual jelas `Dompet Bersama (Tidak masuk kekayaan pribadi)`, daftar anggota keluarga & peran ala YNAB, tombol `"Undang Anggota"`.

---

## 5. Daftar 10 Konsep Desain (5 + 5 Tanpa Tumpang Tindih)

### Batch 1 — `UI/UX Designer` (Folder: `batch-1\`)
| # | Nama & File PNG | Karakter | Palet Utama | Tipografi | Ciri Khas |
|---|---|---|---|---|---|
| 01 | **Tenang Nusantara** (`01-tenang-nusantara.png`) | Warm Editorial Light | `#FAF8F4`, `#FFFFFF`, `#18201D`, `#0F6B54`, `#C95D3A` | `Fraunces`/`Georgia` + `Plus Jakarta Sans` | Judul pertanyaan editorial hangat, ilustrasi garis halus + bidang pastel hangat, radius 20px |
| 02 | **Obsidiana Bersih** (`02-obsidiana-bersih.png`) | Refined Dark (Monveo + Copilot) | `#0E1116`, `#161B22`, `#1F2630`, `#4EA8DE`, `#38D39F`, `#F4A261` | `Inter` + `JetBrains Mono` | Arang lembut, ikon gradien halus, sudut 24px, subtle glow terkendali |
| 03 | **Ilustrasi Ceria** (`03-ilustrasi-ceria.png`) | Friendly Illustrated Light (Rocket Money + Spendee) | `#F7F9FC`, `#FFFFFF`, `#2D5BFF`, `#FF6B5B`, `#F5B700` | `Plus Jakarta Sans` bulat ramah | Ilustrasi flat modern menonjol di Beranda & Tagihan, pil kategori pastel kontras tinggi |
| 04 | **Bento Terstruktur** (`04-bento-terstruktur.png`) | Crisp Modular Grid (Monarch + Wallet) | `#F3F5F8`, `#FFFFFF`, `#1E293B`, `#0284C7`, `#6D28D9` (bersama) | `Inter` / `Plus Jakarta Sans` | Grid Bento 2 kolom rapi, garis 1px presisi, radius 16px, diagram data sangat tajam |
| 05 | **Kertas Saku** (`05-kertas-saku.png`) | Japanese Minimal Craft (*Kakeibo* modern) | `#F8F8F6`, `#E2E2DC`, `#141413`, `#264673`, `#B83B2A` | `Instrument Serif`/`Georgia` + `Inter` | Ruang putih lega, line-art tinta minimalis, kartu datar radius 12px tanpa bayangan berat |

### Batch 2 — `UI/UX Designer 2` (Folder: `batch-2\`)
| # | Nama & File PNG | Karakter | Palet Utama | Tipografi | Ciri Khas |
|---|---|---|---|---|---|
| 06 | **Mint & Gelap Kontras** (`06-mint-gelap-kontras.png`) | High-Contrast Hybrid (Cashew + Money Lover) | `#0F2922` (header), `#F4F7F6` (badan), `#0E9F6E`, `#D97706`, `#C81E1E` | `Plus Jakarta Sans` | Header gelap hijau pinus + kartu ringkasan menumpuk (*overlapping hero*), bar anggaran tebal |
| 07 | **Nordik Lembut** (`07-nordik-lembut.png`) | Soft Pastel Slate Light (YNAB + Spendee) | `#F1F5F9`, `#FFFFFF`, `#335C67`, `#4F772D`, `#7B2CBF` (bersama), `#C85A17` | `DM Sans` / `Plus Jakarta Sans` | Ritme lega, kapsul sisa uang YNAB menonjol di kanan, radius 22px |
| 08 | **Midnight Indigo** (`08-midnight-indigo.png`) | Deep Navy Dark (Monarch Dark + Rocket Money) | `#0B1020`, `#131B31`, `#1B2642`, `#818CF8`, `#2DD4BF`, `#FB7185` | `Space Grotesk` + `Inter` | Ilustrasi duotone bercahaya, diagram Sankey terang bersih di latar biru malam |
| 09 | **Garis Tegas Neo-Swiss** (`09-garis-tegas-neoswiss.png`) | Bold Typographic Clarity Light | `#FFFFFF`, `#F4F4F5`, `#18181B`, `#1D4ED8`, `#C2410C` | `Space Grotesk` / `Inter` | Kontras tinggi (mendekati AAA), angka raksasa, border tegas, ilustrasi geometris, radius 10–12px |
| 10 | **Hangat Bumi & Keluarga** (`10-hangat-bumi-keluarga.png`) | Warm Terracotta & Olive Light | `#FBF7F2`, `#FFFFFF`, `#3D5A45` (pribadi), `#B8522E` (peringatan), `#3B5B78` (bersama) | `Fraunces`/`Georgia` + `Plus Jakarta Sans` | Ilustrasi organik berlapis bernuansa hangat rumah tangga, pemisahan Pribadi vs Keluarga paling jelas |

---

## 6. Spesifikasi Teknis Lembar Presentasi & Standar Mutu

- **1 Desain = 1 berkas HTML mandiri (`design-0X.html`) + 1 PNG penuh (`sheets/0X-<slug>.png`)**.
- **Ukuran kanvas CSS tetap**: `1440 × 2120 px` (`html, body { margin: 0; padding: 0; width: 1440px; height: 2120px; overflow: hidden; }`).
  - Header lembar (`160px`): nomor & nama desain, 1 kalimat karakter, 5 swatch palet warna + hex, pasangan tipografi, badge mode (`Terang` / `Gelap` / `Hibrida`).
  - Grid **3 kolom × 2 baris** menampilkan **6 layar ponsel (`390 × 844 px` viewport asli + bezel tipis)** dengan label jelas di atas tiap ponsel (`1. Beranda & Dompet` s.d. `6. Kekayaan & Keluarga`). Pastikan tidak melebihi `1440 × 2120 px`!
    - Contoh kalkulasi muat rapi: padding kiri-kanan `48px` → sisa `1344px` (`3 × 412px` termasuk bezel/border `11px` + `2 × 54px` gap = `1344px`). Tinggi: header `160px` + `20px` + baris 1 (`28px` label + `866px` ponsel = `894px`) + `34px` gap + baris 2 (`894px`) + `70px` ruang + footer `48px` = **`2120px`**.
  - Footer lembar (`48px`): `Eksplorasi Desain Personal Finance · PRD Draf 3 · Data Contoh Fiktif · 21 Des 2026`.
- **Standar craftsmanship**:
  - **Dilarang memakai emoji OS mentah** sebagai ikon UI utama — semua ikon, grafik, diagram Sankey, dan ilustrasi wajib **inline SVG rapi** buatan sendiri yang selaras dengan gaya tiap desain.
  - Wajib `font-variant-numeric: tabular-nums` pada semua nominal Rupiah; tidak boleh ada nominal jutaan (`Rp 148.750.000`) terpotong, meluap, atau pecah jadi dua baris jelek.
  - Kontras teks >= `4,5:1` (WCAG AA) dan status anggaran/tagihan wajib punya penanda non-warna (ikon + teks + pola arsir diagonal pada bar anggaran yang melebihi batas).
  - Gunakan Google Fonts + fallback sistem Windows lokal yang bagus (`'Segoe UI', system-ui, sans-serif` / `Georgia, serif` / `Consolas, monospace`) agar tetap rapi baik online maupun offline.
  - Perhatikan **konsistensi per desain**: 6 layar dalam satu desain wajib terlihat berasal dari satu aplikasi & design system yang sama, sedangkan antar 10 desain wajib jelas berbeda karakter, palet, tata letak, dan ilustrasi.

---

## 7. Perintah Render Headless Chrome Terverifikasi (Windows)

Sudah diuji langsung di laptop ini pada 21 Desember 2026 dan menghasilkan PNG **`2160 × 3180 px`** utuh tanpa terpotong (atas sampai bawah).
**Catatan penting PowerShell 5.1**: jangan memanggil `& chrome.exe` langsung karena akan kembali tanpa menunggu; wajib pakai `Start-Process -Wait -PassThru -NoNewWindow`.
**Render satu PNG secara berurutan** (jangan paralelkan banyak proses Chrome karena RAM 15 GB).

```powershell
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$tmpProfile = "C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\eksplorasi-desain\<batch>\_chrome_tmp"
$htmlPath = "C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\eksplorasi-desain\<batch>\design-01.html"
$outPng = "C:\Users\acer\OpenBot\Shared\software-factory\personal-finance\eksplorasi-desain\<batch>\sheets\01-tenang-nusantara.png"
$htmlUrl = "file:///" + ($htmlPath -replace '\\', '/')

$p = Start-Process -FilePath $chrome `
  -ArgumentList @(
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--hide-scrollbars",
    "--user-data-dir=$tmpProfile",
    "--force-device-scale-factor=1.5",
    "--window-size=1440,2120",
    "--virtual-time-budget=4000",
    "--screenshot=$outPng",
    $htmlUrl
  ) `
  -Wait -PassThru -NoNewWindow

Write-Output "ExitCode=$($p.ExitCode)"
```

Setelah seluruh 5 PNG selesai dirender, **hapus folder `_chrome_tmp`**.

---

## 8. Checklist Verifikasi Wajib Sebelum Melapor

1. Cek dimensi seluruh 5 PNG dengan Python Pillow (`size` wajib **`(2160, 3180)`** semua).
2. Buka dan **inspeksi visual** seluruh 5 PNG dengan `read_file` — pastikan:
   - 0 teks terpotong atau meluap (terutama `Rp 148.750.000`, `Rp 28.400.000`, `25 Nov – 24 Des`).
   - 0 layar kosong, 0 elemen saling menumpuk, kalender Desember 2026 akurat (1 Des Selasa, 21 Des Senin).
   - Bar anggaran `Makan & Minum` memiliki pola arsir + ikon `!` + penanda `Hari ini` di 90%.
   - Diagram Sankey & grafik tren 6 bulan pada Layar 5 rapi dan memiliki label angka lengkap.
   - Dompet Bersama pada Layar 1 & Layar 6 terpisah jelas dari saldo & kekayaan pribadi.
   - Perbaiki segera HTML bila ada kekurangan visual lalu render ulang PNG terkait.
3. Tulis ringkasan di `notes-batch-1.md` / `notes-batch-2.md` berisi:
   - Daftar berkas HTML & PNG beserta ukuran piksel dan ukuran berkas.
   - Token palet & tipografi tiap desain.
   - Hasil cek kontras WCAG AA (hitung rasio kontras warna teks utama vs latar untuk 5 desain).
   - Pemetaan rujukan yang dipakai di tiap desain.
   - Hal yang **belum dicek** (misalnya: perilaku saat font diperbesar 200%, uji langsung di layar HP Android/iPhone nyata, simulasi pembaca layar, ketiadaan koneksi Google Fonts offline).
