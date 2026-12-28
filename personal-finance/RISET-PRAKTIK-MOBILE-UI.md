# Riset praktik terbaik: kerangka aplikasi, navigasi, pengenalan, dan tampilan

Tanggal: 25 Des 2026. Oleh: Mobile Developer 2.
Dasar: USULAN-TEKNOLOGI.md bagian 11, kode repo pada commit `85664ee`, spesifikasi `add-money-records`, dan dokumentasi resmi.
Cakupan: pembukaan aplikasi, perpindahan halaman, pengenalan, komponen tampilan, aksesibilitas, dan kelancaran layar. Data di HP dan server dibahas di RISET-PRAKTIK-MOBILE-DATA.md dan RISET-PRAKTIK-BACKEND.md.
Kode proyek dan spesifikasi tidak diubah.

## Kesimpulan

Pilihan teknologinya cocok untuk tampilan aplikasi ini, dan komponen dasarnya sudah mengikuti banyak anjuran resmi. Ada satu kekurangan yang melanggar spesifikasi kita di iPhone: pesan kesalahan tidak dibacakan otomatis oleh pembaca layar. Tiga hal lain sebaiknya dipasang sebelum layar tahap 1 dibangun, supaya tidak perlu dibongkar lagi.

Cara membaca kolom bukti:

- **Terbukti dari kode**: terlihat di kode proyek atau di pustaka yang terpasang. Belum dicoba di HP.
- **Kesimpulan**: perkiraan saya dari kode dan dokumentasi.

## 1. Perlu dipasang sebelum layar tahap 1

| No | Temuan | Bukti | Praktik yang disarankan |
|---|---|---|---|
| 1 | **Di iPhone, pesan kesalahan tidak dibacakan otomatis.** Komponen kita memakai `accessibilityLiveRegion`, yang hanya bekerja di Android. Spesifikasi meminta pembaca layar mengucapkan "Isi nominal di atas nol" saat Simpan ditekan. | Terbukti dari kode: `FieldFrame.tsx:46`, `Notice.tsx:38`, `Keypad.tsx:62`, `StartError.tsx:35`, `SplitEditor.tsx:212`, `DatePicker.tsx:74`. Di React Native yang terpasang, tidak ada kode iPhone yang memakai pengaturan ini. | Buat satu fungsi bersama untuk pengumuman. Android tetap memakai cara sekarang, iPhone memakai `AccessibilityInfo.announceForAccessibility`. Jangan jalankan keduanya di Android, agar pesan tidak terbaca dua kali. |
| 2 | **Belum ada halaman pengaman saat sebuah layar rusak.** Tanpa pengaman, kesalahan saat menggambar layar dapat membuat tampilan hilang. | Terbukti dari kode: `src/app` tidak mengekspor `ErrorBoundary`. `StartError` hanya menangani kegagalan membuka data. | Pasang `ErrorBoundary` di `_layout.tsx` dengan pesan sederhana dan tombol "Coba lagi". Jangan tampilkan isi pesan kesalahan asli, karena bisa memuat nama atau nominal (PRIV-1). |
| 3 | **Halaman pengenalan bisa tertukar sesaat dengan Beranda.** Layar pembuka ditutup setelah huruf dan basis data siap, padahal status pengenalan baru dibaca sesudahnya. | Kesimpulan: `useAppStart.ts:54` dan `useIntroduction.ts`. Belum terjadi sekarang, karena pengenalan belum dibangun. | Tahan layar pembuka sampai status pengenalan terbaca. Bila pembacaan gagal, layar pembuka tetap harus ditutup dan pesan kesalahan tampil. |
| 4 | **Pembatas pengenalan belum ada.** Tombol kembali tidak boleh membuka pengenalan lagi setelah selesai. | Terbukti dari kode: `_layout.tsx:11` hanya berisi satu `Stack` tanpa aturan. | Pakai `Stack.Protected`. Saat pengenalan selesai, riwayat halamannya dihapus otomatis. Tambahkan tes: selesai, Lewati, kembali, dan tutup aplikasi di langkah 2. |

Nomor 3 dan 4 paling hemat dikerjakan bersama tugas 4.4 dan 4.5. Nomor 1 dan 2 berdiri sendiri.

## 2. Aturan saat membangun layar

1. **Jangan mengandalkan posisi tegak atau lebar tetap.** Mulai iOS 27 aplikasi iPhone dapat diubah ukurannya. Pada Android 16, kunci posisi diabaikan di layar besar. Pengaturan `orientation: portrait` boleh tetap ada, tetapi isi harus bisa digulir dan batas lebarnya jelas.
2. **Hitung ulang dari ukuran jendela.** Pakai `useWindowDimensions`, seperti `ListRow.tsx` sekarang. Jangan menyimpan ukuran layar sekali di awal.
3. **Jaga area aman di semua sisi.** Pakai area aman kiri dan kanan juga, bukan hanya atas dan bawah.
4. **Formulir dengan papan ketik HP perlu ruang.** Belum ada layar yang memakai `TextField`. Saat formulir dompet dan kategori dibuat, pasang `KeyboardAvoidingView` dan pastikan "Simpan" tetap terlihat. **Uji HP.**
5. **Daftar panjang memakai `FlatList` atau `SectionList`, bukan `ScrollView`.** Baris dibuat ringan dan punya kunci tetap. Pustaka daftar tambahan belum diperlukan sampai ada hasil ukur di HP uji. Ini melengkapi saran pemuatan data dari Mobile Developer.
6. **Berpindah halaman dengan `useRouter` dan alamat lengkap.** Ini anjuran Expo Router untuk SDK 58.
7. **Tambahkan `+not-found.tsx`** dengan tombol ke Beranda. Perlu saat pemberitahuan atau tautan mulai membuka halaman tertentu, yaitu di tahap berikutnya.
8. **Gerakan tetap sederhana.** Lembar bawah sekarang hanya memudar, dan ini aman. Bila nanti ada gerakan bergeser, ikuti pengaturan "Kurangi gerakan" di HP.

## 3. Perlu diuji di HP

Semua butir di bawah memakai tanda **uji HP**.

| Hal | Keadaan sekarang | Yang diperiksa |
|---|---|---|
| Teks 200% di menu bawah | Label satu baris dan mengecil otomatis (`BottomMenu.tsx:88`) | Apakah label masih terbaca. Pengecilan otomatis bisa membatalkan pilihan teks besar pengguna. |
| Teks 200% di formulir catat | Papan angka dan "Simpan" berada di luar area gulir (`Keypad.tsx`) | Apakah masih ada ruang untuk isian di HP kecil. |
| Pembaca layar pada lembar bawah | Memakai `Modal` bawaan | Fokus masuk ke lembar, tidak membaca halaman di belakang, dan kembali ke tombol asal setelah ditutup. Belum ada tes untuk ini. |
| Kilatan putih pada tema gelap | Warna latar dasar belum diatur di `app.json` | Saat aplikasi dibuka dan halaman berganti. Bila terlihat, atur `backgroundColor` dan perbarui sesuai tema dengan `expo-system-ui`. Satu nilai tetap tidak cukup untuk dua tema. |
| Layar pembuka | Gambar masih contoh | Harus diuji pada build rilis. Expo Go menampilkan ikon, bukan layar pembuka yang sebenarnya. |
| Gerakan kembali Android | Pratinjau gerakan dimatikan (`predictiveBackGestureEnabled: false`) | Biarkan mati di tahap 1. Nyalakan setelah tombol kembali di semua lembar dan formulir lulus uji. |

## 4. Usulan perubahan pengaturan

| Usulan | Alasan | Saran |
|---|---|---|
| **React Compiler**, alat yang otomatis mengurangi penggambaran ulang layar | Pemeriksaan kesiapan resmi berhasil untuk 121 dari 121 komponen, tanpa pustaka yang bermasalah. Aturan lint-nya sudah termasuk di `eslint-config-expo`. | Nyalakan sebelum layar tahap 1 ditulis, lalu jalankan semua tes dan bandingkan ukuran bundel. Manfaat kecepatannya belum diukur. |
| **Pindah dari Expo Go ke development build**, yaitu aplikasi uji milik kita sendiri | Expo menyarankan ini untuk aplikasi sungguhan. Enkripsi dan layar pembuka juga tidak bisa diuji penuh di Expo Go. | Lakukan saat uji HP tahap 1. Perlu alat build di komputer atau layanan akun, jadi perlu persetujuan sesuai batas proyek. |
| **Tanam huruf ke dalam aplikasi** | Expo menganjurkan cara ini, tetapi tidak berjalan di Expo Go. | Tunda sampai development build tersedia. Tetap pakai empat berkas Manrope. |

Tetap di Expo SDK 58. React Native 0.89 sudah terbit pada 9 Desember, tetapi naik versi sebaiknya mengikuti SDK Expo berikutnya, bukan dipasang sendiri.

## 5. Sudah tepat, pertahankan

- **Berkas halaman tipis.** Isi layar berada di `features`, dan tes berada di luar folder `app`, sesuai anjuran Expo Router.
- **Huruf dipisah per ketebalan.** Huruf variabel hanya menampilkan bentuk standar di bawah Android 10, sedangkan kita mendukung Android 7.
- **Kontras diuji otomatis** untuk tema terang dan gelap dengan batas 4,5:1.
- **Ukuran sentuh 48 px.** Ini memenuhi anjuran Android (48 dp) dan Apple (44 pt).
- **Teks boleh membesar.** Tidak ada komponen yang mematikan pembesaran teks, dan `ListRow` berubah susunan saat teks besar.
- **Tombol kembali Android menutup lembar**, karena `onRequestClose` selalu diisi.
- **Keluar dari formulir tanpa pertanyaan.** Spesifikasi hanya meminta catatan tidak dibuat. Dialog "Buang perubahan?" tersedia lewat `usePreventRemove`, tetapi itu perubahan produk, jadi tidak saya sarankan sekarang.

## 6. Keputusan yang mungkin perlu diambil owner

**Posisi layar mendatar.** Aplikasi dikunci pada posisi tegak. Standar aksesibilitas WCAG 2.2 tingkat AA (butir 1.3.4) meminta isi tidak dikunci pada satu posisi, kecuali memang mutlak perlu. Jadi, kunci tegak tidak memenuhi butir ini.

- **Saran:** tetap terkunci tegak di tahap 1, lalu buka kuncinya setelah semua layar lulus uji posisi mendatar.
- **Akibatnya:** sampai saat itu, aplikasi belum boleh disebut memenuhi WCAG AA sepenuhnya.

## 7. Urutan yang saya sarankan

| Urutan | Pekerjaan | Izin |
|---|---|---|
| 1 | Pengumuman pembaca layar di iPhone (nomor 1) | Tech Lead Manager, karena mengubah komponen bersama |
| 2 | Halaman pengaman (nomor 2) | Tech Lead Manager. Teks pesannya perlu masuk spesifikasi. |
| 3 | React Compiler | Tech Lead Manager, karena mengubah `app.json` |
| 4 | Pembatas pengenalan dan layar pembuka (nomor 3 dan 4) | Masuk tugas 4.4 dan 4.5 |
| 5 | Uji HP pada bagian 3 | Owner, karena memerlukan HP dan aplikasi uji |

Tahap 1 sedang dihentikan oleh owner, jadi tidak ada yang saya mulai.

## 8. Sumber dan kutipan

Semua halaman dibaca pada 25 Des 2026.

- **Nomor 1.** [React Native, Accessibility](https://reactnative.dev/docs/accessibility), bagian `accessibilityLiveRegion` bertanda "Android": "When components dynamically change, we want TalkBack to alert the end user." [AccessibilityInfo](https://reactnative.dev/docs/accessibilityinfo): "Post a string to be announced by the screen reader." [WCAG 2.2, Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html): "status messages can be programmatically determined through role or properties such that they can be presented to the user by assistive technologies without receiving focus."
- **Nomor 2.** [React, Component](https://react.dev/reference/react/Component): "By default, if your application throws an error during rendering, React will remove its UI from the screen." [Expo Router, Error handling](https://docs.expo.dev/router/error-handling/): "When `ErrorBoundary` is not present, the error will be thrown to the nearest parent's `ErrorBoundary`".
- **Nomor 3.** [Expo Router, Authentication](https://docs.expo.dev/router/advanced/authentication/): "Authentication loading is asynchronous, so keep the splash screen visible until authentication loads." Contohnya tentang login. Penerapannya pada pengenalan adalah kesimpulan saya. [Expo SplashScreen](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/): "The goal should be to hide the splash screen as soon as possible."
- **Nomor 4.** [Expo Router, Protected routes](https://docs.expo.dev/router/advanced/protected/): "When a screen's guard is changed from true to false, all of its history entries will be removed from the navigation history."
- **Ukuran layar iPhone.** [Expo, ScreenOrientation](https://docs.expo.dev/versions/v58.0.0/sdk/screen-orientation/): "Design your screens to adapt to the space available to them instead of relying on a fixed orientation."
- **Ukuran layar Android.** [Android 16](https://developer.android.com/about/versions/16/behavior-changes-16): "orientation, resizability, and aspect ratio restrictions no longer apply on displays with smallest width >= 600dp." Google Play mewajibkan target Android 16 untuk aplikasi baru sejak 31 Agustus 2026: [syarat target](https://developer.android.com/google/play/requirements/target-sdk).
- **Posisi layar.** [WCAG 2.2, Orientation](https://www.w3.org/WAI/WCAG22/Understanding/orientation.html): "Content does not restrict its view and operation to a single display orientation, such as portrait or landscape, unless a specific display orientation is essential."
- **Ukuran jendela.** [React Native, useWindowDimensions](https://reactnative.dev/docs/usewindowdimensions): "automatically updates all of its values when screen size or font scale changes."
- **Area aman.** [Expo SDK 58](https://expo.dev/changelog/sdk-58): "Safe area handling becomes more important".
- **Papan ketik.** [React Native, KeyboardAvoidingView](https://reactnative.dev/docs/keyboardavoidingview): "On both iOS and Android, setting behavior is recommended."
- **Daftar panjang.** [React Native, Optimizing FlatList](https://reactnative.dev/docs/optimizing-flatlist-configuration): "The more complex your components are, the slower they will render."
- **Perpindahan halaman.** [Expo Router 57 ke 58](https://docs.expo.dev/router/migrate/sdk-57-to-58/): "Prefer the router returned by `useRouter()`".
- **Alamat tidak ditemukan.** [Expo Router, Error handling](https://docs.expo.dev/router/error-handling/): "We recommend having a link to `/`".
- **Teks besar.** [WCAG 2.2, Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html): "text can be resized without assistive technology up to 200 percent without loss of content or functionality." [Android 14](https://developer.android.com/about/versions/14/features): "perform UI testing with the maximum font size enabled (200%)".
- **Ukuran sentuh dan kontras.** [Android, Accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps): "color contrast ratio of at least 4.5:1", dan ukuran sentuh "at least 48dpx48dp". [Apple, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility): tabel ukuran kontrol, "44x44 pt".
- **Kurangi gerakan.** [Apple, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility): "Replacing transitions in x-, y-, and z-axes with fades to avoid motion".
- **Warna latar dasar.** [Expo, app config](https://docs.expo.dev/versions/v58.0.0/config/app/): "The background color for your app, behind any of your React views."
- **Layar pembuka di Expo Go.** [Expo SplashScreen](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/): "Expo Go will show your app icon instead of the splash screen".
- **Gerakan kembali.** [Expo, app config](https://docs.expo.dev/versions/v58.0.0/config/app/), `predictiveBackGestureEnabled`: "Default to false."
- **React Compiler.** [Expo, React Compiler](https://docs.expo.dev/guides/react-compiler/): "React Compiler lint rules are included by default with `eslint-config-expo` in SDK 55 and later."
- **Development build.** [Expo, penggunaan Expo Go](https://expo.fyi/expo-go-usage): "we recommend using development builds for any real, non-trivial app."
- **Huruf.** [Expo, Fonts](https://docs.expo.dev/develop/user-interface/fonts/): "Below API 29 (Android 10), only the default face loads".
- **Tes halaman.** [Expo Router, Testing](https://docs.expo.dev/router/reference/testing/): "do not put your test files inside the app directory".
- **React Native 0.89.** [Pengumuman rilis](https://reactnative.dev/blog/2026/12/09/react-native-0.89).

## 9. Yang belum diuji

- Tidak ada pengujian di HP, emulator, TalkBack, atau VoiceOver. Nomor 1 berasal dari dokumentasi dan pembacaan kode pustaka yang terpasang.
- Tes proyek tidak saya jalankan ulang, karena tidak ada kode yang berubah.
- React Compiler hanya diperiksa kesiapannya. Aplikasi belum dijalankan dengan pengaturan itu.
- Dukungan SDK 58 pada Expo Go di toko aplikasi belum saya periksa. Pengumuman SDK 58 menyebut aplikasinya menyusul dalam beberapa minggu.
