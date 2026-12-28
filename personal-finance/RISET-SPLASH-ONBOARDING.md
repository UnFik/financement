# Riset isi splash screen dan onboarding

Status: usulan System Analyst, 22 Des 2026. Dasar: PRD draf 3 (belum disetujui) dan sumber resmi di bawah. Tidak menambah fitur di luar PRD.

## 1. Temuan riset

| Sumber | Temuan | Dampak ke desain |
|---|---|---|
| [Apple HIG: Launching](https://developer.apple.com/design/human-interface-guidelines/launching) | Launch screen sebaiknya hampir sama dengan layar pertama, tanpa teks (tidak bisa dilokalkan), bukan tempat branding atau onboarding. Bila perlu splash bermerek, taruh di awal alur onboarding. | Splash sistem polos: warna latar + tanda app. Tanpa slogan, tanpa animasi panjang. |
| [Apple HIG: Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding) | Onboarding harus cepat, menyenangkan, dan bisa dilewati. Ajari di tempat fiturnya. Minta izin saat fitur pertama kali dipakai. | Maksimal 3 langkah, ada Lewati, tidak ada permintaan izin di onboarding. |
| [Android: Splash screens](https://developer.android.com/develop/ui/views/launch/splash-screen) | Sejak Android 12 splash dibuat sistem: ikon app di tengah + warna latar. Animasi ikon disarankan maksimal 1.000 ms. Gambar merek tidak disarankan. Splash hilang saat frame pertama tergambar. | Desain splash = ikon vektor + latar. Tidak ada layar splash buatan sendiri yang menahan pengguna. |
| [Expo: expo-splash-screen (SDK 58)](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/) | Konfigurasi: `image` (PNG), `backgroundColor`, `imageWidth`, dan objek `dark` dengan gambar dan latar sendiri. | Perlu dua aset: terang (Hening) dan gelap (Pendar). |
| [NN/g: Mobile app onboarding](https://www.nngroup.com/articles/mobile-app-onboarding/) | Hindari onboarding bila bisa. Slide promosi panjang biasanya dilewati. Lebih baik UI yang jelas dan petunjuk sesuai konteks. | Tanpa carousel promosi 4–5 slide. |
| [NN/g: Mobile tutorials](https://www.nngroup.com/articles/mobile-tutorials/) | Dalam uji mereka, yang melewati tutorial berhasil 94%, yang membaca 91%. Tutorial tidak menaikkan keberhasilan. | Fokus ke tindakan pertama (catat), bukan penjelasan fitur. |
| [Appcues: fintech onboarding](https://appcues.com/blog/fintech-onboarding-examples), [Userpilot: fintech onboarding](https://userpilot.com/blog/fintech-onboarding/) (blog vendor, arah saja) | Tunjukkan nilai sebelum meminta komitmen. Jelaskan setiap permintaan data dengan bahasa sederhana. Ukur waktu sampai tindakan pertama. | Akun tidak diminta di awal. Satu kalimat jelas soal di mana data disimpan. |

## 2. Aturan PRD yang wajib tampil

- UMUM-2: bisa mulai mencatat tanpa mengisi anggaran, tagihan, atau investasi.
- PRD baris 32 dan 205: app dipakai tanpa akun; akun hanya untuk sinkronisasi, cadangan, dompet bersama.
- PRD baris 452: pengguna tanpa akun harus diberi tahu bahwa data bisa hilang bila HP rusak atau app dihapus.
- PRIV-2: data keuangan tidak dijual dan tidak untuk iklan.
- PRIV-3: izin perangkat diminta saat fiturnya dipakai, disertai alasan.
- CAT-1: dompet punya saldo awal.
- AKSES (WCAG 2.2 AA): kontras, teks 200%, pembaca layar.

## 3. Isi yang diusulkan

### 3.1 Splash (layar buka dari sistem)
- Latar: warna latar Beranda Hening (mode terang) dan Pendar (mode gelap), supaya perpindahan ke layar pertama tidak berkedip.
- Tengah: tanda/ikon app vektor saja. Tanpa nama, slogan, ilustrasi, atau teks.
- Tidak ada animasi; bila nanti ada, maksimal 1.000 ms.
- Dipakai setiap app dibuka, bukan hanya pertama kali.
- Catatan: nama produk dan logo belum ditetapkan (PRD baris 8), jadi tanda app di desain adalah placeholder.

### 3.2 Onboarding (hanya saat pertama dibuka, 3 langkah, semua bisa dilewati)

**Langkah 1 · Sambutan** (layar 01 Selamat datang, isi diperbarui)
- Judul: "Catat uang, tahu sisanya."
- Tiga poin pendek dengan ikon: "Catat dalam beberapa detik" · "Pantau anggaran dan tagihan" · "Bisa dipakai tanpa internet"
- Tombol utama: "Mulai". Tautan: "Sudah punya akun? Masuk".

**Langkah 2 · Datamu** (layar baru)
- Judul: "Datamu disimpan di HP ini" (revisi: "tetap di HP" terlalu mutlak, karena foto struk dibaca di server dan akun menyalakan sinkronisasi)
- Poin: "Tidak perlu akun untuk mulai" · "Tidak dijual dan tidak untuk iklan" (PRIV-2)
- Peringatan jujur (PRD 452): "Tanpa akun, data bisa hilang bila HP rusak atau app dihapus. Buat akun kapan saja untuk cadangan."
- Tombol: "Lanjut". Tautan: "Tentang data" (layar 17).

**Langkah 3 · Dompet pertama** (layar 02, sudah ada)
- Pilih jenis: Tunai (bawaan), Rekening bank, Dompet digital, Kartu kredit.
- Saldo awal (boleh 0).
- Tombol: "Mulai mencatat" → Beranda.
- "Lewati" membuat dompet Tunai saldo 0 (perlu konfirmasi owner, lihat bagian 5).

**Setelah onboarding:** Beranda dengan halaman kosong (UMUM-3) yang menunjuk tombol + untuk catatan pertama. Satu petunjuk di dekat tombol +, bukan tur.

**Bila Lewati ditekan (revisi):** Beranda kosong setelah Lewati wajib menampilkan peringatan yang sama: "Tanpa akun, data bisa hilang bila HP rusak atau app dihapus. Buat akun kapan saja untuk cadangan." Tanpa ini, pengguna yang melewati langkah 1 tidak pernah diberi tahu, padahal PRD baris 452 mewajibkannya.

### 3.3 Sengaja tidak dimasukkan ke onboarding
- Permintaan izin notifikasi dan kamera (diminta saat buat tagihan atau foto struk, PRIV-3).
- PIN/sidik jari (ada di Pengaturan, AMAN-3).
- Anggaran, tagihan, awal periode gajian (UMUM-2; R-2 di Pengaturan, bawaan tanggal 1).
- Wajib buat akun, carousel promosi, ilustrasi maskot.

## 4. Ukuran keberhasilan (untuk uji nanti)
- Waktu dari buka pertama sampai transaksi pertama tersimpan.
- Persentase pengguna baru yang menyimpan transaksi pertama di hari pertama.
- Persentase yang menekan Lewati di tiap langkah.

## 5. Pertanyaan untuk owner
1. Nama produk dan logo/tanda app untuk splash belum ada. Pakai placeholder dulu?
2. Bila pengguna menekan Lewati di Dompet pertama, apakah app otomatis membuat dompet "Tunai" saldo 0? PRD belum mengatur ini.