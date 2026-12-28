# Aplikasi uji Personal Finance untuk Android

Diperbarui: 28 Desember 2026

> **Ini versi uji. Isi data contoh saja,** jangan nominal, nama rekening, atau catatan keuangan asli. Data bisa hilang saat aplikasi dihapus atau diganti versi baru.

| | |
|---|---|
| Berkas | `personal-finance-1.0.0-test-d4b4639-arm64-v8a.apk` |
| Ukuran | 38,8 MB |
| Untuk HP | Android 7.0 ke atas dengan prosesor ARM 64-bit (hampir semua HP keluaran beberapa tahun terakhir) |
| Internet | Tidak perlu saat dipakai |

Aplikasi ini belum pernah dicoba di HP sungguhan.

## Sebelum memasang

Kalau aplikasi uji yang lama (dari halaman Expo) masih ada di HP, **hapus dulu**. Nama paketnya sama, tetapi tanda tangannya berbeda, jadi Android menolak memasang yang baru di atasnya. Data contoh di aplikasi lama ikut terhapus.

## Cara memasang

1. Salin berkas APK ke HP, misalnya dengan kabel USB ke folder **Download**.
2. Di HP, buka aplikasi **File**, lalu ketuk berkas APK itu.
3. Kalau Android meminta izin memasang dari sumber ini, buka **Setelan**, izinkan, lalu kembali.
4. Ketuk **Instal**. Google Play Protect bisa memberi peringatan karena aplikasi ini tidak berasal dari Play Store. Lanjutkan hanya kalau berkasnya dari folder ini.
5. Setelah selesai, matikan lagi izin memasang dari sumber itu.

## Yang akan terlihat

Aplikasi berisi layar tahap 1: dompet, kategori, catat transaksi, dan riwayat. Versinya `iter-1`, dengan keputusan sampai nomor 100. Langkah ujinya ada di `uji-hp\UJI-HP-TAHAP-1.md`.

Data di HP disimpan terenkripsi. Karena itu, pemberitahuan "data contoh" di dalam aplikasi **tidak muncul** di versi ini. Aturan data contoh tetap berlaku.

## Cara menghapus

Tekan lama ikon **Personal Finance**, pilih **Hapus instalan** atau **Uninstall**. Semua data di dalam aplikasi ikut terhapus dan tidak bisa dikembalikan.

## Memeriksa berkas (opsional)

Di laptop, jalankan perintah ini di PowerShell dari folder ini:

```powershell
Get-FileHash .\personal-finance-1.0.0-test-d4b4639-arm64-v8a.apk
```

Hasilnya harus sama dengan:

```text
9e32746eb7c03f65b2b27fc45b8b084dd581f0e09baa9b5b1d2adf9974d9f2c1
```
