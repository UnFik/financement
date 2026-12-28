# Riset praktik terbaik Expo Go dan contoh open source

Tanggal: 27 Desember 2026. Oleh: System Analysist, atas permintaan owner.
Dasar: dokumentasi resmi Expo, kode proyek pada commit `85664ee`, dan kode sumber beberapa proyek open source.
Tidak ada kode proyek yang diubah.

## Kesimpulan

Pakai Expo Go untuk mencoba tampilan dan alur dengan data contoh. Pakai development build (aplikasi uji milik kita sendiri) untuk enkripsi, layar pembuka, login Google, dan semua uji sebelum rilis. Expo sendiri menyebut Expo Go "limited and not useful for building production-grade projects" [1].

## 1. Yang bisa dan tidak bisa diuji di Expo Go

| Bagian aplikasi | Expo Go | Development build | Sumber |
|---|---|---|---|
| Tampilan, alur, hitungan uang | ✓ | ✓ | [1] |
| SQLite dengan data contoh | ✓ | ✓ | [2] |
| Enkripsi basis data (SQLCipher) | — | ✓ | [2] |
| Pengingat lokal di HP | ✓ | ✓ | [3] |
| Notifikasi dari server, Android | — | ✓ | [3] |
| Face ID | — | ✓ | [4] |
| Login Google | — | ✓ | [5] |
| Ikon dan nama aplikasi sendiri | — | ✓ | [1] |

Layar pembuka sebaiknya diperiksa di build rilis, karena development build pun tidak menampilkan semua pengaturannya [6].

## 2. Praktik yang disarankan

| No | Praktik | Keadaan proyek |
|---|---|---|
| 1 | Periksa enkripsi lewat `PRAGMA cipher_version`. Tanpa SQLCipher, `PRAGMA key` tidak berpengaruh dan tidak memberi galat [2]. | Sudah ada. 14 tes pembuka basis data lulus. |
| 2 | Beri tanda jelas bahwa versi uji tidak terenkripsi. | Sudah ada: "Data belum dienkripsi, jadi jangan isi data keuangan asli." |
| 3 | Pasang paket dengan `npx expo install`, lalu cek dengan `npx expo install --check` dan `npx expo-doctor` [7]. | Versi cocok, 20 dari 20 cek lulus. |
| 4 | Samakan versi SDK proyek dan Expo Go. Satu Expo Go hanya mendukung satu SDK [8]. | SDK 58. Lihat risiko di bagian 3. |
| 5 | Sebelum menambah paket, cek tanda "Expo Go" di React Native Directory [7]. | Belum tertulis sebagai aturan. |
| 6 | Fitur yang butuh kode native harus mati dengan rapi di Expo Go, tidak membuat aplikasi berhenti. Pakai `requireOptionalNativeModule` atau `isRunningInExpoGo()` dari `expo`. | Belum diperlukan. Relevan saat login Google (tahap 2). |
| 7 | Jangan simpan rahasia di variabel `EXPO_PUBLIC_`. Isinya terbaca di aplikasi [9]. | Berkas `.env` sudah diabaikan git. |
| 8 | Muat huruf lewat `useFonts` selama memakai Expo Go. Cara tanam lewat plugin baru berlaku di build sendiri [10]. | Sudah memakai `useFonts`. |

## 3. Temuan untuk proyek ini

1. **Panduan tunnel sudah tidak tepat.** Di SDK 58, `npx expo start --tunnel` memakai akun Expo dan berhenti bila belum masuk. Untuk ngrok yang sudah dipasang, perintahnya `npx expo start --tunnel ngrok` [11]. `SETUP-EXPO-GO.md` bagian 3 opsi B perlu diperbaiki.
2. **iPhone perlu akun Expo.** Di iPhone fisik, komputer dan Expo Go harus masuk ke akun Expo yang sama. Android tidak perlu [12]. `SETUP-EXPO-GO.md` bagian 2 butir 3 menyebut akun tidak perlu, dan itu hanya benar untuk Android.
3. **Mode produksi tidak bisa dipakai di Expo Go.** `npx expo start --no-dev --minify` membuat aplikasi menganggap dirinya versi rilis. Karena Expo Go tidak punya enkripsi, basis data ditolak dibuka (`encryption_missing`). Ini perilaku yang benar. Disimpulkan dari kode `openDatabase.ts` dan `openData.ts`, belum dicoba di HP.
4. **SDK 59 sudah beta.** Expo Go di toko mengikuti SDK terbaru [8]. Setelah versi 59 masuk toko, iPhone tidak bisa lagi membuka proyek SDK 58 lewat Expo Go toko. Di Android, versi 58 tetap bisa dipasang dari [expo.dev/go](https://expo.dev/go).
5. **Pindah ke development build belum siap.** `app.json` belum punya `android.package` dan `ios.bundleIdentifier`, `expo-dev-client` belum dipasang, dan laptop belum punya Java maupun Android SDK.

## 4. Contoh open source

Angka bintang dan isi `package.json` dibaca 27 Desember 2026. Tidak ada proyek yang dijalankan.

### Bisa dibuka di Expo Go menurut proyeknya atau kodenya

| Proyek | SDK | Lisensi | Yang layak ditiru |
|---|---|---|---|
| [expo/examples](https://github.com/expo/examples) (3.774 bintang) | umumnya 57 | MIT | Contoh kecil resmi per fitur, misalnya `with-sqlite`. |
| [cneuralnetwork/kharcha](https://github.com/cneuralnetwork/kharcha) (197 bintang) | 57 | MIT | Catatan pengeluaran. Input manual jalan di Expo Go. Pembaca SMS baru dimuat saat dipakai, jadi aplikasi tetap terbuka: [sms.ts](https://github.com/cneuralnetwork/kharcha/blob/HEAD/mobile/src/lib/sms.ts). |
| [bex-co/beancount-io](https://github.com/bex-co/beancount-io) (2.302 bintang) | 57 | MIT | Pembukuan. Satu berkas mendeteksi Expo Go, dan huruf diganti huruf bawaan HP: [expo-env.ts](https://github.com/bex-co/beancount-io/blob/HEAD/mobile/src/common/expo-env.ts), [typography.ts](https://github.com/bex-co/beancount-io/blob/HEAD/mobile/src/common/theme/typography.ts). |
| [RenzoBeux/Dashboarr](https://github.com/RenzoBeux/Dashboarr) (418 bintang) | 58 | GPL-3.0 | Fitur native yang tidak tersedia menjadi `null` dan dimatikan: [insecure-tls](https://github.com/RenzoBeux/Dashboarr/blob/HEAD/modules/insecure-tls/index.ts). Versi uji dan versi rilis bisa terpasang berdampingan: [app.config.ts](https://github.com/RenzoBeux/Dashboarr/blob/HEAD/app.config.ts). |

### Memakai development build

| Proyek | SDK | Lisensi | Yang layak ditiru |
|---|---|---|---|
| [bluesky-social/social-app](https://github.com/bluesky-social/social-app) (18.477 bintang) | 59 | MIT | Aplikasi produksi besar. Perintah start langsung `expo start --dev-client`. |
| [infinitered/ignite](https://github.com/infinitered/ignite) (19.963 bintang) | 55 | cek berkas lisensi | Kerangka awal dengan uji otomatis Maestro. |
| [obytes/react-native-template-obytes](https://github.com/obytes/react-native-template-obytes) (4.397 bintang) | 54 | MIT | Pemeriksaan `expo-doctor`, tipe, tes, dan build di GitHub Actions. |
| [tryoutlayr/outlayr](https://github.com/tryoutlayr/outlayr) (117 bintang) | 58 | GPL-3.0 | Aplikasi pengeluaran dengan SQLite, paling dekat dengan proyek kita. |

### Hati-hati saat meniru

- **GPL-3.0** (Dashboarr, Outlayr): pelajari polanya, jangan salin kodenya. Menyalin dapat mewajibkan aplikasi kita ikut memakai lisensi yang sama.
- **Deteksi Expo Go di beancount-io** memakai `executionEnvironment === "storeClient"`. Dokumentasi menyebut nilai itu juga berlaku untuk development build [13]. Pakai `isRunningInExpoGo()`.
- **SQLCipher:** tidak ada contoh di atas yang saya temukan memakainya bersama Expo Go. Pemeriksaan enkripsi di proyek kita mengikuti dokumentasi Expo, bukan contoh proyek lain.

## 5. Urutan yang disarankan

1. Perbaiki dua bagian di `SETUP-EXPO-GO.md`.
2. Jalankan uji HP 9.1 di Android lewat Expo Go dengan data contoh.
3. Siapkan development build Android untuk uji 9.2 (enkripsi).
4. Siapkan iPhone setelah keputusan akun Apple.

Pilihan untuk langkah 3:

| Cara | Perlu | Catatan |
|---|---|---|
| Layanan build Expo | Akun Expo, kode dikirim ke server Expo | Paket gratis: 15 build Android dan 15 iOS, batas diatur ulang tiap bulan [14]. |
| Build di laptop | Java dan Android Studio | Kode tetap di laptop. Unduhan dari `dl.google.com` pernah gagal, dan RAM terbatas. |

Saran: layanan build Expo, karena laptop tidak perlu memasang alat besar. Perlu persetujuan owner karena membuat akun dan mengirim kode keluar.

Untuk iPhone dari Windows, build harus lewat layanan Expo dan akun Apple Developer berbayar. Tanpa akun berbayar, caranya hanya build lokal di Mac [15].

## 6. Yang belum dicek

- Belum ada uji di HP. Expo Go 58 belum dibuka di Android atau iPhone.
- Halaman Google Play tidak terbaca. App Store menampilkan Expo Go 58.0.9 (14 Desember) dan dukungan SDK 58 sejak 58.0.5. Expo menyediakan berkas Android 58.0.7.
- Batas bahwa huruf dari plugin tidak jalan di Expo Go disimpulkan dari dokumentasi dan kode beancount-io.

## Sumber

Dibaca 27 Desember 2026.

1. [Expo, FAQ development build](https://docs.expo.dev/develop/development-builds/faq/) dan [Tools](https://docs.expo.dev/develop/tools/)
2. [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/)
3. [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)
4. [Expo LocalAuthentication](https://docs.expo.dev/versions/latest/sdk/local-authentication/)
5. [Expo, login Google](https://docs.expo.dev/guides/google-authentication/)
6. [Expo SplashScreen](https://docs.expo.dev/versions/latest/sdk/splash-screen/)
7. [Expo, memakai library](https://docs.expo.dev/workflow/using-libraries/) dan [Expo CLI](https://docs.expo.dev/more/expo-cli/)
8. [Expo Go version mismatch](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/); status beta SDK 59 dari [data versi Expo](https://api.expo.dev/v2/versions/latest)
9. [Expo, variabel lingkungan](https://docs.expo.dev/guides/environment-variables/)
10. [Expo Font](https://docs.expo.dev/versions/latest/sdk/font/)
11. [Expo, masalah koneksi](https://docs.expo.dev/troubleshooting/development-server-connection/)
12. [Expo Go sign-in required](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/)
13. [Expo Constants](https://docs.expo.dev/versions/latest/sdk/constants/)
14. [Harga Expo](https://expo.dev/pricing) dan [paket](https://docs.expo.dev/billing/plans/)
15. [Expo, membuat development build](https://docs.expo.dev/develop/development-builds/create-a-build/)
