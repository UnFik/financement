import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

process.removeAllListeners('warning');
const { DatabaseSync } = await import('node:sqlite');

const PACKAGE = 'com.example.personalfinance';
const FOLDER = 'files/SQLite';
const PAGE = 4096;
const PLAIN_START = 'SQLite format 3\0';
const PLAIN_WORDS = ['CREATE TABLE', 'CREATE INDEX', 'sqlite_autoindex', 'wallets', 'categories'];
const SIDE_FILES = ['-wal', '-journal'];
const ADB = join(homedir(), 'AppData/Local/Android/Sdk/platform-tools/adb.exe');

export class Stop extends Error {}

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function entropy(bytes) {
  const counts = new Array(256).fill(0);
  for (const byte of bytes) counts[byte] += 1;
  return counts.reduce((sum, count) => {
    if (count === 0) return sum;
    const share = count / bytes.length;
    return sum - share * Math.log2(share);
  }, 0);
}

function lowestPageEntropy(bytes) {
  let lowest = 8;
  for (let start = 0; start < bytes.length; start += PAGE)
    lowest = Math.min(lowest, entropy(bytes.subarray(start, start + PAGE)));
  return lowest;
}

function openWithoutKey(path) {
  const folder = mkdtempSync(join(tmpdir(), 'uji-buka-'));
  try {
    const copy = join(folder, 'salinan.db');
    for (const end of ['', ...SIDE_FILES])
      if (existsSync(path + end)) copyFileSync(path + end, copy + end);
    const database = new DatabaseSync(copy);
    try {
      const { total } = database.prepare('SELECT count(*) AS total FROM sqlite_master').get();
      return { isReadable: true, detail: `terbaca, ada ${total} objek` };
    } catch (error) {
      return { isReadable: false, code: error.errcode, detail: error.message };
    } finally {
      database.close();
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

export function checkFile(path) {
  const bytes = readFileSync(path);
  const isWhole = bytes.length >= PAGE && bytes.length % PAGE === 0;
  const lowest = isWhole ? lowestPageEntropy(bytes) : 0;
  const opened = openWithoutKey(path);
  const words = ['', ...SIDE_FILES].flatMap((end) => {
    if (!existsSync(path + end)) return [];
    const content = readFileSync(path + end);
    return PLAIN_WORDS.filter((word) => content.includes(word)).map((word) => `${word} (${end || 'berkas utama'})`);
  });
  const results = [
    [isWhole, 'Berkas utuh, bukan kosong atau terpotong', `${bytes.length} byte`],
    [bytes.subarray(0, 16).toString('latin1') !== PLAIN_START, 'Awal berkas bukan "SQLite format 3"', bytes.subarray(0, 16).toString('hex')],
    [lowest > 7.8, 'Semua halaman tampak acak', `angka acak terendah ${lowest.toFixed(2)} dari 8`],
    [!opened.isReadable && opened.code === 26, 'SQLite tanpa kunci menolak membuka', opened.detail],
    [words.length === 0, 'Tidak ada nama tabel yang terbaca', words.join(', ') || 'tidak ditemukan'],
  ];
  return { isEncrypted: results.every(([passed]) => passed), results };
}

function report(name, { isEncrypted, results }) {
  console.log(`\n${name}`);
  for (const [passed, title, detail] of results)
    console.log(`  ${passed ? 'LULUS' : 'GAGAL'}  ${title}: ${detail}`);
  console.log(`  HASIL: ${isEncrypted ? 'TERENKRIPSI' : 'TIDAK TERBUKTI TERENKRIPSI'}`);
}

function runAdb(args) {
  if (!existsSync(ADB)) throw new Stop(`adb tidak ada di ${ADB}`);
  const { error, status, stdout, stderr } = spawnSync(ADB, args, { maxBuffer: 1 << 30 });
  if (error) throw new Stop(`adb tidak bisa dijalankan: ${error.message}`);
  return { status, stdout, text: `${stdout}${stderr}`.trim() };
}

export function copyFromPhone(run, target) {
  const phones = run(['devices']).stdout.toString().split(/\r?\n/).slice(1)
    .map((line) => line.trim().split(/\s+/)).filter((parts) => parts.length === 2);
  if (phones.length === 0) throw new Stop('HP tidak terlihat. Cek kabel dan USB debugging, lalu ulangi.');
  if (phones.length > 1) throw new Stop('Ada lebih dari satu perangkat. Sambungkan satu HP saja.');
  if (phones[0][1] !== 'device') throw new Stop(`HP belum memberi izin (${phones[0][1]}). Buka kunci HP lalu pilih Izinkan.`);
  run(['shell', 'am', 'force-stop', PACKAGE]);
  const inApp = (...command) => run(['exec-out', 'run-as', PACKAGE, ...command]);
  const listed = inApp('ls', FOLDER).stdout.toString();
  const names = listed.split(/\r?\n/).map((name) => name.trim())
    .filter((name) => /^personal-finance-[\w]+\.db(-wal|-journal)?$/.test(name));
  const databases = names.filter((name) => name.endsWith('.db'));
  if (databases.length === 0) throw new Stop(`Database tidak ditemukan. Buka aplikasinya sekali dulu. Jawaban HP: ${listed.trim() || 'kosong'}`);
  for (const name of names) {
    const bytes = inApp('cat', `${FOLDER}/${name}`).stdout;
    const onPhone = inApp('sha256sum', `${FOLDER}/${name}`).stdout.toString().trim().split(/\s+/)[0];
    if (sha256(bytes) !== onPhone) throw new Stop(`Salinan ${name} tidak sama dengan yang di HP. Ulangi.`);
    writeFileSync(join(target, name), bytes);
    console.log(`Tersalin utuh: ${name} (${bytes.length} byte)`);
  }
  return databases.map((name) => join(target, name));
}

export function selfTest() {
  const folder = mkdtempSync(join(tmpdir(), 'uji-alat-'));
  const at = (name) => join(folder, name);
  const fill = (database) => database.exec("CREATE TABLE wallets (name TEXT); INSERT INTO wallets VALUES ('Dompet Contoh')");
  let open;
  try {
    const plain = new DatabaseSync(at('biasa.db'));
    fill(plain);
    plain.close();
    open = new DatabaseSync(at('biasa-wal.db'));
    open.exec('PRAGMA journal_mode = WAL');
    fill(open);
    const hidden = readFileSync(at('biasa.db'));
    randomBytes(16).copy(hidden);
    writeFileSync(at('awal-diubah.db'), hidden);
    writeFileSync(at('nol.db'), Buffer.alloc(PAGE * 4));
    writeFileSync(at('kosong.db'), '');
    writeFileSync(at('pesan-galat.db'), 'run-as: unknown package');
    writeFileSync(at('acak.db'), randomBytes(PAGE * 4));
    const cases = [
      ['biasa.db', false], ['biasa-wal.db', false], ['awal-diubah.db', false], ['nol.db', false],
      ['kosong.db', false], ['pesan-galat.db', false], ['acak.db', true],
    ];
    const outcomes = cases.map(([name, expected]) => {
      const result = checkFile(at(name));
      report(name, result);
      return result.isEncrypted === expected;
    });
    const isGood = outcomes.every(Boolean);
    console.log(`\nUJI ALAT: ${isGood ? 'LULUS' : 'GAGAL'} (${outcomes.filter(Boolean).length} dari ${cases.length} contoh dinilai benar)`);
    return isGood;
  } finally {
    open?.close();
    rmSync(folder, { recursive: true, force: true });
  }
}

function main([mode, path]) {
  if (mode === '--uji-alat') return selfTest();
  if (mode === '--berkas' && path) {
    const result = checkFile(path);
    report(path, result);
    return result.isEncrypted;
  }
  if (mode) throw new Stop('Pilihan yang ada: tanpa tambahan, --uji-alat, atau --berkas <lokasi>');
  const target = mkdtempSync(join(tmpdir(), 'uji-database-hp-'));
  console.log(`Salinan disimpan di ${target}`);
  const results = copyFromPhone(runAdb, target).map((file) => {
    const result = checkFile(file);
    report(basename(file), result);
    return result.isEncrypted;
  });
  return results.every(Boolean);
}

if (process.argv[1] && dirname(fileURLToPath(import.meta.url)) === dirname(process.argv[1]) && basename(process.argv[1]) === 'periksa-database-hp.mjs') {
  try {
    process.exitCode = main(process.argv.slice(2)) ? 0 : 1;
  } catch (error) {
    if (!(error instanceof Stop)) throw error;
    console.log(`BERHENTI: ${error.message}`);
    process.exitCode = 2;
  }
}
