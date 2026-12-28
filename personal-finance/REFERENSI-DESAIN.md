# Referensi Desain — App Personal Finance

Diperbarui: 21 Desember 2026  
Status: Masukan preferensi owner untuk tahap desain (belum masuk FigCraft, menunggu persetujuan PRD draf 3).

---

## Arah desain pilihan owner

- [01 Hening](eksplorasi-desain/batch-1/manrope-five/01-Hening.png) menjadi acuan utama Beranda dan komponen di semua layar. Pertahankan tampilan sederhana dengan sedikit teks.
- [03 Pendar](eksplorasi-desain/batch-1/manrope-five/03-Pendar.png) menjadi acuan pendukung untuk mode gelap. Bentuk dan susunan komponen tetap mengikuti Hening.
- [05 Lapis](eksplorasi-desain/batch-1/manrope-five/05-Lapis.png) menjadi acuan kartu bertumpuk dan daftar saldo khusus halaman Dompet pada tahap berikutnya. Jangan pindahkan susunan ini ke Beranda.

## Tipografi

Owner menyetujui **Manrope** sebagai font utama untuk **01 Hening** dan **03 Pendar** pada 21 Desember 2026. Ukuran dan ketebalan masih berupa usulan dalam [studi tipografi](eksplorasi-desain/batch-1/type-study/type-study.md).

## 1. Pola Referensi yang Dipilih Owner

| Area / Fitur | App Rujukan | Elemen yang Dipilih untuk Diadopsi |
|---|---|---|
| **Ilustrasi, tagihan, dan ringkasan** | **Rocket Money** | Gaya ilustrasi yang bersih dan ramah; kalender tagihan; ringkasan tagihan "7 hari ke depan" dan kartu ringkasan. |
| **Struk, tren, dan keterbacaan nominal** | **Money Lover** | Alur foto struk; perbandingan pengeluaran dengan rata-rata 3 bulan; tata letak nominal jutaan (Rupiah) yang tetap rapi dan terbaca. |
| **Anggaran bulanan** | **Cashew** | Bar anggaran dengan penanda posisi "hari ini" dan info jatah belanja per hari. |
| **Dompet dan laporan** | **Wallet** | Kartu per dompet; judul laporan berbentuk pertanyaan (misalnya "ke mana uang saya pergi?"). |
| **Pengelolaan anggaran dan keluarga** | **YNAB** | Fokus pada sisa uang per kategori; alur menutup anggaran yang jebol; daftar anggota keluarga. |
| **Riwayat anggaran dan wawasan** | **Spendee** | Detail anggaran dengan riwayat periode sebelumnya; wawasan dalam kalimat bahasa sehari-hari. |
| **Kekayaan bersih dan dompet bersama** | **Monarch** | Total kekayaan bersih; diagram aliran uang; penanda jelas milik bersama atau pribadi. |

### Aturan Tetap yang Harus Dijaga
- **Aksesibilitas status**: anggaran hampir habis atau jebol tidak boleh dibedakan hanya lewat warna merah/hijau (wajib ada ikon, label teks, atau pola visual tambahan).
- **Pemisahan kekayaan pribadi**: sesuai keputusan owner di PRD, saldo dompet bersama tidak digabung ke total kekayaan pribadi.
- **Keterbacaan Rupiah**: semua komponen kartu, daftar transaksi, dan bar anggaran harus diuji memakai angka jutaan hingga ratusan juta (contoh: `Rp 12.450.000`).

---

## 2. Riset Aplikasi: Monveo

- **Nama di toko**: [Expense Tracker - Monveo](https://apps.apple.com/id/app/expense-tracker-monveo/id6769458156) (tersedia di App Store dan Google Play; situs: `monveo.app`)
- **Pengembang**: Shobrun Bagastio (developer lokal Indonesia)
- **Rating App Store Indonesia (21 Des 2026)**: 4,52 (83 ulasan), versi 1.1.8 (diperbarui 19 Des 2026), model freemium (gratis dengan langganan/IAP)
- **Posisi produk**: App pencatatan keuangan fokus privasi (tanpa wajib menghubungkan akun bank) dengan pencatatan cepat berbasis AI dan ruang bersama (*Shared Spaces*).

### Temuan UI/UX dari 6 Tangkapan Layar Resmi App Store
1. **Beranda (Layar 1)**:
   - *Space switcher* di kiri atas (`Shobrun's Space`) memudahkan perpindahan antara ruang pribadi dan ruang bersama (*Shared Spaces*).
   - Tombol **ikon mata** di kartu *Overview* tepat di sebelah filter periode (`This Month`) untuk menyembunyikan saldo dalam 1 ketukan (*privacy toggle*).
   - Mode gelap berbasis abu-abu gelap yang bersih, kartu sudut membulat besar, dan ikon 3D mini lembut.
2. **Pencatatan Cepat Multi-Cara (Layar 2 & 3)**:
   - Saat tombol `+` ditekan, layar langsung menyajikan input suara, tombol lampiran, tombol kamera struk, dan tombol besar `+ Input Manual` di satu tempat.
   - Mendukung pintasan sistem (Siri, Shortcuts, Back Tap, Share Extension).
3. **Anggaran per Kategori (Layar 4)**:
   - Daftar kategori dengan progress bar tipis dan angka terpakai vs batas.
   - **Kekurangan dibanding rujukan kita**: belum ada penanda "hari ini" dan jatah belanja per hari seperti Cashew, serta status masih bergantung pada warna bar.
4. **Kekayaan Bersih (Layar 5)**:
   - Grafik garis *Net Worth* yang bersih dengan angka besar + badge pertumbuhan (`+245%`), diikuti kartu rincian `Cash`, `Investments`, dan `Fixed Assets`.
5. **Personalisasi Kompleksitas sejak Hari Pertama (Layar 6)**:
   - Fitur **Tracking Mode**: pengguna bisa memilih `Expense Only`, `Income & Expense`, atau `Full Net Worth` ("pilih fitur yang dibutuhkan, sembunyikan yang tidak").
   - Form catat memakai chip cepat `Today | Select Date | Recurring` dan tag transaksi (`#gift`), serta toggle mode terang/gelap yang jelas.

### Rekomendasi yang Layak Diambil dari Monveo untuk App Kita
- **Tombol sembunyikan saldo (ikon mata)** langsung di kartu ringkasan beranda (sangat relevan untuk pengguna yang membuka app di tempat umum).
- **Space switcher di header** untuk memisahkan konteks dompet pribadi vs dompet bersama secara jelas, melengkapi penanda milik bersama/pribadi dari Monarch.
- **Konsep penyederhanaan tampilan (progressive disclosure)** ala *Tracking Mode* Monveo, agar pengguna pemula tidak langsung kewalahan saat pertama kali memakai app.
- **Satu pintu masuk `+`** yang langsung memberi akses cepat ke catat manual dan foto struk (sesuai ruang lingkup PRD kita; input suara/AI belum masuk lingkup PRD draf 3).

### Batas Pengecekan
- Analisis Monveo diambil dari halaman resmi App Store Indonesia, 6 tangkapan layar resmi, dan hasil pencarian web per 21 Des 2026.
- Belum mencoba langsung aplikasi Monveo di perangkat, belum mengecek harga langganan terperinci di dalam aplikasi, dan belum memeriksa ulasan Google Play.

---

## 3. Lokasi Berkas Visual Rujukan (Internal)
- Halaman 01–10 + 11 (Monveo): `C:\Users\acer\OpenBot\Agents\agent-84c35a29-dcbf-4b00-b287-91409e0fb492\ref-finance-pages\`
- Hanya untuk rujukan internal, tidak digunakan sebagai aset aplikasi.
