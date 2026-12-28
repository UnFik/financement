# Riset: cara WhatsApp menerapkan enkripsi end-to-end

Dibuat System Analyst, 27 Desember 2026. Bahan untuk spesifikasi tahap 2 (sinkronisasi) dan tahap 9 (dompet bersama).
Keputusan owner yang sudah ada: `KEPUTUSAN.md` nomor 77 sampai 81. Rancangan yang dibandingkan: `USULAN-TEKNOLOGI.md` bagian 5.5.

## Kesimpulan

WhatsApp tidak memakai satu enkripsi untuk semua hal. Chat, sinkron pengaturan, dan cadangan masing-masing punya cara sendiri. Untuk catatan uang, yang cocok ditiru adalah cara sinkron pengaturan (App State Syncing) ditambah pola kunci bertingkat dari cadangannya. Rancangan kita sudah searah, tetapi ada enam hal yang perlu ditutup di spesifikasi.

**Cara membaca dokumen ini.** Isi bagian 1 sampai 5 berasal dari dokumen resmi WhatsApp, kecuali yang disebut lain. Itu penjelasan WhatsApp tentang dirinya sendiri. Bagian 6 adalah temuan peneliti luar. Bagian 7 adalah analisis saya untuk aplikasi kita, bukan pernyataan WhatsApp.

## 1. Gambaran

| Bagian WhatsApp | Cara mengunci | Umur kunci | Cocok untuk catatan uang? |
|---|---|---|---|
| Chat berdua | Signal Protocol, kunci baru untuk tiap pesan | Sekali pakai | Tidak. Catatan harus bisa dibuka bertahun-tahun |
| Grup | Sender Key: tiap anggota punya kunci kirim sendiri | Sampai ada anggota yang keluar | Sebagian, untuk dompet bersama |
| Sinkron pengaturan antar-HP | Kunci dasar yang dimiliki semua perangkat pengguna | Diganti berkala dan saat perangkat dilepas | **Ya, paling dekat** |
| Cadangan chat | Kunci acak, dibuka dengan kata sandi, kunci 64 angka, atau passkey | Tetap | **Ya, untuk kode pemulihan** |

## 2. Chat

```mermaid
sequenceDiagram
  participant A as HP Budi
  participant S as Server WhatsApp
  participant B as HP Sari
  B->>S: Titip kunci publik
  A->>S: Minta kunci publik Sari
  S-->>A: Kunci publik Sari
  Note over A: Hitung rahasia bersama, lalu kunci pesan
  A->>S: Pesan terkunci
  S->>B: Pesan terkunci
  Note over B: Hitung rahasia yang sama, lalu buka pesan
```

- **Kunci rahasia tidak keluar dari HP.** Server hanya menyimpan kunci publik, yaitu kunci yang aman dibagikan.
- **Tiga jenis kunci publik (Curve25519):** identitas jangka panjang, kunci sementara yang diganti berkala, dan kumpulan kunci sekali pakai.
- **Kunci pesan selalu berganti.** Tiap pesan memakai kunci baru, dan setiap balasan menambah bahan rahasia baru. Kunci yang bocor hari ini tidak bisa membuka pesan lama.
- **Isi pesan:** AES-256 mode CBC, ditambah HMAC-SHA256 agar perubahan ketahuan.
- **Banyak perangkat:** pengirim mengunci pesan satu per satu untuk tiap perangkat penerima dan perangkatnya sendiri.
- **Foto dan berkas:** dikunci dengan kunci acak sendiri, lalu diunggah. Kuncinya dikirim di dalam pesan terkunci.

## 3. Menambah dan melepas perangkat

- **QR:** perangkat baru menampilkan kunci publiknya dan satu rahasia sekali pakai. HP utama memindainya. Rahasia itu tidak pernah dikirim ke server.
- **Tanda tangan dua arah:** HP utama menandatangani perangkat baru, dan perangkat baru menandatangani HP utama. Perangkat tanpa tanda tangan yang sah ditolak.
- **Daftar perangkat ditandatangani HP utama** dan kedaluwarsa dalam 35 hari atau kurang.
- **Melepas perangkat:** daftar baru dibuat, dan kunci sinkron wajib diganti.

## 4. Sinkron pengaturan (App State Syncing)

Dipakai untuk sematan chat, nama kontak, pesan berbintang, dan sejenisnya. Isi chat tidak termasuk.

- **Satu kunci dasar, banyak kunci turunan.** Kunci untuk nomor data, isi, dan pemeriksaan keutuhan dipisah.
- **Nomor data disamarkan** dengan HMAC, jadi server tidak bisa menebak data mana yang diubah.
- **Ukuran disamarkan** dengan isian acak.
- **Server tidak bisa diam-diam membuang, menukar urutan, atau mengulang perubahan.** Tiap kiriman membawa nomor versi dan tanda keutuhan, dan seluruh kumpulan data juga punya tanda keutuhan.
- **Kunci diganti** saat perangkat dilepas dan secara berkala, contohnya sebulan sekali. Data lama dikunci ulang bertahap.
- **Kunci baru dikirim hanya ke perangkat yang disahkan HP utama,** lewat jalur terkunci antar-perangkat.

## 5. Cadangan dan pemulihan

Cadangan terenkripsi bersifat pilihan. Bila memakai penyimpanan WhatsApp sendiri, cadangannya selalu terenkripsi ([FAQ WhatsApp](https://faq.whatsapp.com/490592613091019/?cms_platform=android)).

| Cara buka | Cara kerja | Untuk kita |
|---|---|---|
| Kata sandi | Kunci disimpan di perangkat keras khusus (HSM) yang mengunci permanen setelah beberapa kali salah. Terpasang di tujuh pusat data atau lebih | Tidak realistis dengan batas biaya kita |
| Kunci 64 angka | Disimpan pengguna sendiri, tidak ada di server mana pun | **Sama dengan kode pemulihan kita** |
| Passkey (sidik jari, wajah, PIN) | Bahan di HP digabung dengan kunci di server. Salah satu saja tidak cukup | Calon tambahan nanti, belum diperiksa untuk Expo |

- **Kunci bertingkat:** cara buka melindungi kunci pembungkus, kunci pembungkus melindungi kunci utama, lalu kunci utama melindungi isi. Mengganti kata sandi tidak perlu mengunci ulang semua data.
- **Bila cara bukanya hilang,** WhatsApp juga tidak bisa memulihkannya. Ini sama dengan keputusan 77.

## 6. Batas dan kelemahan yang diketahui

- **Anggota grup dikendalikan server.** Peneliti King's College London dan Royal Holloway menulis "The server has full control over group membership", dan perangkat tidak dijamin melihat daftar anggota yang sama. Server yang jahat bisa mencoba menyisipkan anggota. Penelitian yang sama menilai kerahasiaan dan keaslian pesan terpenuhi pada keadaan biasa, dan pelepasan perangkatnya kuat. [Salindia Eurocrypt 2025](https://iacr.org/submit/files/slides/2025/eurocrypt/eurocrypt2025/135/135_slides.pdf)
- **Cadangan berkata sandi.** Analisis formal menilai perlindungannya kuat, tetapi server yang dikuasai penyerang bisa menebak kata sandi lebih banyak daripada perkiraan sebelumnya dalam keadaan tertentu. [IBM Research](https://research.ibm.com/publications/security-analysis-of-the-whatsapp-end-to-end-encrypted-backup-protocol)
- **Tidak semua chat end-to-end.** Menurut dokumen WhatsApp, chat dengan bisnis yang memakai Cloud API tidak digolongkan end-to-end, dan chat itu diberi tanda. Bila Meta AI disebut di sebuah chat, salinan pesan itu saja yang dikirim ke Meta AI. Pesan lain tetap terkunci selama Meta AI bukan anggota chat.
- **Kunci palsu.** Pengguna bisa mencocokkan QR atau 60 angka. Sejak 2023 ada juga pemeriksaan otomatis lewat buku kunci publik yang bisa diaudit pihak luar. [Meta](https://engineering.fb.com/2023/04/13/security/whatsapp-key-transparency/)
- **Komputer kuantum.** Meta mengumumkan pada 21 Desember 2026 bahwa perlindungan tambahan mulai dibagikan untuk chat berdua. Rumus persisnya tidak disebut, dan dokumen teknis versi 10 belum membahasnya. [Meta](https://engineering.fb.com/2026/12/21/security/accelerating-metas-migration-to-post-quantum-cryptography/)

## 7. Perbandingan dengan rancangan kita

### Sudah searah

- QR ditampilkan HP baru, dan rahasianya tidak lewat server.
- Kode pemulihan acak minimal 128 bit, bukan kata sandi akun.
- Nomor akun, nomor catatan, dan versi ikut dilindungi. Paket `expo-crypto` yang terpasang memang punya pilihan `additionalData` untuk itu (dilihat di berkas tipenya, belum diuji di HP).
- Kode keamanan untuk dompet bersama (KEL-21), serupa 60 angka WhatsApp.

### Enam hal yang perlu ditutup

| No. | Celah | Usulan | Kapan |
|---|---|---|---|
| E-1 | Saat satu HP dilepas, kunci data harus diganti. HP yang tersisa dan kode pemulihan perlu menerima kunci baru, padahal aplikasi tidak menyimpan kode itu. Bila HP yang dilepas masih memegang kunci pembungkusnya, penggantian tidak ada gunanya | Beri tiap HP dan kode pemulihan pasangan kunci publik dan rahasia. Kunci data baru dikunci ke kunci publik masing-masing. Akibatnya **pustaka kunci publik diperlukan di tahap 2, bukan tahap 9** | Sebelum spesifikasi tahap 2 |
| E-2 | "Kode lama langsung tidak berlaku" (keputusan 79) hanya benar di server kita. Orang yang sudah menyalin kode dan data terkuncinya masih bisa membukanya | Membuat kode baru juga mengganti kunci data. Teks layar tidak menjanjikan salinan lama ikut terkunci | Tahap 2 |
| E-3 | Atur ulang kata sandi mengeluarkan semua HP lain (SINK-13), sedangkan SINK-17 menjanjikan catatan di HP itu langsung terbuka setelah masuk. Bila kunci ikut diganti, perubahan baru belum bisa dibuka di sana | Catatan yang sudah ada di HP tetap terbuka. Untuk perubahan baru, HP itu disahkan ulang lewat QR atau kode. Perlu ditetapkan di spesifikasi | Tahap 2 |
| E-4 | Server bisa menahan atau mengulang perubahan tanpa ketahuan. SINK-20 baru mencakup data yang rusak atau diubah | Beri nomor urut dan tanda keutuhan pada tiap kiriman dan pada keseluruhan data, lalu bandingkan antar-HP | Tahap 2 |
| E-5 | Ukuran catatan terlihat server dan bisa memberi petunjuk isinya | Samakan ukuran ke beberapa tingkat tetap. Pisahkan kunci turunan untuk isi dan pemeriksaan | Tahap 2 |
| E-6 | Kelemahan grup WhatsApp bisa terulang: server menyisipkan anggota, lalu HP memberinya kunci dompet | HP hanya memberi kunci kepada anggota yang undangannya disahkan HP pemilik. Daftar anggota ditandatangani, dan anggota baru terlihat oleh semua | Tahap 9 |

**Hasil tinjauan Tech Lead Manager, 27 Desember 2026** ([TINJAUAN-ENKRIPSI-E1-E6.md](TINJAUAN-ENKRIPSI-E1-E6.md)). Bila berbeda dengan tabel di atas, hasil tinjauan yang dipakai:

- **E-1 diterima.** Pustaka kunci publik pindah ke tahap 2. Tambahannya: daftar HP ditandatangani HP pengguna, dan kunci lama tetap disimpan dalam keadaan terkunci oleh kunci baru.
- **E-2 diterima.**
- **E-3 diubah.** Usulan di tabel bertentangan dengan SINK-17. Atur ulang kata sandi tidak mengganti kunci, jadi catatan lama dan baru langsung terbuka setelah masuk. Yang mengganti kunci adalah melepas HP.
- **E-4 diterima dengan cara lebih sederhana:** nomor urut per HP. Server yang dipulihkan dari cadangan tidak dianggap serangan. Bila perubahan tetap hilang, pengguna diberi tahu (keputusan 83, SINK-21).
- **E-5 diterima sebagian.** Ukuran disamakan, tetapi kunci pemeriksaan terpisah tidak perlu untuk isi catatan.
- **E-6 arahnya diterima,** dan ditinjau lagi di tahap 9.

### Tidak perlu ditiru

- **Signal Protocol untuk catatan.** Kuncinya sengaja dibuang, sedangkan catatan harus bisa dibuka lagi.
- **HSM di banyak pusat data.** Terlalu mahal, dan kode pemulihan sudah cukup.
- **Buku kunci publik.** Dompet bersama paling banyak 6 orang, jadi mencocokkan kode masih wajar.

### Dua kebiasaan yang layak ditiru

- **Tulis nomor versi cara mengunci di setiap data,** supaya rumusnya bisa diganti nanti, termasuk untuk komputer kuantum.
- **Tandai pengecualian di tempat kejadiannya.** Foto struk yang dibaca AI diberi keterangan di layar foto, bukan hanya di kebijakan privasi.

## 8. Yang belum dicek

- Makalah lengkap penelitian grup ([2025/794](https://eprint.iacr.org/2025/794)) tidak bisa dibuka dari sini. Yang dibaca salindia penulisnya.
- Belum ada kode kita yang diuji. Kecepatan di HP, pustaka kunci publik, dan passkey di Expo belum diperiksa.
- Usulan E-1 sampai E-6 sudah ditinjau Tech Lead Manager, tetapi belum diperiksa ahli keamanan. Pemeriksaan ahli (AMAN-9) masih berupa usulan.

## 9. Sumber utama

- [WhatsApp Encryption Overview, versi 10, 30 Oktober 2026](https://www.whatsapp.com/security/WhatsApp-Security-Whitepaper.pdf): bagian 2, 3, dan 4
- [Security of End-To-End Encrypted Backups, versi 3, 8 Oktober 2026](https://www.whatsapp.com/security/WhatsApp_Security_Encrypted_Backups_Whitepaper.pdf): bagian 5
- [WhatsApp Key Transparency Overview, 22 Agustus 2023](https://www.whatsapp.com/security/WhatsApp-Key-Transparency-Whitepaper.pdf)
