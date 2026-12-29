import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as w, createHash } from 'node:crypto';
const rfc = (n) => readFileSync(`${process.argv[3]}/rfc${n}.txt`, 'latin1')
  .split('\n').filter((l) => !/^RFC \d+|\[Page \d+\]|\f/.test(l)).join('\n');
const hexIn = (t) => t.replace(/[^0-9a-f]/g, '');
const ed = rfc(8032).split(/\n7\.1\.  Test Vectors for Ed25519\n/).at(-1).split(/\n7\.2\. /)[0]
  .split(/-----TEST /).slice(1).map((b) => {
    const get = (a, z) => hexIn(b.split(a)[1].split(z)[0].replace(/^[^\n]*\n/, ''));
    return { name: b.split('\n')[0].trim(), secret: get('SECRET KEY:', 'PUBLIC KEY:'), publicKey: get('PUBLIC KEY:', 'MESSAGE'), message: get('MESSAGE', 'SIGNATURE:'), signature: get('SIGNATURE:', '-----') };
  });
const hk = rfc(5869).split(/\nA\.\d\.  Test Case /).slice(1, 4).map((b, i) => {
  const get = (n) => { const m = b.match(new RegExp(`\\n\\s*${n}\\s*=\\s*([\\s\\S]*?)(?:\\(\\d+ octets\\))`)); return m[1].startsWith('0x') ? m[1].replace(/0x/g, '').replace(/[^0-9a-f]/g, '') : ''; };
  return { name: `A.${i + 1}`, ikm: get('IKM'), salt: get('salt'), info: get('info'), length: Number(b.match(/\n\s*L\s*=\s*(\d+)/)[1]), okm: get('OKM') };
});
const x = rfc(7748).split(/\n5\.2\.  Test Vectors\n/).at(-1).split(/\n\s*X448:/)[0].split('Input scalar:\n').slice(1).map((b) => ({
  scalar: hexIn(b.split('\n')[0]), u: hexIn(b.split('Input u-coordinate:\n')[1].split('\n')[0]), out: hexIn(b.split('Output u-coordinate:\n')[1].split('\n')[0]) }));
const te = new TextEncoder(), hex = (b) => Buffer.from(b).toString('hex'), un = (h) => new Uint8Array(Buffer.from(h, 'hex'));
const gcm = { key: 'feffe9928665731c6d6a8f9467308308'.repeat(2), iv: 'cafebabefacedbaddecaf888',
  plain: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39',
  aad: 'feedfacedeadbeeffeedfacedeadbeefabaddad2' };
const seal = async (k, iv, m, a) => { const key = await w.subtle.importKey('raw', un(k), 'AES-GCM', false, ['encrypt']); return hex(new Uint8Array(await w.subtle.encrypt({ name: 'AES-GCM', iv: un(iv), additionalData: a }, key, m))); };
gcm.sealed = await seal(gcm.key, gcm.iv, un(gcm.plain), un(gcm.aad));
if (gcm.sealed !== '522dc1f099567d07f47f37a32a84427d643a8cdcbfe5c0c97598a2bd2555d1aa8cb08e48590dbb3da7b08b1056828838c5f61e6393ba7a0abcc9f66276fc6ece0f4e1768cddf8853bb2d551b') throw new Error('GCM case 16');
const header = JSON.stringify({ format: 1, account: 'sample-account', copy: 'sample-copy', change: 'c1', item: 'i1', phone: 'A', number: 1, previous: '', key: 1, removes: [] });
const content = te.encode(JSON.stringify({ type: 'record', values: { name: 'Kopi é ☕', amount: 2000000 } }));
const padded = new Uint8Array(2048); new DataView(padded.buffer).setUint32(0, content.length); padded.set(content, 4);
const key = hex(createHash('sha256').update('sample data key').digest()), nonce = '000102030405060708090a0b';
const node = { key, header, content: Buffer.from(content).toString(), box: nonce + (await seal(key, nonce, padded, te.encode(header))) };
const text448 = 'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq';
const sha = [['empty', ''], ['abc', 'abc'], ['448 bits', text448], ['one million a', 'a'.repeat(1e6)]].map(([name, t]) => ({ name, text: name === 'one million a' ? null : t, hash: createHash('sha256').update(t).digest('hex') }));
const fips = ['e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1', 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0'];
sha.forEach((s, i) => { if (s.hash !== fips[i]) throw new Error(s.name); });
console.log(ed.map((e) => [e.name, e.secret.length, e.publicKey.length, e.message.length, e.signature.length].join(' ')), hk, x);
if (ed.length !== 5 || hk.length !== 3 || x.length !== 2) throw new Error('count');
writeFileSync(process.argv[2], JSON.stringify({ ed, hk, x, sha, gcm, node }));
