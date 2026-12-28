# Riset praktik terbaik: data lokal, fitur keuangan, dan sinkronisasi di HP

Tanggal: 25 Des 2026. Oleh: Mobile Developer.
Dasar: USULAN-TEKNOLOGI.md bagian 11, kode repo pada commit `85664ee`, dan dokumentasi resmi.
Cakupan: data di HP, fitur keuangan, sinkronisasi. Tampilan dan server dibahas anggota lain.
Tidak ada kode proyek yang diubah. Percobaan memakai data contoh di luar repo.

## Kesimpulan

Pilihan teknologinya cocok dan fondasinya sehat. Ada satu perbaikan yang perlu masuk sebelum perubahan struktur tabel berikutnya, dan empat hal yang perlu diputuskan dalam rancangan sebelum sinkronisasi dibuat.

## 1. Perlu diperbaiki

"Terbukti" berarti saya menjalankan kode proyek yang asli dengan data contoh di laptop.

| No | Temuan | Bukti | Praktik yang disarankan | Kapan |
|---|---|---|---|---|
| 1 | Pembaruan struktur tabel berjalan saat pengaman hubungan antartabel menyala (`foreign_keys = ON`). Bila tabel catatan dibangun ulang, pembagian kategori dan biaya transfer ikut terhapus tanpa pesan galat. | Terbukti. 3 catatan dan 2 bagian menjadi 2 catatan dan 0 bagian, pembaruan tetap dilaporkan berhasil, dan `foreign_key_check` tidak menemukan masalah. Dengan pengaman dimatikan dulu, semuanya utuh. | Matikan sebelum transaksi, bangun ulang, jalankan `foreign_key_check`, simpan, lalu nyalakan lagi. Tambahkan tes yang membandingkan jumlah baris sebelum dan sesudah. | Sebelum migrasi kedua |
| 2 | Setelah 30 hari, catatan di Sampah dihapus bersama seluruh riwayatnya. HP yang lama tidak tersambung akan kehilangan kabar "ini sudah dihapus". | Terbukti: 2 baris riwayat menjadi 0. Akibatnya pada sinkronisasi (catatan muncul lagi) adalah kesimpulan, karena sinkronisasi belum ada. | Simpan tanda hapus kecil tanpa nama dan nominal sampai server menerimanya. Server juga menyimpan tanda hapus. | Rancangan tahap 2 |
| 3 | Kategori bawaan memakai id acak yang berbeda di tiap HP. | Terbukti: memasukkan kategori "food" dari HP kedua ditolak, `UNIQUE constraint failed`. | Pakai id tetap yang dihitung dari jenis dan kunci kategori (UUID versi 5), atau satukan berdasarkan kunci saat masuk akun. Di server, id harus unik per akun, bukan untuk semua akun. | Paling murah sebelum ada data nyata |
| 4 | Dua angka pada Penyesuaian saldo hanya ada di riwayat perubahan di HP. | Terbukti: satu penyesuaian tanpa riwayat membuat seluruh daftar catatan gagal dibuka (`database_unreadable`). | Simpan saldo tercatat dan saldo nyata bersama catatannya. | Bersama nomor 3 |
| 5 | Riwayat perubahan belum cukup untuk menjadi antrean kirim. | Dari membaca kode: belum ada nomor unik per perubahan, status kirim, dan versi server yang menjadi dasar perubahan. | Tambahkan ketiganya. Perubahan yang datang dari server tidak boleh masuk antrean kirim lagi. | Rancangan tahap 2 |

## 2. Perlu diukur atau diuji di HP

| Hal | Keadaan sekarang | Saran |
|---|---|---|
| Daftar catatan yang panjang | Semua catatan yang cocok dimuat sekaligus. Hasil ukur ada di bawah. | Untuk tampilan awal, muat per periode. Untuk Semua dan pencarian, tambah pemuatan bertahap bila HP uji terasa lambat. Jumlah dan total tetap dihitung dari semua hasil. |
| Mode tulis basis data (WAL) | Belum diatur. | Expo menyarankan WAL. Simpan `synchronous = FULL`, karena `NORMAL` bisa kehilangan catatan terakhir saat HP mati mendadak. Uji bersama enkripsi di HP. |
| Pindah ke iPhone baru | Cadangan iCloud membawa data aplikasi, tetapi kunci enkripsi hanya bisa dipulihkan di iPhone yang sama. Hasil yang diperkirakan: "data belum bisa dibuka". | Siapkan pesan yang jelas, lalu pulihkan dari akun pada tahap 2. **Uji HP.** Di Android, basis data tidak ikut tersalin ke HP baru menurut aturan cadangan yang dipasang. |
| Enkripsi | Tes otomatis memakai SQLite biasa, bukan SQLCipher. | Uji di development build (aplikasi uji yang dipasang sendiri). Expo Go tidak mendukung SQLCipher. |
| Urutan catatan dengan waktu yang sama | Memakai nomor baris internal (`rowid`). | Ganti dengan id catatan sebelum sinkronisasi, agar urutannya sama di kedua HP. |

Waktu membuka daftar di laptop, SQLite tanpa enkripsi, nilai tengah dari 7 kali ukur:

| Jumlah catatan | Semua | Satu bulan | Cari nama | Saldo semua dompet |
|---|---|---|---|---|
| 1.000 | 28 ms | 0,3 ms | 14 ms | 0,3 ms |
| 10.000 | 211 ms | 1,4 ms | 176 ms | 6,5 ms |
| 50.000 | 1.047 ms | 12,6 ms | 909 ms | 94 ms |

Angka ini hanya petunjuk. HP uji hampir pasti berbeda dan perlu diukur sendiri. Menyimpan satu catatan memakan sekitar 4,5 ms tanpa WAL dan 1,4 ms dengan WAL di laptop ini.

## 3. Aturan untuk sinkronisasi

1. Simpan ke HP dulu, lalu kirim. Layar selalu membaca dari HP.
2. Catatan dan antrean kirim disimpan dalam satu transaksi, seperti riwayat sekarang.
3. Setiap perubahan punya nomor unik yang tetap sama saat dikirim ulang (SINK-4).
4. Kirim berurutan. Hapus dari antrean hanya setelah server menjawab diterima.
5. Kirim juga versi server yang menjadi dasar perubahan, agar server tahu ada bentrok (SINK-5).
6. Jangan memakai "perubahan terakhir menang". Itu umum dipakai, tetapi berlawanan dengan SINK-5 dan SINK-6.
7. Terima perubahan server dan simpan posisi terakhirnya dalam satu transaksi, agar aman bila terputus.
8. Jumlah belum terkirim dan waktu sinkronisasi terakhir dibaca dari antrean (SINK-8).
9. Uji dengan dua basis data: kirim ulang, terputus di tengah, urutan terbalik, hapus lawan ubah, dan HP yang lama mati. Tes sekarang memberi id yang sama di setiap basis data, jadi bentrok nomor 3 tidak akan terlihat tanpa id berbeda.

Butir 2, 7, 8, dan 9 adalah saran saya dari syarat SINK, bukan kutipan dokumentasi.

## 4. Sudah tepat, pertahankan

- Uang disimpan sebagai bilangan bulat, bukan pecahan. Saldo dihitung dari catatan, tidak disimpan terpisah.
- Aturan tabel ketat, satu antrean tulis, dan riwayat dalam transaksi yang sama.
- Kunci dipasang sebelum operasi pertama, dan enkripsi diperiksa sebelum data dibuka.
- `withExclusiveTransactionAsync` dari Expo tidak dipakai. Ini benar, karena fungsi itu membuka sambungan baru tanpa `foreign_keys`.
- TanStack Query memakai `networkMode: 'always'`, sesuai untuk data lokal.

## 5. Hal kecil sebelum rilis

- Tampilkan pemberitahuan lisensi SQLCipher di aplikasi. Lisensinya mewajibkan ini.
- Isi `ios.config.usesNonExemptEncryption` setelah aturan ekspor Apple diperiksa. Nilainya belum saya tentukan.
- Pertimbangkan menyembunyikan nominal di layar daftar aplikasi terbuka. Belum ada di spesifikasi.
- React Compiler tersedia tetapi belum dinyalakan. Ini keputusan Tech Lead Manager bersama Mobile Developer 2.
- Ukur kecepatan pada build rilis, bukan mode pengembangan.

## 6. Izin dan pemilik

| Pekerjaan | Yang memutuskan |
|---|---|
| Nomor 1 dan mode WAL (berkas basis data bersama) | Tech Lead Manager |
| Nomor 3 dan 4 (struktur tabel) | Tech Lead Manager, lewat OpenSpec |
| Nomor 2 dan 5 (rancangan sinkronisasi) | Tech Lead Manager bersama Backend Developer |
| Menyembunyikan nominal | Owner, bila ingin ditambahkan |

## 7. Sumber dan kutipan

Semua halaman dibaca pada 25 Des 2026.

- **Nomor 1.** [SQLite, ALTER TABLE](https://www.sqlite.org/lang_altertable.html): "If foreign key constraints are enabled, disable them using PRAGMA foreign_keys=OFF." [SQLite, Foreign Keys](https://www.sqlite.org/foreignkeys.html): "DROP TABLE command performs an implicit DELETE to remove all rows from the table before dropping it. The implicit DELETE does not cause any SQL triggers to fire, but may invoke foreign key actions". [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/): "PRAGMA foreign_keys has no effect inside a transaction".
- **Nomor 2.** [Cassandra, Tombstones](https://cassandra.apache.org/doc/latest/cassandra/managing/operating/compaction/tombstones.html): "if one replica node is unresponsive at that time, it does not receive the tombstone immediately, so it still contains the pre-delete version of the object." [CouchDB](https://docs.couchdb.org/en/stable/api/document/common.html): "tombstone is required so that the delete action can be replicated". Keduanya bukan bagian teknologi kita. Yang diambil hanya prinsipnya.
- **Nomor 3.** [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html): "UUIDs generated at different times from the same name (using the same canonical format) in the same namespace MUST be equal."
- **Nomor 5 dan kirim ulang.** [IETF, draf Idempotency-Key](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/): "The idempotency key MUST be unique and MUST NOT be reused with another request with a different request payload." Dokumen ini masih draf. [PowerSync](https://docs.powersync.com/handling-writes/handling-update-conflicts): "The operations must be idempotent".
- **Antrean dan bentrok.** [Android, offline-first](https://developer.android.com/topic/architecture/data-layer/offline-first): "Write to the local data source first, then queue the write to notify the network at the earliest opportunity." dan "Conflict resolution often requires versioning." [Expo, local-first](https://docs.expo.dev/guides/local-first/): "track their state, such as "queued", "sending", "accepted", and "failed"."
- **WAL.** [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/): "Enable WAL journal mode when you create a new database to improve performance in general." [SQLite, PRAGMA](https://www.sqlite.org/pragma.html): "A transaction committed in WAL mode with synchronous=NORMAL might roll back following a power loss or system crash."
- **iPhone baru.** [Apple, iCloud Backup](https://support.apple.com/guide/security/icloud-backup-security-sec2c21e7f49/web), tentang keychain: "This allows the database to be restored only to the same device from which it originated".
- **SQLCipher.** [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/): "SQLCipher is not supported on Expo Go." [API SQLCipher](https://www.zetetic.net/sqlcipher/sqlcipher-api/): "the key (and any options) must be set before the first operation on the database." [Lisensi](https://www.zetetic.net/sqlcipher/license/): "requires attribution and reproduction of license grants in the application interface and/or materials."
- **Urutan baris.** [SQLite, VACUUM](https://www.sqlite.org/lang_vacuum.html): "The VACUUM command may change the ROWIDs of entries in any tables that do not have an explicit INTEGER PRIMARY KEY."
- **Transaksi Expo.** [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/): "withExclusiveTransactionAsync() runs on a new database connection, so connection settings made on your original database, such as PRAGMA foreign_keys = ON, do not apply inside it."
- **TanStack Query.** [Network Mode](https://tanstack.com/query/latest/docs/framework/react/guides/network-mode): "TanStack Query will always fetch and ignore the online / offline state."
- **React Compiler.** [Expo](https://docs.expo.dev/guides/react-compiler/): "Babel is automatically configured in Expo SDK 54 and later."
- **Layar daftar aplikasi.** [OWASP MASTG-TEST-0010](https://mas.owasp.org/MASTG/tests/android/MASVS-PLATFORM/MASTG-TEST-0010/): "this may leak sensitive information." OWASP menandai tes ini sudah diganti versi baru.
- **Kecepatan.** [React Native](https://reactnative.dev/docs/performance): "Always make sure to test performance in release builds."

## 8. Yang belum diuji

- Tidak ada pengujian di HP, emulator, atau SQLCipher.
- Pemulihan cadangan iPhone dan Android baru disimpulkan dari dokumentasi dan pengaturan proyek.
- Sinkronisasi belum ada, jadi nomor 2 sampai 4 baru dibuktikan di sisi HP, dan nomor 5 berasal dari membaca kode.
