import { ed25519, x25519 } from '@noble/curves/ed25519.js';
import { bytesToHex as hex, hexToBytes as un } from '@noble/curves/utils.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { registerRootComponent } from 'expo';
import * as C from 'expo-crypto';
import { useSyncExternalStore } from 'react';
import { Platform, ScrollView, Text } from 'react-native';
import v from './vectors.json';

type Line = { name: string; ok: boolean | null; detail: string };
let lines: Line[] = [];
const watchers = new Set<() => void>();
const add = (name: string, ok: boolean | null, detail = '') => {
  lines = [...lines, { name, ok, detail }];
  console.log(`PROOF|${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'}|${name}|${detail}`);
  watchers.forEach((w) => w());
};
const text = (e: unknown) => {
  const x = e as { code?: string; message?: string; name?: string };
  return `${x?.name} code=${x?.code} ${String(x?.message).replace(/\s+/g, ' ').slice(0, 200)}`;
};
async function check(name: string, f: () => unknown) {
  try {
    const r = await f();
    if (typeof r === 'string') add(name, true, r);
    else add(name, r !== false);
  } catch (e) {
    add(name, false, text(e));
  }
}
async function refuse(name: string, f: () => unknown) {
  try {
    await f();
    add(name, false, 'was accepted');
  } catch (e) {
    add(name, true, text(e));
  }
}
const eq = (a: string, b: string) => {
  if (a !== b) throw new Error(`different: ${a.slice(0, 80)} / ${b.slice(0, 80)}`);
  return true;
};
const te = new TextEncoder();
const keyOf = (h: string) => C.AESEncryptionKey.import(un(h));
const seal = (m: Uint8Array, k: C.AESEncryptionKey, a?: Uint8Array, bytes?: Uint8Array) =>
  C.aesEncryptAsync(m, k, { additionalData: a, ...(bytes ? { nonce: { bytes } } : { nonce: { length: 12 } }) });
const open = (b: Uint8Array, k: C.AESEncryptionKey, a?: Uint8Array) =>
  C.aesDecryptAsync(C.AESSealedData.fromCombined(b), k, { additionalData: a });
const flip = (b: Uint8Array, i: number) => {
  const o = b.slice();
  o[i < 0 ? o.length + i : i]! ^= 1;
  return o;
};
const inside = (b: Uint8Array) => {
  const o = new Uint8Array(b.length + 23).fill(0xee);
  o.set(b, 11);
  return o.subarray(11, 11 + b.length);
};
const median = async (n: number, f: () => unknown) => {
  const t: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = performance.now();
    await f();
    t.push(performance.now() - s);
  }
  return `${t.sort((a, b) => a - b)[n >> 1]!.toFixed(1)} ms`;
};

async function run() {
  const g = globalThis as Record<string, any>;
  const { reactNativeVersion: r } = Platform.constants as any;
  add('device', null, `Android ${(Platform.constants as any).Release} API ${Platform.Version}, RN ${r.major}.${r.minor}.${r.patch}`);
  await check('the engine is Hermes and the build is a release', () => {
    if (!g.HermesInternal || __DEV__) return false;
    const p = g.HermesInternal.getRuntimeProperties();
    return `bytecode ${p['Bytecode Version']}, build ${p.Build}, dev=${__DEV__}`;
  });
  add('globals', null, ['crypto', 'TextEncoder', 'TextDecoder', 'nativeCallSyncHook'].map((n) => `${n}=${typeof g[n]}`).join(' '));
  const random = Math.random;
  let randomCalls = 0;
  Math.random = () => {
    randomCalls++;
    return random();
  };

  const k = await keyOf(v.node.key);
  const header = te.encode(v.node.header);
  const box = un(v.node.box);
  await check('AES-256-GCM test case 16 with additional data: lock', async () =>
    eq(v.gcm.iv + v.gcm.sealed, hex(await (await seal(un(v.gcm.plain), await keyOf(v.gcm.key), un(v.gcm.aad), un(v.gcm.iv))).combined())));
  await check('AES-256-GCM test case 16 with additional data: open', async () =>
    eq(v.gcm.plain, hex(await open(un(v.gcm.iv + v.gcm.sealed), await keyOf(v.gcm.key), un(v.gcm.aad)))));
  await check('open a box from Node.js, 2 KiB level', async () => {
    const p = await open(box, k, header);
    const n = new DataView(p.buffer, p.byteOffset).getUint32(0);
    return eq(new TextDecoder().decode(p.slice(4, 4 + n)), v.node.content) && p.length === 2048;
  });
  await check('lock the same content with the same nonce gives the bytes of Node.js', async () => {
    const p = await open(box, k, header);
    return eq(hex(await (await seal(p, k, header, box.slice(0, 12))).combined()), v.node.box);
  });
  await check('lock with a new nonce, open again, and print the box for Node.js', async () => {
    const s = await seal(te.encode('phone sample ☕'), k, header);
    const c = await s.combined();
    eq(new TextDecoder().decode(await open(c, k, header)), 'phone sample ☕');
    return `nonce=${s.ivSize} tag=${s.tagSize} BOX=${hex(c)}`;
  });
  await refuse('one changed byte of the nonce', () => open(flip(box, 0), k, header));
  await refuse('one changed byte of the content', () => open(flip(box, 40), k, header));
  await refuse('one changed byte of the tag', () => open(flip(box, -1), k, header));
  await refuse('one changed byte of the additional data', () => open(box, k, flip(header, 5)));
  await refuse('no additional data', () => open(box, k));
  await refuse('empty additional data', () => open(box, k, new Uint8Array(0)));
  await refuse('a different key', async () => open(box, await keyOf(v.gcm.key), header));
  await refuse('a box that is one byte shorter', () => open(box.slice(0, -1), k, header));
  await refuse('a box of 27 bytes', () => open(box.slice(0, 27), k, header));
  await refuse('a key of 31 bytes', () => C.AESEncryptionKey.import(new Uint8Array(31)));
  await check('parts of a larger buffer: content, header, key and box', async () => {
    const kk = await C.AESEncryptionKey.import(inside(un(v.node.key)));
    const p = await open(inside(box), kk, inside(header));
    return eq(hex(await (await seal(inside(p), kk, inside(header), inside(box.slice(0, 12)))).combined()), v.node.box);
  });
  for (const size of [0, 1, 4096, 65536, 262144]) {
    await check(`lock and open ${size} bytes`, async () => {
      const m = new Uint8Array(size).map((_, i) => i * 31);
      const c = await (await seal(m, k, header)).combined();
      const p = await open(c, k, header);
      return eq(hex(sha256(p)), hex(sha256(m))) && c.length === size + 28 && p.length === size;
    });
  }
  await check('2,000 locks, 50 at a time, have 2,000 nonces', async () => {
    const nonces = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const s = await Promise.all(Array.from({ length: 50 }, () => seal(new Uint8Array(8), k, header)));
      for (const x of s) nonces.add(hex(await x.iv()));
    }
    return nonces.size === 2000;
  });

  await refuse('X25519 key without a seed and without a global random source', () => x25519.keygen());
  await refuse('Ed25519 key without a seed and without a global random source', () => ed25519.keygen());
  await check('keys with a seed from expo-crypto', () => {
    const a = x25519.keygen(C.getRandomValues(new Uint8Array(32)));
    const b = x25519.keygen(C.getRandomValues(new Uint8Array(32)));
    return (
      hex(a.secretKey) !== hex(b.secretKey) &&
      eq(hex(x25519.getSharedSecret(a.secretKey, b.publicKey)), hex(x25519.getSharedSecret(b.secretKey, a.publicKey)))
    );
  });
  await check('1,000 random values of 32 bytes are different', () => {
    const s = new Set(Array.from({ length: 1000 }, () => hex(C.getRandomValues(new Uint8Array(32)))));
    return s.size === 1000;
  });
  for (const e of v.ed) {
    await check(`RFC 8032 7.1 test ${e.name}`, () => {
      const s = un(e.secret);
      const m = un(e.message);
      const p = ed25519.getPublicKey(s);
      return eq(hex(p), e.publicKey) && eq(hex(ed25519.sign(m, s)), e.signature) && ed25519.verify(un(e.signature), m, p, { zip215: false });
    });
  }
  const e = v.ed[2]!;
  const valid = (sig: Uint8Array, m: Uint8Array, p: Uint8Array) => {
    try {
      return ed25519.verify(sig, m, p, { zip215: false });
    } catch {
      return false;
    }
  };
  await check('Ed25519 refuses a changed message, signature and key', () =>
    !valid(un(e.signature), flip(un(e.message), 0), un(e.publicKey)) &&
    !valid(flip(un(e.signature), 3), un(e.message), un(e.publicKey)) &&
    !valid(un(e.signature), un(e.message), un(v.ed[1]!.publicKey)));
  for (const [i, x] of v.x.entries())
    await check(`RFC 7748 5.2 example ${i + 1}`, () => eq(hex(x25519.scalarMult(un(x.scalar), un(x.u))), x.out));
  await check('RFC 7748 6.1', () => {
    const a = un('77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a');
    const b = un('5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb');
    const want = '4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742';
    return eq(hex(x25519.getPublicKey(a)), '8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a') &&
      eq(hex(x25519.getSharedSecret(a, x25519.getPublicKey(b))), want) &&
      eq(hex(x25519.getSharedSecret(b, x25519.getPublicKey(a))), want);
  });
  await refuse('an X25519 public key of zeros', () => x25519.getSharedSecret(un(v.x[0]!.scalar), new Uint8Array(32)));
  for (const h of v.hk)
    await check(`RFC 5869 ${h.name}`, () => eq(hex(hkdf(sha256, un(h.ikm), un(h.salt), un(h.info), h.length)), h.okm));
  for (const s of v.sha)
    await check(`SHA-256 ${s.name}`, () => eq(hex(sha256(te.encode(s.text ?? 'a'.repeat(1e6)))), s.hash));
  await check('SHA-256 agrees with expo-crypto', async () =>
    eq(hex(new Uint8Array(await C.digest(C.CryptoDigestAlgorithm.SHA256, header))), hex(sha256(header))));
  Math.random = random;
  await check('Math.random was not called', () => randomCalls === 0 || `calls=${randomCalls}`.length < 0);

  const secret = un(v.ed[0]!.secret);
  const message = new Uint8Array(500).fill(7);
  const signature = ed25519.sign(message, secret);
  const pub = ed25519.getPublicKey(secret);
  const padded = new Uint8Array(2048);
  add('time: sign 500 bytes', null, await median(10, () => ed25519.sign(message, secret)));
  add('time: check a signature', null, await median(10, () => ed25519.verify(signature, message, pub, { zip215: false })));
  add('time: X25519 shared secret', null, await median(10, () => x25519.getSharedSecret(un(v.x[0]!.scalar), un(v.x[0]!.u))));
  add('time: lock 2 KiB', null, await median(50, () => seal(padded, k, header)));
  add('time: open 2 KiB', null, await median(50, () => open(box, k, header)));

  await check('HTTP to 127.0.0.1 is permitted', async () => `status ${(await fetch('http://127.0.0.1:18080/')).status}`);
  await refuse('HTTP to a different address is refused', () => fetch('http://10.0.2.2:18080/'));
  await refuse('HTTP to localhost is refused', () => fetch('http://localhost:18080/'));

  const failed = lines.filter((l) => l.ok === false).length;
  add('END', null, `${lines.filter((l) => l.ok).length} passed, ${failed} failed`);
}

function Proof() {
  const shown = useSyncExternalStore((w) => (watchers.add(w), () => watchers.delete(w)), () => lines);
  return (
    <ScrollView contentContainerStyle={{ paddingTop: 40, padding: 12 }}>
      {[...shown].reverse().map((l, i) => (
        <Text key={i} style={{ color: l.ok === false ? 'red' : 'black' }}>
          {l.ok === null ? 'INFO' : l.ok ? 'PASS' : 'FAIL'} {l.name} {l.detail.slice(0, 120)}
        </Text>
      ))}
    </ScrollView>
  );
}

registerRootComponent(Proof);
setTimeout(() => void run().catch((e) => add('STOPPED', false, text(e))), 1500);
