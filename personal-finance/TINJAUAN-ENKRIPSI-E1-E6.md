# Tinjauan teknis: celah enkripsi E-1 sampai E-6

Dibuat Tech Lead Manager, 27 Desember 2026. Meninjau bagian 7 di `RISET-ENKRIPSI-WHATSAPP.md`.
Ini masukan untuk spesifikasi tahap 2, bukan keputusan owner. Belum ada kode yang dibuat atau diuji.

## Kesimpulan

Keenam celahnya nyata. E-1, E-2, dan E-5 diterima dengan tambahan. E-3 sebaiknya diubah, karena usulannya bertentangan dengan SINK-17 yang sudah disetujui owner. E-4 diterima dengan cara yang lebih sederhana dan satu syarat penting tentang pemulihan server.

| No. | Hasil | Yang berubah dari usulan |
|---|---|---|
| E-1 | Diterima, dengan tambahan | Kunci publik harus terbukti asli. Kunci lama tetap disimpan |
| E-2 | Diterima | Kode baru berarti pasangan kunci baru dan kunci data baru |
| E-3 | **Diubah** | Atur ulang kata sandi tidak mengganti kunci. Yang mengganti kunci adalah melepas HP |
| E-4 | Diterima, disederhanakan | Rantai nomor per HP. Server yang dipulihkan dari cadangan tidak dianggap serangan |
| E-5 | Diterima sebagian | Ukuran disamakan. Kunci pemeriksaan terpisah tidak perlu untuk isi catatan |
| E-6 | Arah diterima | Ditinjau lagi di tahap 9. Jenis kuncinya dipilih sejak tahap 2 |

## E-1: melepas HP

**Setuju:** tiap HP dan kode pemulihan punya pasangan kunci. Tanpa itu, kunci baru tidak bisa dititipkan untuk kode pemulihan yang tidak disimpan aplikasi. Pustaka kunci publik pindah ke tahap 2.

**Tambahan yang wajib ada di spesifikasi:**

1. **Kunci publik tidak boleh dipercaya hanya karena datang dari server.** Bila server menyisipkan kunci publiknya sendiri ke daftar, HP akan menyerahkan kunci data baru kepada server. Karena itu, HP hanya membungkus kunci untuk daftar yang disahkan HP pengguna: HP baru masuk lewat QR atau kode pemulihan, dan setiap perubahan daftar ditandatangani HP yang sudah sah.
2. **Tanda tangan, bukan tanda dari kunci data.** HP yang dilepas masih mengenal kunci data lama, jadi kunci itu tidak bisa dipakai membuktikan daftar yang baru.
3. **Kunci data lama tetap diperlukan** sampai semua catatan lama dikunci ulang. Setiap catatan membawa nomor kunci, dan kunci lama disimpan dalam keadaan terkunci oleh kunci yang baru.
4. **Dua HP bisa mengganti kunci bersamaan.** Server hanya menerima satu pengganti untuk tiap nomor kunci. HP yang kalah mengambil daftar terbaru lalu mengulang.
5. **Perubahan yang belum terkirim** dikunci saat akan dikirim, bukan saat dicatat. Jadi HP yang lama offline memakai kunci terbaru.
6. **Server menolak HP yang sudah dilepas,** walau HP itu masih menyimpan sesi lama.

**Batas yang harus ditulis jujur:** catatan yang sudah ada di HP yang dilepas tidak bisa ditarik kembali.

**Calon pustaka:** `@noble/curves` lebih dulu, dengan `react-native-libsodium` sebagai pembanding.

- `@noble/curves` menyediakan X25519 untuk berbagi kunci dan Ed25519 untuk tanda tangan. Pustaka ini ditulis dalam JavaScript, sehingga bisa diuji di tes otomatis tanpa HP. Ada laporan audit dari Trail of Bits (2023) dan Cure53 (2024) di [repositorinya](https://github.com/paulmillr/noble-curves).
- Kekurangannya: pembuatnya menyatakan waktu hitung yang benar-benar tetap sulit dijamin di JavaScript. React Native mungkin juga perlu tambahan sumber angka acak.
- `expo-crypto` yang terpasang punya AES-GCM dengan data tambahan. Saya tidak menemukan fungsi berbagi kunci atau tanda tangan di paket itu.
- Pilihan akhirnya menunggu uji kecil di HP Android: kecepatan, sumber angka acak, dan hasil yang cocok dengan contoh resmi.

## E-2: kode pemulihan baru

**Setuju.** Membuat kode baru menghasilkan pasangan kunci baru dan kunci data baru. Bungkus untuk kode lama dihapus dari server.

- **Keputusan 79 tetap benar di aplikasi:** kode lama tidak bisa dipakai membuka catatan dari server kita.
- **Teks layar jangan menjanjikan lebih.** Orang yang sudah menyalin kode dan data terkuncinya masih bisa membuka salinan itu.
- **Bila kode pernah dipakai orang lain untuk masuk,** kode baru saja tidak cukup. Layar yang sama perlu menampilkan daftar HP dan pilihan melepasnya.

## E-3: atur ulang kata sandi

**Tidak setuju dengan usulannya.** SINK-17 menyatakan catatan langsung terbuka setelah masuk di HP yang masih menyimpannya. Meminta QR atau kode lagi mengubah janji itu.

**Usulan pengganti, tanpa mengubah PRD:**

1. Atur ulang kata sandi mengeluarkan semua HP lain (SINK-13), tetapi tidak mengganti kunci data. Kata sandi memang tidak dipakai membuat kunci itu.
2. HP yang masuk lagi tetap memegang kunci, jadi catatan lama dan baru langsung terbuka.
3. Setelah atur ulang, aplikasi menampilkan daftar HP dan menawarkan melepas HP yang hilang. Melepas HP itulah yang mengganti kunci (E-1).
4. HP yang sudah dilepas perlu QR atau kode pemulihan bila ingin dipakai lagi.

**Penjagaan tambahan:** orang yang menguasai email pengguna bisa masuk akun, tetapi tidak punya kunci. HP yang masih terkunci tidak boleh melepas HP lain atau mengubah daftar kunci. "Mulai baru" (SINK-18) menghapus salinan server, jadi HP lain harus memberi tahu pengguna dan tidak ikut menghapus catatannya.

## E-4: server menahan atau mengulang perubahan

**Setuju, dengan cara yang lebih kecil dari WhatsApp:**

1. Setiap HP memberi nomor urut pada perubahannya. Tiap perubahan juga membawa tanda dari perubahan sebelumnya. Keduanya ada di bagian yang dilindungi.
2. Setiap kiriman menyebut nomor terakhir yang sudah dilihat dari HP lain.
3. HP penerima mengenali nomor yang hilang, terulang, atau bercabang.
4. Penghapusan permanen setelah 30 hari (CAT-6) meninggalkan titik periksa, supaya nomor yang memang sudah dibersihkan tidak dianggap hilang.

**Syarat penting: pemulihan server.** Cadangan dibuat setiap jam, jadi server yang dipulihkan bisa mundur sampai satu jam. HP akan melihatnya seperti perubahan yang ditahan. HP harus mengirim ulang perubahan miliknya lebih dulu, dan baru memberi tahu pengguna bila celahnya tidak tertutup. Hal ini diuji bersama AMAN-6. Karena itu, perubahan yang sudah terkirim tidak langsung dibuang dari HP.

**Batas yang harus ditulis jujur:** bila server menahan semua kiriman terbaru, HP tidak bisa membedakannya dari HP lain yang sedang offline. Menampilkan waktu terakhir tiap HP tersinkron membantu pengguna menyadarinya.

**Untuk PRD:** sudah diputuskan owner pada 27 Desember 2026 (keputusan 83, SINK-21). HP mencoba melengkapi perubahan yang hilang lebih dulu. Bila tetap hilang, aplikasi memberi tahu pengguna dan menyebut HP asalnya. Catatan di HP tidak berubah.

## E-5: ukuran catatan

**Setuju menyamakan ukuran.** Isi catatan diberi tambahan sampai tingkat tetap sebelum dikunci. Angkanya ditetapkan setelah ukuran catatan contoh diukur, termasuk catatan panjang dan catatan yang dibagi ke beberapa kategori.

- **Kunci pemeriksaan terpisah tidak perlu untuk isi catatan,** karena AES-GCM sudah mengenali perubahan. Kunci turunan yang berbeda tetap dipakai untuk tujuan yang berbeda, misalnya catatan dan foto.
- **Setiap penguncian memakai angka acak baru.** Mengulang angka yang sama dengan kunci yang sama merusak perlindungannya. Ini wajib punya tes.
- **Yang tetap terlihat server:** waktu, jumlah perubahan, dan tanda hapus. Foto juga tetap terlihat lebih besar daripada catatan.

## E-6: anggota dompet bersama

Arahnya benar dan sama dengan tambahan pertama di E-1: server tidak boleh menentukan sendiri siapa yang menerima kunci. Rinciannya ditinjau di tahap 9. Pustaka yang dipilih di tahap 2 harus sudah menyediakan tanda tangan, supaya tidak diganti lagi.

## Yang perlu masuk spesifikasi tahap 2

- [ ] Daftar HP yang ditandatangani, dan aturan siapa yang boleh mengubahnya
- [ ] Nomor kunci di setiap catatan, kunci lama yang terkunci oleh kunci baru, dan penggantian yang bertabrakan
- [ ] Atur ulang kata sandi tidak mengganti kunci
- [ ] Nomor urut per HP, titik periksa, pemulihan server, dan pemberitahuan yang menyebut HP asal (SINK-21)
- [ ] Tingkat ukuran dan angka acak yang tidak terulang
- [ ] Nomor versi format di setiap data terkunci
- [ ] Uji kecil pustaka di HP sebelum spesifikasi dikunci

**Pertanyaan untuk owner:** tidak ada yang tersisa dari tinjauan ini. Pemberitahuan perubahan yang hilang (E-4) sudah dijawab lewat keputusan 83.

## Yang belum dicek

- Kecepatan, sumber angka acak, dan pemasangan kedua pustaka di Expo SDK 58.
- Laporan audit `@noble/curves` hanya dibaca kutipannya, bukan seluruhnya.
- Rancangan ini belum diperiksa ahli keamanan. AMAN-9 masih usulan.
