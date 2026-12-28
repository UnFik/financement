# Usulan teknologi dan biaya: aplikasi personal finance

| | |
|---|---|
| Status | **Disetujui owner** pada 24 Desember 2026 (`KEPUTUSAN.md` nomor 51 sampai 53). Enkripsi end-to-end ditambahkan pada 27 Desember 2026 (nomor 77 sampai 81). Belum ada yang dibeli atau didaftarkan |
| Harga | Dibaca dari halaman resmi penyedia pada 24 Desember 2026. Dicek ulang sebelum membeli |
| Kurs | Rp18.442 per US$ ([JISDOR Bank Indonesia, 23 Desember 2026](https://www.bi.go.id/id/statistik/informasi-kurs/jisdor/default.aspx)) |
| Patokan | Server, email, dan AI paling banyak Rp200.000 per bulan selama masa uji (`KEPUTUSAN.md` nomor 50) |
| Dasar | `PRD.md` dan `KEPUTUSAN.md` |

Angka bertanda "perkiraan" adalah hitungan di atas kertas dan belum diukur.

## 1. Ringkasan

**Satu aplikasi untuk Android dan iPhone, satu server kecil di Indonesia, dan layanan AI yang menyatakan tidak menyimpan foto. Biayanya Rp0 selama tahap 1, lalu paling banyak sekitar Rp171.600 per bulan.**

| Bagian | Pilihan | Alasan singkat |
|---|---|---|
| Aplikasi HP | React Native lewat Expo, dengan bahasa TypeScript | Satu kode untuk dua jenis HP, dan bisa langsung dicoba di HP dari laptop ini |
| Catatan di HP | SQLite (basis data dalam satu berkas) yang dienkripsi | Tetap jalan tanpa internet dan tanpa akun |
| Server | Satu program Go dengan SQLite yang dienkripsi | Ringan, jadi cukup di server 2 GB |
| Tempat server | Rumahweb, Indonesia | Catatan pengguna tetap di Indonesia, Rp120.000 per bulan sebelum pajak |
| Cadangan dan email | AWS Jakarta | Perusahaannya berbeda dari tempat server, sekitar Rp8.400 per bulan |
| AI foto struk | SumoPod dengan model DeepSeek, pilihan owner | Dibayar dengan rupiah, menyatakan tidak menyimpan foto, perkiraan Rp11 per foto |

**Yang sudah diputuskan owner**

1. **Teknologi:** susunan di atas, tempat server, dan biayanya disetujui.
2. **Penyedia AI:** SumoPod dengan model DeepSeek. Tiga hal harus terbukti dulu sebelum dipakai di tahap 8 (bagian 4.1).
3. **Batas AI per akun:** 50 foto per bulan.

## 2. Gambaran

```mermaid
flowchart LR
  HP["HP: aplikasi dan catatan"] <-->|"catatan terkunci"| S["Server di Indonesia: Rumahweb"]
  S -->|"salinan terenkripsi, email"| C["AWS Jakarta"]
  S -->|"foto struk, setelah izin"| AI["SumoPod, model DeepSeek"]
  HP -->|"foto struk, kunci sendiri"| P["Penyedia AI pilihan pengguna"]
```

- Tanpa akun, semuanya berhenti di kotak pertama. Aplikasi tetap bisa dipakai penuh, kecuali sinkronisasi, dompet bersama, dan foto struk lewat server.
- Server hanya meneruskan foto. Foto tidak ditulis ke disk, log, atau cadangan server (STRUK-13).
- Catatan dikunci di HP sebelum dikirim. Server menyimpannya tanpa bisa membacanya (bagian 5.5).

## 3. Biaya

### 3.1 Per bulan selama masa uji

| Tahap | Server | Cadangan dan email | AI foto struk | Total |
|---|---:|---:|---:|---:|
| 1. Catat uang | Rp0 | Rp0 | Rp0 | **Rp0** |
| 2 sampai 7 | Rp133.200 | Rp8.393 | Rp0 | **Rp141.593** |
| 8 sampai akhir masa uji | Rp133.200 | Rp8.393 | paling banyak Rp30.000 | **paling banyak Rp171.593** |

- **Sisa dari patokan:** Rp28.407 per bulan.
- **Server:** Paket M, 1 vCPU, 2 GB, 40 GB SSD, Rp120.000 per bulan ditambah PPN 11%. Halaman harganya juga menampilkan "Diskon 50%", tetapi tidak saya hitung. [Rumahweb](https://www.rumahweb.com/vps-indonesia/)
- **Cadangan dan email:** 10 GB dan 1.000 email per bulan, ditambah pajak 11%. Harganya US$0,025 per GB ([daftar harga resmi AWS](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/current/ap-southeast-3/index.json)) dan US$0,16 per 1.000 email ([Amazon SES](https://aws.amazon.com/ses/pricing/)).
- **Bila kurs naik ke Rp22.000:** totalnya menjadi Rp173.212.
- **Server baru disewa** saat tahap 2 siap dipasang. Sebelum itu server cukup dijalankan di laptop.

### 3.2 Tahunan atau sekali bayar, di luar patokan bulanan

| Untuk | Biaya | Kapan |
|---|---|---|
| Domain, untuk alamat server, email atur ulang kata sandi, dan halaman hapus akun | `.com` atau `.id` Rp219.000 per tahun ([Rumahweb](https://www.rumahweb.com/domain-murah/)) | Saat server dipasang di tahap 2 |
| Akun pengembang Google Play | US$25 sekali, sekitar Rp461.050 ([Google](https://support.google.com/googleplay/android-developer/answer/6112435)) | Sebelum uji tertutup |
| Akun pengembang Apple | US$99 per tahun, sekitar Rp1.825.758 ([Apple](https://developer.apple.com/programs/whats-included/)) | Sebelum versi iPhone dibagikan ke penguji |
| Pemeriksaan enkripsi oleh ahli keamanan (AMAN-9), **masih usulan** | **Belum ada harga.** Dibahas lagi sebelum tahap 10 | Sebelum rilis publik |

Bila domain ikut dihitung per bulan dengan PPN, total tertingginya Rp191.850, masih di bawah patokan.

### 3.3 Per foto struk

| Penyedia dan model | Per foto (perkiraan) | 50 foto | Isi Rp30.000 | Foto disimpan penyedia? |
|---|---:|---:|---:|---|
| SumoPod, DeepSeek V4.1 Flash **(dipilih)** | Rp11 | Rp532 | 2.818 foto | Tidak, menurut pernyataan SumoPod |
| Fireworks AI, GLM 5.3 Flash (pengganti) | Rp10 | Rp505 | 2.972 foto | Tidak, kecuali kita menyalakannya |
| DeepInfra, Qwen3-VL-235B (pengganti) | Rp15 | Rp732 | 2.049 foto | Tidak, dengan pengecualian di bawah |
| OpenAI, gpt-6-luna (paling murah) | Rp8 | Rp382 | 3.921 foto | Bisa, sampai 30 hari |

- **Cara menghitung:** foto 1024 x 2048 piksel, 600 token petunjuk, 300 token jawaban. Token adalah satuan hitung AI. Harga dari [DeepInfra](https://deepinfra.com/Qwen/Qwen3-VL-235B-A22B-Instruct), [Fireworks AI](https://fireworks.ai/pricing), dan [OpenAI](https://developers.openai.com/api/docs/pricing).
- **Harga SumoPod belum pasti:** daftar resminya hanya tampil setelah masuk akun. Angka di atas memakai [halaman pihak ketiga](https://pubiway.com/service/lp/sumopod) yang tidak bertanggal, dan sama dengan [harga resmi DeepSeek](https://api-docs.deepseek.com/quick_start/pricing) di luar jam sibuk. Bila harga jam sibuk berlaku, biayanya sekitar Rp21 per foto.
- **Aturan simpan SumoPod:** isi permintaan, termasuk gambar, diproses di memori lalu dibuang dan tidak dipakai melatih AI, juga oleh penyedia di belakangnya. Yang dicatat hanya data pemakaian seperti waktu, model, dan biaya. [Pernyataan SumoPod](https://sumopod.com/zero-data-retention)
- **Pengecualian DeepInfra:** foto bisa disimpan untuk bantuan teknis bila kita mengizinkan, untuk kewajiban hukum, atau untuk menyelidiki penipuan, penyalahgunaan, dan gangguan keamanan. Fotonya tidak dipakai melatih AI. [Ketentuan DeepInfra](https://deepinfra.com/terms)
- **Aturan simpan yang lain:** [Fireworks AI](https://docs.fireworks.ai/guides/security_compliance/data_handling), [OpenAI](https://developers.openai.com/api/docs/guides/your-data).

## 4. Batas AI di jalur server

Kunci API milik pengguna tetap tanpa batas dari aplikasi (AI-2).

| Aturan | Isi |
|---|---|
| Batas per akun | 50 foto per bulan. Kembali penuh tanggal 1 pukul 00.00 WIB |
| Foto gagal dibaca | Tidak mengurangi jatah. Percobaan berulang tetap dibatasi server agar tidak disalahgunakan |
| Batas total semua akun | Rp30.000 per bulan. Setelah tercapai, pembacaan lewat server berhenti sampai tanggal 1 |
| Pengaman terakhir | Saldo SumoPod diisi di depan, jadi tidak ada tagihan susulan. Kunci server juga diberi batas kredit dan hanya boleh memakai satu model ([SumoPod](https://docs.sumopod.com/guides/ai/create-api-key)). Batas kredit itu tidak berulang tiap bulan, jadi hitungan per bulan tetap dilakukan server kita |
| Mengubah angka | Dari server, tanpa memperbarui aplikasi |

- **Cukup untuk masa uji:** 12 penguji yang memakai penuh jatahnya menghasilkan 600 foto, sekitar Rp6.400. Rp30.000 masih cukup bila biaya sebenarnya empat kali perkiraan.
- **Setelah rilis publik:** setiap 1.000 akun yang memakai penuh jatahnya menambah sekitar Rp532.000 per bulan. Angka ini menjadi bahan keputusan P-3 (model biaya).
- **Isi saldo sedikit demi sedikit:** saldo SumoPod [tidak bisa dikembalikan](https://sumopod.com/refund-policy). Pilihan cepatnya mulai US$5 (sekitar Rp92.210), dan jumlah lain bisa diketik sendiri. Mengisi US$5 sekaligus membuat pengeluaran bulan itu sekitar Rp233.800, di atas patokan.

### 4.1 Yang harus terbukti sebelum tahap 8

| Yang dicek | Yang sudah diketahui | Cara memastikan |
|---|---|---|
| SumoPod menerima gambar | Modelnya bisa membaca gambar menurut [DeepSeek](https://api-docs.deepseek.com/guides/vision). [Panduan SumoPod](https://docs.sumopod.com/guides/ai/openai-compatible-api) hanya mencontohkan teks | Tanya SumoPod, lalu uji dengan struk contoh |
| Tempat foto diproses | Tidak disebut di [pernyataan tanpa penyimpanan](https://sumopod.com/zero-data-retention) maupun [kebijakan privasinya](https://sumopod.com/privacy-policy) | Tanya SumoPod. Jawabannya masuk teks izin dan penilaian UU PDP Pasal 56 |
| Ketepatan membaca struk Indonesia | Belum diuji | Uji dengan kumpulan struk contoh, dan target angkanya ditetapkan sebelum uji |

Bila salah satunya gagal, owner diberi kartu keputusan baru dengan pengganti dari tabel 3.3. Aplikasi tidak pindah penyedia diam-diam.

**Pesan siap kirim ke support@sumopod.com, dikirim oleh owner sebelum tahap 8:**

> Halo SumoPod, kami menyiapkan aplikasi yang membaca foto struk belanja lewat API AI SumoPod. Mohon dibantu menjawab:
>
> 1. Model DeepSeek mana yang menerima gambar lewat `/v1/chat/completions`, dan bagaimana cara mengirim gambarnya?
> 2. Siapa yang menjalankan model itu, dan di negara mana gambarnya diproses?
> 3. Apakah ada pernyataan tertulis atau perjanjian pemrosesan data bahwa gambar tidak disimpan dan tidak dipakai melatih AI, termasuk oleh penyedia di belakangnya?
> 4. Berapa isi ulang saldo AI yang paling kecil?

## 5. Kenapa pilihan ini

### 5.1 Aplikasi HP: Expo dan React Native

- **Cocok karena:** satu kode untuk Android 7 ke atas dan iOS 16.4 ke atas ([Expo](https://docs.expo.dev/versions/latest/)), dan alatnya sudah lulus uji di laptop ini.
- **Yang perlu diwaspadai:** Expo Go, aplikasi untuk mencoba, tidak mendukung enkripsi basis data. Expo Go hanya untuk data contoh. Catatan sungguhan menunggu aplikasi yang dirakit sendiri, dan aplikasi itu memeriksa enkripsinya sebelum menyimpan apa pun. [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/)

### 5.2 Server: satu program dan satu basis data

- **Cocok karena:** hemat memori, mudah dipindah, dan pola offline lebih dulu lalu sinkron sudah kamu pilih pada 21 Desember.
- **Cara sinkron:** setiap perubahan di HP masuk antrean dengan nomor unik. Bila pengiriman terulang, server mengenalinya, jadi catatan tidak ganda. Bila dua HP mengubah catatan yang sama, kedua versi disimpan sampai pengguna memilih (SINK-5).
- **Bila pengguna sudah banyak:** SQLite bisa diganti PostgreSQL. Aplikasi di HP tidak ikut berubah.

### 5.3 Tempat server dan cadangan: dua perusahaan berbeda

- **Pelajaran dari Biznet Gio:** layanannya terkena ransomware (data dikunci peretas) sejak 14 Desember 2026, termasuk cadangan internalnya. [Kompas](https://tekno.kompas.com/read/2026/12/15/12425977/biznet-gio-cloud-tumbang-lebih-dari-24-jam-ceo-ungkap-kena-ransomware), [detikINET](https://inet.detik.com/security/d-8801640/neo-lite-biznet-gio-mulai-pulih-usai-ransomware-ini-status-layanan-lain)
- **Karena itu:** cadangan ditaruh di AWS Jakarta, dienkripsi sebelum dikirim, dan dikunci agar tidak bisa dihapus selama masa simpan ([Object Lock](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html)). Pemulihannya diuji sungguhan (AMAN-6).
- **Usulan jadwal:** cadangan setiap jam. Bila server hilang, yang mungkin ikut hilang di server paling banyak perubahan satu jam terakhir. Catatan di HP tetap ada.

### 5.4 Pilihan lain yang dicek

| Bagian | Pilihan lain | Kenapa bukan itu |
|---|---|---|
| Aplikasi HP | Kotlin dan Swift terpisah | Setiap fitur dibuat dua kali, dan versi iPhone perlu Mac |
| Server siap pakai | Firebase Firestore | Bila dua HP mengubah catatan yang sama, perubahan terakhir menimpa yang lama. Ini melanggar SINK-5. [Firebase](https://firebase.google.com/docs/firestore/manage-data/enable-offline) |
| Server siap pakai | Supabase | Lokasi terdekat Singapura, dan paket yang tidak dijeda US$25 (sekitar Rp461.050) per bulan. [Harga](https://supabase.com/pricing), [lokasi](https://supabase.com/docs/guides/platform/regions) |
| Sinkronisasi siap pakai | PowerSync | Tetap perlu basis data server lain, dan dukungan untuk Expo Go masih tahap awal. [PowerSync](https://docs.powersync.com/client-sdks/frameworks/expo-go-support) |
| Tempat server | Nevacloud, Jakarta | **Cadangan yang layak.** Rp97.680 per bulan dengan PPN bila dibayar setahun di depan (Rp1.172.160). Rumahweb dipilih karena bisa dibayar bulanan dan mencantumkan sertifikat keamanan ISO 27001. [Nevacloud](https://nevacloud.com/en/cheap-vps/) |
| Tempat server | AWS Lightsail, Jakarta | Paket 2 GB sekitar Rp245.647 per bulan dengan pajak, di atas patokan. [Lightsail](https://aws.amazon.com/lightsail/pricing/) |
| Email | Resend | Gratis sampai 3.000 email per bulan, tetapi alamat email pengguna diproses di luar negeri. [Resend](https://resend.com/pricing) |
| AI foto struk | DeepSeek langsung, tanpa SumoPod | Datanya disimpan di Tiongkok dan bisa dipakai melatih AI, jadi melanggar PRIV-4. [Kebijakan DeepSeek](https://cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html) |
| AI foto struk | Model di dalam Indonesia | Yang ada di AWS Jakarta berakhir 25 April 2027, jadi belum tentu masih ada di tahap 8. [AWS](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-moonshot-ai-kimi-k2-5.html) |

Flutter tidak dibandingkan lebih jauh, karena alat Expo sudah siap di laptop ini dan belum ada kebutuhan PRD yang terlihat tidak bisa dipenuhinya.

### 5.5 Enkripsi end-to-end

Diputuskan owner pada 27 Desember 2026 (`KEPUTUSAN.md` nomor 77). Rancangan ini belum dibuat dan belum diuji. Rincian akhirnya ditulis di OpenSpec tahap 2.

```mermaid
flowchart LR
  A["HP lama: catatan dikunci"] -->|"isi terkunci"| S["Server: tidak bisa membaca"]
  S -->|"isi terkunci"| B["HP baru: catatan dibuka"]
  A -.->|"kunci data, lewat pindai QR"| B
  K["Kode pemulihan milik pengguna"] -.->|"bila HP lama hilang"| B
```

| Bagian | Rancangan |
|---|---|
| Pola yang ditiru | Cara WhatsApp menyamakan pengaturan antar-perangkat (App State Syncing), bukan cara chatnya. Kunci chat dipakai sekali lalu dibuang, sedangkan catatan uang harus bisa dibuka bertahun-tahun. [Dokumen WhatsApp](https://www.whatsapp.com/security/WhatsApp-Security-Whitepaper.pdf) |
| Kunci data | Acak 256 bit, dibuat di HP, disimpan di tempat aman HP. Tidak pernah dikirim dalam keadaan terbuka |
| Mengunci catatan | AES-256-GCM lewat `expo-crypto`. Nomor akun, nomor catatan, dan versi dasar ikut dilindungi, jadi server tidak bisa menukar isi dua catatan tanpa ketahuan (SINK-20) |
| Kode pemulihan | Acak, minimal 128 bit. Server menyimpan kunci data yang terkunci oleh kode ini, bukan kodenya |
| HP baru | QR berisi rahasia sekali pakai yang berumur pendek. HP lama memindainya, lalu mengirim kunci data yang terkunci oleh rahasia itu |
| Kata sandi akun | Hanya untuk masuk. Tidak dipakai membuat kunci data, karena kata sandi buatan pengguna terlalu lemah untuk itu dan server menerimanya saat masuk |
| Dompet bersama (tahap 9) | Satu kunci per dompet, dikunci terpisah untuk tiap anggota dengan kunci publiknya. Diganti saat anggota keluar. Polanya serupa [Bitwarden](https://bitwarden.com/help/bitwarden-security-white-paper/) |

**Yang tetap terlihat server:** email, nomor akun dan nomor catatan, versi, waktu, ukuran, tanda hapus, serta anggota dan peran di dompet bersama. Ini cukup untuk mengenali kiriman ganda, menemukan bentrok, dan menegakkan peran.

**Akibatnya untuk rancangan yang lain**

- Server tidak bisa memeriksa nominal atau saldo. Semua hitungan dan pemeriksaan isi dilakukan di HP.
- Uji pulih cadangan (AMAN-6) membandingkan jumlah catatan di server. Saldonya dibandingkan di HP yang memegang kunci.
- Jumlah catatan di akun untuk SINK-7 dihitung HP setelah catatan terbuka.
- Nama anggota tidak ditulis di dalam isi terkunci, agar KEL-11 bisa melepas nama. Catatan cukup menyimpan nomor anggota.
- Setoran bersama memerlukan tanda yang terlihat server bahwa hanya pelakunya boleh mengubah (KEL-15).
- Isi tabel berubah mengikuti versi aplikasi. Isi terkunci membawa nomor versi format, karena server tidak bisa mengubahnya lewat migrasi.

**Diputuskan di spesifikasi, bukan sekarang**

- Tahap 2: penggantian kunci data saat sebuah HP dilepas, cara mengenali server yang menahan perubahan, serta bentuk dan panjang kode pemulihan.
- Tahap 9: cara nama dompet tampil di undangan sebelum diterima (KEL-2), cara anggota baru menerima kunci saat HP pemilik sedang offline, dan pustaka kunci publik. Calonnya `react-native-libsodium` atau `@noble/curves`, dan keduanya belum diuji di proyek ini.

## 6. Di mana data disimpan

| Data | Tempat | Keluar dari Indonesia? |
|---|---|---|
| Catatan uang tanpa akun | Hanya di HP | Tidak |
| Catatan uang dengan sinkronisasi | HP, dan server Rumahweb dalam keadaan terkunci | Tidak |
| Kunci data dan kode pemulihan | Kunci data di tempat aman HP. Kode pemulihan disimpan pengguna | Tidak dari sisi kita |
| Cadangan server | AWS Jakarta, terenkripsi sebelum dikirim | Tidak |
| Email akun | Server, dan AWS Jakarta saat mengirim email | Tidak dari sisi kita. Setelah terkirim, mengikuti layanan email pengguna |
| Foto struk, jalur server | Lewat memori server, lalu SumoPod | **Dianggap ya, dan hanya setelah pengguna mengizinkan.** SumoPod belum menyebut tempat prosesnya |
| Foto struk, kunci sendiri | Langsung dari HP ke penyedia pilihan pengguna | Mengikuti penyedia itu |
| Kunci API pengguna | Tempat aman di HP itu | Tidak |

**Yang perlu diketahui:** sejak keputusan 77, pengelola server tidak bisa membuka catatan yang disinkronkan. Akibatnya, bila semua HP dan kode pemulihan hilang, catatannya hilang permanen. Email dan keterangan di bagian 5.5 tetap terlihat server, dan foto struk lewat server tetap harus dibaca AI. Kebijakan privasi menyebut semua ini dengan jujur (PRIV-7).

## 7. Perubahan kecil setelah disetujui

| Tempat | Sekarang | Menjadi |
|---|---|---|
| Layar Izin foto struk, jalur server | "Dibaca di server aplikasi" | "Dibaca lewat server aplikasi oleh SumoPod dengan model DeepSeek", lalu "Bisa diproses di luar Indonesia" dan "SumoPod menyatakan tidak menyimpan foto". Tempat prosesnya ditulis pasti setelah SumoPod menjawab |
| Layar Batas pemakaian | "Tersedia lagi 22 Des, pukul 07.00" | "50 foto bulan ini sudah terpakai. Tersedia lagi 1 Jan" |
| Layar yang sama, saat batas total tercapai | Belum ada | "Pembacaan struk lewat server sedang penuh. Tersedia lagi 1 Jan", dengan pilihan isi manual atau kunci sendiri |
| `PRD.md` | STRUK-9, STRUK-14, AI-2, P-7 | Sudah ditambah nama penyedia, angka batas, dan penjelasan batas total |

Bila penyedia AI diganti, izinnya diminta lagi. Aplikasi tidak pindah penyedia diam-diam.

## 8. Risiko

| Risiko | Cara mengurangi |
|---|---|
| AI salah membaca struk Indonesia | Sebelum tahap 8, model DeepSeek di SumoPod diuji dengan kumpulan struk contoh, bersama penggantinya. Pengguna tetap memeriksa hasilnya (STRUK-1) |
| SumoPod tidak menerima gambar, atau tempat prosesnya tidak bisa diterima | Dipastikan sebelum tahap 8 (bagian 4.1). Penggantinya sudah disiapkan |
| Model atau harga AI berubah sebelum tahap 8 | Dua jalur memakai format yang sama, jadi penyedia bisa diganti tanpa membuat ulang fitur |
| Tagihan AWS tidak punya batas keras | Akses server ke AWS hanya untuk satu tempat cadangan dan satu pengirim email, ditambah peringatan biaya dan verifikasi dua langkah |
| Telat membayar server | Rumahweb menghentikan server pada tanggal jatuh tempo dan menghapusnya 7 hari kemudian. Dipasang pengingat, dan cadangan ada di perusahaan lain |
| Kunci cadangan hilang | Cadangan tidak bisa dibuka lagi. Owner menyimpan kuncinya di pengelola kata sandi, bukan hanya di server |
| Semua HP dan kode pemulihan pengguna hilang | Catatannya tidak bisa dibuka lagi, dan kita tidak bisa membantu. Langkah menyimpan kode dibuat wajib, dan kode baru bisa dibuat selama masih ada HP yang aktif |
| Kesalahan pada kode enkripsi | Pakai pustaka yang sudah teruji, jangan membuat cara sendiri. Diuji dengan dua HP di tahap 2. Pemeriksaan ahli sebelum rilis publik masih usulan (AMAN-9) |
| Kode hanya ada di laptop ini | Bila laptop rusak, kode hilang. Perlu keputusan tempat salinan kode di awal tahap 1 |
| Apple menolak aplikasi | Belum berubah dari PRD bagian 6.1. Android dikerjakan lebih dulu (P-2) |

## 9. Yang hanya bisa dilakukan owner

| Kapan | Yang dilakukan | Biaya |
|---|---|---|
| Sekarang | Tidak ada. Folder kode dibuat di laptop dan tahap 1 dimulai | Rp0 |
| Tahap 1 | Mencoba aplikasi di HP lewat Expo Go, dengan data contoh | Rp0 |
| Sebelum mencatat data sungguhan | Masuk ke akun Expo supaya aplikasi uji Android bisa dirakit lewat layanan build Expo (keputusan 82). Sudah dilakukan pada 27 Desember 2026 | Rp0 dengan paket gratis |
| Tahap 2 | Memilih nama produk untuk domain, lalu membuat akun Rumahweb dan AWS | Lihat bagian 3 |
| Sebelum rilis publik | Memutuskan apakah enkripsi diperiksa ahli keamanan (AMAN-9, masih usulan) | Belum ada harga |
| Sebelum tahap 8 | Mengirim pesan di bagian 4.1, membuat akun SumoPod, mengisi saldo sedikit demi sedikit, dan menyiapkan struk contoh | Termasuk Rp30.000 per bulan |
| Sebelum uji tertutup | Memutuskan penerbit (P-1) dan membuat akun Google Play | Sekitar Rp461.050 sekali |
| Sebelum versi iPhone dibagikan | Membuat akun Apple dan mengizinkan perakitan di cloud, karena laptop ini bukan Mac | Sekitar Rp1.825.758 per tahun |

Sebelum data pengguna nyata diproses, penilaian dampak UU PDP harus selesai (PRD 5.2).

## 10. Belum dicek

- PPN dan arti "Diskon 50%" di Rumahweb, serta jenis virtualisasi servernya.
- Harga resmi, kurs, isi ulang terkecil, dan biaya isi ulang di SumoPod, serta tiga hal di bagian 4.1.
- Isi ulang minimum, pajak, dan biaya kartu di DeepInfra dan Fireworks AI.
- Biaya per foto dan ketepatan membaca dengan struk Indonesia sungguhan.
- Pemakaian memori server. Catatan proyek lama memperkirakan 300 sampai 450 MB, belum diukur.
- Persetujuan AWS agar server boleh mengirim email ke semua alamat. Akun baru dibatasi 200 email per hari ke alamat yang sudah diverifikasi. [AWS](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html)
- Sikap Apple terhadap aplikasi pencatat uang dan kunci API milik pengguna.
- Semua hal yang perlu dicoba di HP sungguhan.
- Enkripsi end-to-end di HP: kecepatan mengunci ribuan catatan, pemindaian QR, dan paket kamera yang diperlukan.
- Biaya pemeriksaan ahli keamanan.

## 11. Rincian untuk tim

Rincian akhirnya ditulis di OpenSpec sebelum kode dibuat.

| Bagian | Pilihan | Catatan |
|---|---|---|
| Aplikasi | Expo SDK 58, React Native 0.88.2, React 19.3.0, TypeScript 6.0.3, [Expo Router](https://docs.expo.dev/router/introduction/) | Versi yang sudah lulus uji di laptop ini |
| Basis data HP | `expo-sqlite` dengan SQLCipher | Wajib memeriksa `PRAGMA cipher_version`. Expo Go mengabaikan kuncinya tanpa pesan |
| Kunci dan sesi di HP | [`expo-secure-store`](https://docs.expo.dev/versions/latest/sdk/securestore/), [`expo-local-authentication`](https://docs.expo.dev/versions/latest/sdk/local-authentication/) | Face ID perlu aplikasi rakitan sendiri |
| Notifikasi | [`expo-notifications`](https://docs.expo.dev/versions/latest/sdk/notifications/) | Pengingat tagihan dan anggaran dijadwalkan di HP. Notifikasi dompet bersama lewat Google dan Apple baru di tahap 9, tanpa nominal (KEL-13) |
| Foto | [`expo-image-picker`](https://docs.expo.dev/versions/latest/sdk/imagepicker/), [`expo-image-manipulator`](https://docs.expo.dev/versions/latest/sdk/imagemanipulator/) | Izin mikrofon bawaan dimatikan. Foto dikecilkan sebelum dikirim, dan tes membuktikan data lokasinya hilang |
| Bahasa | [`expo-localization` dan `i18n-js`](https://docs.expo.dev/guides/localization/) | Semua teks di satu berkas bahasa (UMUM-6) |
| Uang | Bilangan bulat dalam satuan terkecil dan kode mata uang | UANG-1 sampai UANG-7 |
| Sinkronisasi | Antrean kirim di HP, nomor unik per perubahan, nomor urut di server. Isi dikunci sebelum masuk pengiriman | SINK-1 sampai SINK-21 |
| Enkripsi end-to-end | AES-256-GCM lewat [`expo-crypto`](https://docs.expo.dev/versions/latest/sdk/crypto/) | Paketnya sudah terpasang, dan fungsinya terlihat di berkas tipenya. Belum diuji di HP. Lihat bagian 5.5 |
| Server | [Go 1.27.5](https://go.dev/dl/) versi 64-bit | Laptop masih memakai 1.26.5 versi 32-bit. Versi zip tidak perlu hak administrator |
| Basis data server | [`ncruces/go-sqlite3`](https://pkg.go.dev/github.com/ncruces/go-sqlite3) dengan enkripsi berkas, atau [`modernc.org/sqlite`](https://pkg.go.dev/modernc.org/sqlite) di atas disk terenkripsi | Dipilih lewat uji kecil di tahap 2 |
| Migrasi dan kueri | [goose](https://pkg.go.dev/github.com/pressly/goose/v3), [sqlc](https://docs.sqlc.dev/en/latest/reference/language-support.html) | Dukungan SQLite di sqlc masih Beta |
| Kata sandi | Argon2id, minimal 19 MiB, 2 putaran, 1 jalur ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)) | Tautan atur ulang sekali pakai, 1 jam |
| Cadangan | [`VACUUM INTO`](https://www.sqlite.org/lang_vacuum.html), lalu [restic](https://restic.readthedocs.io/en/stable/030_preparing_a_new_repo.html) atau [age](https://pkg.go.dev/filippo.io/age) | age memakai kunci publik, jadi server bisa membuat cadangan tanpa bisa membukanya |
| AI | Satu petunjuk dan satu bentuk jawaban untuk dua jalur, format Chat Completions. Jalur server memakai `https://ai.sumopod.com/v1` | Di jalur server, petunjuknya milik server, jadi server tidak bisa dipakai untuk hal lain. Mode berpikir DeepSeek dimatikan agar biayanya tidak naik. Log hanya berisi waktu, status, dan jumlah token |
| Statistik dan laporan galat | Tanpa layanan pihak ketiga selama masa uji | PRIV-1 |
| Tes | [`jest-expo`](https://docs.expo.dev/develop/unit-testing/), tes bawaan Go, uji hak akses langsung ke server | AMAN-2 |
| Repo | `C:\Users\acer\Projects\personal-finance`, berisi `mobile`, `server`, `openspec`, dan `docs` | Lokal saja, tanpa push |
