# Panduan Environment Mobile Expo Go

Diperbarui: 27 Desember 2026 (pengecekan laptop di bagian 1 dari 21 Desember 2026, kecuali baris `adb`)
Status: Laptop siap menjalankan **Expo Go (SDK 58)** lewat **Wi-Fi yang sama** dan **Mode Tunnel**. Repo ada di `C:\Users\acer\Projects\personal-finance`. Untuk uji di HP Android, termasuk uji enkripsi dengan aplikasi uji, ikuti `UJI-HP-BUILD-ANDROID.md`.

## 1. Hasil Pengecekan Laptop

| Komponen | Versi / Status | Keterangan |
|---|---|---|
| Node.js | `v22.23.1` (x64) | Memenuhi syarat Expo SDK 58 (`^22.13.0`) |
| npm / npx | `12.0.2` | Pakai `npx expo` (Expo CLI lokal; CLI global lama tidak dipakai) |
| Bun | `1.3.14` | Tersedia sebagai opsi tambahan |
| Git | `2.55.0.windows.2` | Sudah terkonfigurasi |
| `@expo/ngrok` | `4.1.3` (global) | Baru dipasang di ruang pengguna untuk mode `--tunnel` |
| Expo `expo-doctor` | **20/20 lulus** | Diuji pada proyek sementara `blank-typescript` (`expo ~58.1.4`, `react 19.3.0`, `react-native 0.88.2`, `typescript ~6.0.3`) |
| Server Metro (`:8081`) | **Berjalan normal** | Merespons `packager-status:running` di `localhost`, `127.0.0.1`, dan `192.168.0.102`; port `8081` sudah dikosongkan kembali |
| Firewall Windows | **Mengizinkan `node.exe`** | Koneksi masuk TCP/UDP diizinkan pada profil Private dan Public |
| Watchman | Tidak diperlukan | Menurut dokumentasi resmi Expo, hanya wajib untuk SDK 55 ke bawah |
| `adb` (Android Platform Tools) | `37.0.3` | Ada di `C:\Users\acer\AppData\Local\Android\Sdk\platform-tools`, tidak ada di PATH. Hanya perlu untuk kabel USB |
| JDK 17 dan alat Android | Terpasang di `C:\pf-build\tools` dan `%LOCALAPPDATA%\Android\Sdk` | Hanya untuk membuat berkas aplikasi uji di laptop (keputusan 91), tidak perlu untuk Expo Go |
| Android Studio, Emulator | Sengaja belum dipasang | Belum dibutuhkan; menghemat RAM dan ruang disk C: |

## 2. Persiapan di HP Fisik (Android / iPhone)

1. Pasang aplikasi **Expo Go** dari Google Play Store (Android) atau Apple App Store (iPhone).
2. Pastikan versi Expo Go di HP mendukung **Expo SDK 58**.
3. Tidak perlu akun Expo untuk mencoba di jaringan Wi-Fi yang sama.

## 3. Cara Menjalankan dan Menyambungkan HP

Jalankan di folder `C:\Users\acer\Projects\personal-finance\mobile`. `--go` wajib ditulis. Tanpa itu, kode QR ditujukan ke aplikasi uji, bukan Expo Go.

### Opsi A: Wi-Fi yang sama (paling cepat, disarankan)
Laptop saat ini memiliki dua jaringan aktif: `Wi-Fi` (`192.168.0.102`) dan `Tailscale` (`100.111.149.11`). Kunci alamat ke IP Wi-Fi agar QR code dan manifest langsung mengarah ke jaringan rumah (ganti IP bila Wi-Fi berubah):

```powershell
$env:REACT_NATIVE_PACKAGER_HOSTNAME = "192.168.0.102"
npx expo start --go
```

Lalu pindai QR code dari aplikasi Expo Go (Android) atau aplikasi Kamera (iPhone). Saat diuji lokal, konfigurasi ini menghasilkan `hostUri` tepat `192.168.0.102:8081`.

### Opsi B: Mode Tunnel (cadangan bila beda jaringan atau Wi-Fi terisolasi)
`@expo/ngrok@4.1.3` sudah terpasang, jadi mode tunnel siap langsung dipakai:

```powershell
npx expo start --go --tunnel
```

Reload lewat tunnel biasanya lebih lambat dibanding Wi-Fi, jadi pakai hanya bila Opsi A tidak bisa terhubung.

### Opsi C: Kabel USB Android (opsional)
Hanya diperlukan bila nanti ingin menyambung Android lewat kabel USB tanpa Wi-Fi. Nyalakan **Debugging USB** di HP, lalu jalankan:

```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb devices
& $adb reverse tcp:8081 tcp:8081
npx expo start --go --localhost
```

## 4. Batas, Hal Belum Diuji, dan Catatan Ke Depan

- **Belum diuji di HP fisik:** pemindaian QR code dan pembukaan bundel langsung di aplikasi Expo Go Android/iPhone belum dicoba karena belum ada HP yang disambungkan.
- **Batas Expo Go untuk proyek ini:** Expo Go tidak punya SQLCipher, jadi data di sana tidak terenkripsi. Pakai data contoh saja. Enkripsi (`AMAN-1`) diuji dengan aplikasi uji dari layanan build Expo, lihat `UJI-HP-BUILD-ANDROID.md`.
