# Riset praktik implementasi: data, server, sinkronisasi, keamanan

Backend Developer, 25 Desember 2026. Riset saja: tidak ada kode, spesifikasi, atau keputusan yang diubah.
Acuan: `USULAN-TEKNOLOGI.md` bagian 11, `PRD.md`, dan kode di commit `85664ee`.

**Kesimpulan:** teknologi yang disetujui tetap layak dipakai. Ada tiga hal yang perlu dibereskan sebelum sinkronisasi dibangun (kategori bawaan, antrean kirim, tanda hapus) dan satu aturan yang berbeda dari standar terbaru (panjang kata sandi).

Tanda: **[Sumber]** = tertulis di dokumen yang ditautkan. **[Kesimpulan saya]** = penilaian dari sumber dan kode, belum diuji.

## 1. Temuan yang memengaruhi rencana

### 1.1 Kategori bawaan akan ganda saat dua HP digabung
- Kode memberi nomor acak untuk setiap kategori bawaan (`mobile/src/data/categories/categoryRepository.ts:54`, `newId` = `randomUUID` di `mobile/src/data/openData.ts:41`). Jadi "Makan" di HP A dan HP B punya nomor berbeda.
- Tabel juga melarang dua kategori dengan jenis dan `built_in_key` yang sama. **[Kesimpulan saya]** Penggabungan (SINK-7) akan ditolak basis data, atau catatan menunjuk ke kategori yang salah, kecuali ditangani.
- **Saran:** pakai nomor tetap untuk kategori bawaan, misalnya `expense:food`. Paling murah dikerjakan sebelum ada data nyata. Pilihan lain: cocokkan lewat `built_in_key` saat menggabungkan.
- Di server, kunci tabel harus memuat akun dan nomor catatan, karena nomor tetap itu sama untuk semua pengguna.

### 1.2 Riwayat yang ada belum bisa menjadi antrean kirim
- `change_log` menyimpan isi sebelum dan sesudah, tetapi belum punya nomor unik per perubahan, versi server yang menjadi dasar, dan status terkirim.
- **Saran:** buat tabel antrean terpisah di tahap 2, ditulis dalam transaksi yang sama dengan catatannya. Riwayat untuk pengguna dan antrean kirim punya umur yang berbeda.

### 1.3 Hapus permanen setelah 30 hari perlu jejak
- `removeExpiredRecords` (`mobile/src/data/records/trash.ts:79`) menghapus catatan sekaligus riwayatnya. Bila itu terjadi sebelum terkirim, HP lain tidak pernah tahu.
- **[Sumber]** Server harus mengembalikan "IDs of all records that were deleted on the server since lastPulledAt" ([WatermelonDB](https://watermelondb.dev/docs/Sync/Backend)).
- **Saran:** simpan tanda hapus kecil (nomor catatan dan versi, tanpa isi), dan jangan membersihkan perubahan yang belum terkirim.

### 1.4 Kata sandi minimal 8 berbeda dari standar terbaru
- SINK-12 (ditandai [Owner]) menetapkan minimal 8 karakter.
- **[Sumber]** NIST: kata sandi sebagai satu-satunya pengaman harus "a minimum of 15 characters in length". Angka 8 hanya untuk yang memakai pengaman kedua ([NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html)). OWASP juga menyebut di bawah 15 lemah bila tanpa pengaman kedua ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)).
- NIST ditulis untuk layanan pemerintah AS, jadi bukan kewajiban bagi aplikasi ini.
- **Perlu keputusan owner** sebelum tahap 2. Saran saya: 15, dengan anjuran memakai kalimat dan boleh menempel dari pengelola kata sandi. Aturan tanpa wajib simbol sudah sesuai NIST.

### 1.5 Pilihan penggerak basis data server berubah
| | `ncruces/go-sqlite3` 0.39.0 | `modernc.org/sqlite` 1.64.0 |
|---|---|---|
| Enkripsi berkas | Ada: [adiantum](https://github.com/ncruces/go-sqlite3/blob/main/vfs/adiantum/README.md), [xts](https://github.com/ncruces/go-sqlite3/blob/main/vfs/xts/README.md) | Baru ada sejak 1 Desember 2026: [xts](https://pkg.go.dev/modernc.org/sqlite/vfs/xts) |
| Mode WAL bersama enkripsi | Ada, dan [diuji di repositorinya](https://github.com/ncruces/go-sqlite3/blob/main/vfs/tests/mptest/mptest_test.go) | Belum di versi rilis. Tercatat di [daftar perubahan](https://gitlab.com/cznic/sqlite/-/blob/master/CHANGELOG.md) untuk 1.64.1, yang belum terbit saat dicek |
| Mendeteksi berkas yang diubah orang | Tidak | Tidak |
| Catatan | Memori per koneksi lebih besar | Windows 32-bit sudah ditinggalkan, didukung sampai 12 Januari 2027 |

- WAL = mode tulis SQLite yang membuat pembaca tidak menunggu penulis.
- **Saran:** mulai uji tahap 2 dari `ncruces` dengan adiantum. Ukur memori dan kecepatan di batas 2 GB, lalu bandingkan dengan `modernc`.
- Pasang Go 64-bit dahulu. Laptop ini masih memakai `go1.26.5 windows/386`, dan `ncruces` hanya menyebut pengujian Windows 64-bit.

### 1.6 Kunci cadangan: age lebih cocok daripada restic
- **[Sumber]** Pembersihan restic memerlukan "full read, write and delete access to the repository" ([restic](https://restic.readthedocs.io/en/stable/060_forget.html)). Itu berlawanan dengan tujuan cadangan yang tidak bisa dihapus dari server.
- **[Kesimpulan saya]** Untuk satu berkas kecil per jam, satu berkas `VACUUM INTO` yang dienkripsi age lalu diunggah lebih sederhana. Server cukup memegang kunci publik, jadi tidak bisa membuka cadangannya sendiri.
- Kunci pembuka harus disimpan di luar server, minimal di dua tempat. Bila hilang, semua cadangan tidak terbaca.

### 1.7 SumoPod belum terbukti menerima foto
- **[Sumber]** Skema resminya hanya menyebut isi pesan berupa teks (`content: type: string`) ([skema SumoPod](https://docs.sumopod.com/api/ai/1.0.0/schema.yaml)). DeepSeek sendiri mencantumkan dukungan gambar untuk `deepseek-flash` ([DeepSeek](https://api-docs.deepseek.com/quick_start/pricing)).
- Artinya belum pasti, bukan pasti gagal. Uji dengan struk contoh sebelum tahap 8.
- SumoPod memungkinkan batas kredit dan pembatasan model per kunci. Pakai keduanya sebagai pengaman kedua untuk batas Rp30.000.

## 2. Data di HP

| Praktik | Sumber | Keadaan sekarang |
|---|---|---|
| Pastikan enkripsi benar-benar aktif sebelum memakai kunci | [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) | Sudah |
| Kunci acak 64 heksadesimal | [SQLCipher](https://www.zetetic.net/sqlcipher/sqlcipher-api/) | Sudah |
| Nilai dikirim terpisah dari perintah SQL | [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/): `execAsync()` "does not escape parameters" | Sudah di penghubung basis data |
| Transaksi tulis memakai `BEGIN IMMEDIATE` | [SQLite](https://www.sqlite.org/rescode.html) | Sudah, dengan antrean satu koneksi |
| Tabel ketat, pemeriksaan nilai, indeks teruji | Pola di kode | Sudah |
| `PRAGMA optimize` setelah perubahan tabel | [SQLite](https://www.sqlite.org/pragma.html): "All applications should run" | Belum, prioritas rendah |
| Mode WAL | Contoh Expo memakainya | Tidak disetel, **saran: biarkan** |

- **Mengapa WAL di HP dibiarkan [Kesimpulan saya]:** aplikasi hanya memakai satu koneksi, jadi manfaat utamanya kecil. Ubah hanya bila pengukuran di HP menunjukkan penyimpanan lambat. Dengan `synchronous=NORMAL`, SQLite juga menyebut transaksi terakhir "might roll back following a power loss".
- **Kesalahan WAL yang diketahui:** SQLite memperbaiki risiko kerusakan data yang jarang terjadi di versi 3.51.3 ([SQLite](https://www.sqlite.org/wal.html)). SQLCipher di proyek memakai SQLite 3.53.3, jadi sudah termasuk.
- **iOS:** kunci di penyimpanan aman tetap ada setelah aplikasi dihapus ([Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)). Uji pasang ulang dan pemulihan cadangan iPhone di perangkat asli.
- **Kunci saat layar terkunci:** kode memakai setelan bawaan. Sinkronisasi di latar belakang mungkin tidak bisa membaca kunci. Mulailah dengan sinkronisasi saat aplikasi dibuka.

## 3. Sinkronisasi (tahap 2)

1. **Kirim aman diulang.** Setiap perubahan punya nomor unik. Server menyimpan nomor dan hasilnya dalam transaksi yang sama. Nomor sama dengan isi berbeda ditolak ([Stripe](https://docs.stripe.com/api/idempotent_requests), [draf IETF](https://www.ietf.org/archive/id/draft-ietf-httpapi-idempotency-key-header-07.txt)). Stripe menghapus nomor setelah minimal 24 jam. HP kita bisa offline berminggu-minggu, jadi simpan jauh lebih lama **[Kesimpulan saya]**.
2. **Pakai nomor urut server, bukan jam.** Tentang waktu perubahan terakhir: "This can't be done correctly, and we strongly advise against trying" ([Replicache](https://doc.replicache.dev/strategies/global-version)). Ini mendukung rancangan kita.
3. **Deteksi bentrok dari versi dasar.** HP mengirim versi server yang terakhir dilihat. Bila berbeda, server menyimpan kedua versi (SINK-5, SINK-6). Pola umum "last write wins" di [panduan Android](https://developer.android.com/topic/architecture/data-layer/offline-first) jangan dipakai karena melanggar SINK-5.
4. **Kirim dan ambil bertahap.** Batasi jumlah per permintaan, dan simpan penanda posisi bersama datanya dalam satu transaksi.
5. **Satu perubahan rusak tidak boleh menghentikan semuanya.** WatermelonDB memperingatkan soal "permanently unsyncable app". Tandai perubahan itu dan tampilkan kepada pengguna.
6. **Coba lagi dengan jeda yang makin panjang dan acak.** Berhenti saat sesi tidak sah.
7. **Latar belakang hanya bonus.** Android minimal 15 menit dan iOS menentukan sendiri waktunya ([Expo Background Task](https://docs.expo.dev/versions/latest/sdk/background-task/)). Jangan menjanjikan sinkronisasi seketika.

**Uji wajib:** koneksi putus setelah server menyimpan tetapi sebelum HP menerima jawaban, kirim ganda bersamaan, urutan terbalik, jam HP salah, dan ubah melawan hapus.

## 4. Server Go (tahap 2)

- **Susunan:** satu program, paket di `internal/` ([Go](https://go.dev/doc/modules/layout)). Mulai dari `net/http` bawaan tanpa kerangka tambahan.
- **Batas waktu dan ukuran:** isi `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, `IdleTimeout`, dan `MaxBytesReader`. Tanpa nilai, "there will be no timeout" ([net/http](https://pkg.go.dev/net/http)).
- **Berhenti dengan rapi:** `Shutdown` menunggu permintaan yang berjalan. Beri batas waktu.
- **SQLite:** satu koneksi tulis dan beberapa koneksi baca, WAL, `BEGIN IMMEDIATE`, `busy_timeout`, `foreign_keys` di setiap koneksi. SQLite "will only allow one writer at any instant" ([SQLite](https://www.sqlite.org/whentouse.html)), cukup untuk skala uji ini **[Kesimpulan saya]**.
- **Daya tahan:** pakai `synchronous=FULL` di server. Jangan menjawab "tersimpan" untuk data yang bisa hilang saat listrik mati.
- **Migrasi:** goose menyatu dengan program lewat `NewProvider` dan `embed` ([goose](https://pressly.github.io/goose/reference/provider/)). Buat cadangan sebelum migrasi.
- **sqlc:** dukungan SQLite masih Beta ([sqlc](https://docs.sqlc.dev/en/latest/reference/language-support.html)). Kunci versinya dan uji semua kueri di SQLite asli.
- **Log:** `slog` dengan daftar kolom yang diizinkan. Jangan mencatat isi permintaan, nominal, nama, email, atau token (PRIV-1).
- **Pemeriksaan:** `go vet`, `go test -race`, dan [`govulncheck`](https://go.dev/doc/security/best-practices). Go 1.27.5 berisi perbaikan keamanan `net/http` dan JSON ([rilis Go](https://go.dev/doc/devel/release)), jadi jangan memakai versi di bawahnya.

## 5. Akun dan keamanan

- **Kata sandi:** Argon2id 19 MiB, 2 putaran, 1 jalur masih sesuai [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Batasi perhitungan bersamaan, karena setiap login memakai 19 MiB dari 2 GB.
- **Sesi:** token acak yang bisa dicabut, disimpan di SecureStore. Server hanya menyimpan hash SHA-256 ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)). Ini lebih mudah dicabut seketika daripada JWT (token mandiri) dan cocok dengan SINK-13 dan AMAN-8 **[Kesimpulan saya]**.
- **Lupa kata sandi:** jawaban dan waktu respons sama, tautan sekali pakai, dibatasi per akun, dan "Don't automatically log the user in" ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)). Simpan hanya hash tautannya.
- **Akses antar pengguna:** periksa "in every function that uses an input from the client to access a record" ([OWASP API1](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/)). Setiap kueri wajib membawa nomor akun. Uji A melawan B untuk setiap jenis data (AMAN-2).

## 6. Hosting, cadangan, email

- **Rahasia:** pakai `LoadCredential=`. Systemd menyebut variabel lingkungan "not suitable for passing secrets" ([systemd](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html)). Jalankan sebagai pengguna biasa dengan `NoNewPrivileges=` dan `ProtectSystem=strict`.
- **HTTPS:** Caddy mengurus dan memperbarui sertifikat otomatis ([Caddy](https://caddyserver.com/docs/automatic-https)). Hanya port web yang dibuka, SSH memakai kunci.
- **Object Lock:** mode compliance tidak bisa dihapus "by any user, including the root user" ([AWS](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html)). Mulai dengan masa simpan pendek, karena salah setel berarti tetap membayar sampai masa itu habis. Cocokkan juga dengan janji penghapusan data pengguna.
- **Isi cadangan:** `VACUUM INTO` menghasilkan salinan tanpa sisa data terhapus ([SQLite](https://www.sqlite.org/lang_vacuum.html)). Pastikan salinan sementara ikut terenkripsi, lalu hapus setelah diunggah.
- **Uji pulih (AMAN-6):** pulihkan di tempat kosong, jalankan `integrity_check`, dan bandingkan jumlah catatan serta saldo. Beri peringatan bila cadangan terakhir lebih dari 2 jam.
- **Email:** akun SES baru hanya bisa mengirim ke alamat terverifikasi, maksimal 200 per 24 jam ([AWS](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html)). Ajukan izin sejak awal tahap 2, dan siapkan SPF, DKIM, serta DMARC (bukti bahwa email benar dari domain kita).

## 7. AI (tahap 8)

- **Jatah:** pesan jatah di basis data sebelum memanggil AI, lalu sesuaikan dengan pemakaian nyata. Memeriksa setelah panggilan bisa jebol saat ada permintaan bersamaan **[Kesimpulan saya]**.
- **Foto:** batasi ukuran, proses di memori saja, dan jangan menulisnya ke log.
- **Hasil AI adalah usulan.** Periksa format, tanggal, dan jumlah dengan kode, lalu minta persetujuan pengguna. Tulisan di struk bisa berisi perintah jebakan ([OWASP LLM01](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)).
- **Bila layanan gagal:** pencatatan manual tetap berjalan, dan jangan mengulang otomatis tanpa batas karena setiap ulangan bisa berbiaya.

## 8. Urutan yang disarankan

| Kapan | Pekerjaan |
|---|---|
| Saat tahap 1 dilanjutkan | Nomor tetap kategori bawaan (1.1). Salinan kode di luar laptop ini, karena sekarang hanya ada satu |
| Sebelum tahap 2 | Putuskan panjang kata sandi. Pasang Go 64-bit. Uji penggerak basis data. Tulis spesifikasi antrean, tanda hapus, dan bentrok |
| Awal tahap 2 | Uji kirim ulang dan akses antar pengguna lebih dahulu, baru fitur. Ajukan izin SES. Uji pulih cadangan |
| Sebelum data pengguna nyata | Penilaian dampak UU PDP, uji pulih di server sebenarnya |
| Sebelum tahap 8 | Uji foto SumoPod, tempat pemrosesan, dan ketepatan |

## 9. Belum dicek

- Tidak ada uji kecepatan atau memori penggerak basis data, dan tidak ada uji di HP asli.
- Izin SES, setelan Rumahweb, serta lokasi dan masa simpan data SumoPod belum dipastikan.
- Persyaratan UU PDP tidak diteliti ulang di sini.
